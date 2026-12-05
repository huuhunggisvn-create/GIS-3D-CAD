import {describe,expect,test} from "@rstest/core";
import {CAD_TERMS,filterCadTerms} from "../src/cadGlossary";
describe("Offline CAD glossary",()=>{
 test("searches English and accentless Vietnamese",()=>{
  expect(filterCadTerms("fillet").some(r=>r[2]==="Bo tròn cạnh")).toBe(true);
  expect(filterCadTerms("bo tron canh").some(r=>r[1]==="Fillet")).toBe(true);
  expect(filterCadTerms("dung sai","Đo kiểm").some(r=>r[1]==="Tolerance")).toBe(true);
 });
 test("has unique complete entries and category filtering",()=>{
  expect(CAD_TERMS.length).toBe(84);
  expect(new Set(CAD_TERMS.map(r=>r[1])).size).toBe(CAD_TERMS.length);
  expect(CAD_TERMS.every(r=>r.every(Boolean))).toBe(true);
  expect(filterCadTerms("","3D").every(r=>r[0]==="3D")).toBe(true);
 });
});
