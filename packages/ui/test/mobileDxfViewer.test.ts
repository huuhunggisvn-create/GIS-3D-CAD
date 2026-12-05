import { describe, expect, test } from "@rstest/core";
import { parseMobileDxf } from "../src/home/mobileDxfViewer";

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
