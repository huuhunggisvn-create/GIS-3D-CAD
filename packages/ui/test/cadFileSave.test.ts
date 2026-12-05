import {describe,expect,test} from "@rstest/core";
import {validateSaveResult} from "../src/cadFileSave";
describe("CAD export verification",()=>{
 test("rejects zero or mismatched byte count",()=>{expect(()=>validateSaveResult({saved:true,bytes:0,path:"a.pdf",sha256:"hash"},100)).toThrow();expect(()=>validateSaveResult({saved:true,bytes:99,path:"a.pdf",sha256:"hash"},100)).toThrow();});
 test("accepts verified byte count, rejects missing proof",()=>{expect(validateSaveResult({saved:true,bytes:100,path:"Downloads/GIS CAD/a.pdf",sha256:"hash"},100).saved).toBe(true);expect(()=>validateSaveResult({saved:true,bytes:100},100)).toThrow();});
 test("cancel is not success",()=>expect(validateSaveResult({saved:false},100).saved).toBe(false));
});
