import {describe,expect,test} from "@rstest/core";
import {projectSegments,createDraftDxf} from "../src/drawingDraft";
describe("CAD draft export",()=>{
 test("projects orthographic coordinates without changing lengths",()=>{
  expect(projectSegments([1,2,3,5,6,7],{x:0,y:0,z:1},{x:1,y:0,z:0})).toEqual([[1,2,5,6]]);
  expect(projectSegments([1,2,3,5,6,7],{x:0,y:-1,z:0},{x:1,y:0,z:0})).toEqual([[1,3,5,7]]);
 });
 test("draft preserves explicit units and warning, never invents specifications",()=>{
  const views=Array.from({length:4},()=>({name:"VIEW",lines:[[0,0,10,10]] as [number,number,number,number][],fallback:true}));
  const dxf=createDraftDxf(views,{name:"Fixture",code:"",rev:"",material:"",tolerance:"",roughness:"",units:"unknown"},{min:{x:0,y:0,z:0},max:{x:10,y:20,z:30}});
  expect(dxf).toContain("$INSUNITS\n70\n0");
  expect(dxf).toContain("KHÔNG DÙNG GIA CÔNG");
  expect(dxf).toContain("CHƯA XÁC NHẬN");
  expect(dxf.endsWith("0\nEOF\n")).toBe(true);
 });
});
