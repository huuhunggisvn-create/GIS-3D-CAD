import {describe,expect,test} from "@rstest/core";
import {I18N_KEYS} from "@chili3d/core";
import en from "../../i18n/src/en";
import vi from "../../i18n/src/vi";
describe("GIS Vietnamese CAD terminology",()=>{
 test("all 818 core keys exist and retain positional placeholders",()=>{
  const placeholders=(s:string)=>[...s.matchAll(/\{\d+\}/g)].map(x=>x[0]).sort();
  for(const key of I18N_KEYS){expect(vi.translation[key],key).toBeTruthy();expect(placeholders(vi.translation[key]),key).toEqual(placeholders(en.translation[key]));}
 });
 test("CAD operations preserve distinct meanings",()=>{
  expect(vi.translation["command.modify.fillet"]).toBe("Bo tròn cạnh");
  expect(vi.translation["command.modify.chamfer"]).toBe("Vát mép");
  expect(vi.translation["command.modify.explode"]).toBe("Phân rã hình học");
  expect(vi.translation["common.tolerance"]).toBe("Dung sai");
 });
});
