import {describe,expect,test} from "@rstest/core";
import {cadFileKind,readIncomingCad} from "../src/androidCadOpen";
describe("External Android CAD open",()=>{
 test("routes only supported extensions ignoring case",()=>{
  for(const n of ["model.DWG","model.DXF"])expect(cadFileKind(n)).toBe("2D");
  for(const n of ["model.STEP","model.STP","model.IGES","model.IGS","model.STL"])expect(cadFileKind(n)).toBe("3D");
  for(const n of ["a.zip","a.pdf","a.docx","a.xlsx","a.dwg.zip","a"])expect(cadFileKind(n)).toBeUndefined();
 });
 test("reconstructs bytes in order",async()=>{
  const chunks=[{data:"AAEC",bytes:3,eof:false},{data:"/w==",bytes:1,eof:true}];
  const file=await readIncomingCad({next:async()=>({available:false}),readChunk:async()=>chunks.shift()!,cancel:async()=>{}},{available:true,name:"한글.dxf",kind:"2D"});
  expect(file.name).toBe("한글.dxf");expect([...new Uint8Array(await file.arrayBuffer())]).toEqual([0,1,2,255]);
 });
 test("rejects empty and malformed transfers",async()=>{
  const bridge={next:async()=>({available:false}),readChunk:async()=>({data:"",bytes:0,eof:true}),cancel:async()=>{}};
  await expect(readIncomingCad(bridge,{available:true,name:"a.dxf",kind:"2D"})).rejects.toThrow();
  await expect(readIncomingCad(bridge,{available:true,name:"a.zip",kind:"2D"})).rejects.toThrow();
 });
});
