import { describe, expect, test } from "@rstest/core";
import { cleanCadText, decodeCadBytes, parseMobileDxf } from "../src/home/mobileDxfViewer";

const dxf = (...entities: (string | number)[]) =>
    [0,"SECTION",2,"HEADER",9,"$INSUNITS",70,4,0,"ENDSEC",0,"SECTION",2,"ENTITIES",...entities,0,"ENDSEC",0,"EOF"].join("\n");

describe("mobile DXF viewer geometry", () => {
    test("reads model-space line in real drawing units", () => {
        const doc = parseMobileDxf(dxf(0,"LINE",8,"Inspection",10,0,20,0,11,30,21,40));
        expect(doc.units).toBe(4);
        expect(doc.entities[0]).toEqual({kind:"line",layer:"Inspection",a:{x:0,y:0},b:{x:30,y:40}});
        expect(doc.skipped.size).toBe(0);
    });
    test("reads circle radius and bulged polyline as true circular arc", () => {
        const doc = parseMobileDxf(dxf(0,"CIRCLE",10,3,20,4,40,5,0,"LWPOLYLINE",90,2,10,0,20,0,42,1,10,10,20,0));
        expect(doc.entities[0]).toMatchObject({kind:"arc",r:5});
        expect(doc.entities[1]).toMatchObject({kind:"arc",r:5,sweep:Math.PI,c:{x:5,y:0}});
    });
    test("flags missing block and dimension entities rather than claiming complete drawing", () => {
        const doc = parseMobileDxf(dxf(0,"INSERT",2,"Fixture",0,"DIMENSION",2,"*D1"));
        expect(doc.skipped.get("INSERT")).toBe(1);
        expect(doc.skipped.get("DIMENSION")).toBe(1);
    });
    test("rejects binary or truncated DXF", () => {
        expect(()=>parseMobileDxf("AutoCAD Binary DXF")).toThrow();
        expect(()=>parseMobileDxf("0\nSECTION\n2\nENTITIES")).toThrow();
    });
});

test("expands inserted geometry and cached dimension block; dimension geometry is not measurable",()=>{
    const src=[0,"SECTION",2,"BLOCKS",
    0,"BLOCK",2,"PIN",10,1,20,2,0,"CIRCLE",10,1,20,2,40,3,0,"ENDBLK",
    0,"BLOCK",2,"*D1",10,0,20,0,0,"LINE",10,0,20,0,11,5,21,0,0,"ENDBLK",
    0,"ENDSEC",0,"SECTION",2,"ENTITIES",
    0,"INSERT",2,"PIN",10,10,20,20,41,2,42,2,50,90,
    0,"DIMENSION",2,"*D1",10,100,20,100,
    0,"MTEXT",10,3,20,4,40,1,1,"Note",
    0,"ENDSEC",0,"EOF"].join("\n");
    const parsed=parseMobileDxf(src);
    expect(parsed.entities[0]).toMatchObject({kind:"arc",c:{x:10,y:20},r:6});
    expect(parsed.entities[1]).toMatchObject({kind:"line",annotation:true,a:{x:0,y:0},b:{x:5,y:0}});
    expect(parsed.entities[2]).toMatchObject({kind:"text",text:"Note"});
    expect(parsed.skipped.has("INSERT")).toBe(false);
    expect(parsed.skipped.has("DIMENSION")).toBe(false);
});

test("CAD Unicode escapes, Korean and Vietnamese font formatting",()=>{
    expect(cleanCadText("{\\fArial;\\U+D55C\\U+AE00}\\P Kích thước %%p0.1 %%c5")).toBe("한글\n Kích thước ±0.1 Ø5");
    expect(decodeCadBytes(new TextEncoder().encode("검사 – Kích thước"))).toBe("검사 – Kích thước");
    const header=new TextEncoder().encode("9\n$DWGCODEPAGE\n3\nANSI_949\n");
    expect(decodeCadBytes(new Uint8Array([...header,0xc7,0xd1,0xb1,0xdb]))).toContain("한글");
});
test("ellipse and rational spline are drawn but not measurement candidates",()=>{
    const parsed=parseMobileDxf(dxf(0,"ELLIPSE",10,0,20,0,11,10,21,0,40,0.5,41,0,42,Math.PI*2,
    0,"SPLINE",71,1,40,0,40,0,40,1,40,1,10,0,20,0,10,10,20,5));
    expect(parsed.entities[0]).toMatchObject({kind:"path",annotation:true});
    expect(parsed.entities[1]).toMatchObject({kind:"path",annotation:true});
});
