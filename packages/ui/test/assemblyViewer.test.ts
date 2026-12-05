import {describe,expect,test} from "@rstest/core";
import {Matrix4} from "@chili3d/core";
import {displacedLocal,explodeOffsets} from "../src/assemblyViewer";
describe("GIS assembly preview",()=>{
    test("zero displacement preserves local transform inside a translated parent",()=>{
        const local=Matrix4.fromTranslation(3,4,5),parent=Matrix4.fromTranslation(10,20,30),world=local.multiply(parent);
        expect(displacedLocal(local,world,{x:0,y:0,z:0})?.equals(local)).toBe(true);
    });
    test("visual movement is world aligned even inside a parent",()=>{
        const local=Matrix4.fromTranslation(3,4,5),parent=Matrix4.fromTranslation(10,20,30),world=local.multiply(parent);
        const moved=displacedLocal(local,world,{x:8,y:0,z:-2})!;
        expect(moved.multiply(parent).equals(world.multiply(Matrix4.fromTranslation(8,0,-2)))).toBe(true);
        expect(local.translationPart().x).toBe(3);
    });
    test("axis explode orders parts and returns zero at reset",()=>{
        const pts=[{x:0,y:0,z:10},{x:0,y:0,z:0},{x:0,y:0,z:5}];
        const offsets=explodeOffsets(pts,pts[2],10,1,"z");
        expect(offsets.map(p=>p.z)).toEqual([4,-4,0]);
        expect(explodeOffsets(pts,pts[2],10,0,"z").every(p=>p.x===0&&p.y===0&&p.z===0)).toBe(true);
    });
});
