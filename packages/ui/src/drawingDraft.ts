// GIS CAD: 3D to 2D draft using the existing OCCT kernel. No mutation of source.
import { I18n, ShapeNode, GeometryNode, Plane, XYZ, BoundingBox, type IShape, type IDocument, type INode, type XYZLike } from "@chili3d/core";
import { saveCadFile } from "./cadFileSave";
import { openAdvancedCadViewer } from "./home/advancedCadViewer";
type Segment=[number,number,number,number];
type ViewData={name:string;lines:Segment[];fallback:boolean};
type DraftInfo={name:string;code:string;rev:string;material:string;tolerance:string;roughness:string;units:"mm"|"inch"|"unknown"};
const xyz=(x:number,y:number,z:number)=>({x,y,z});
const dot=(a:XYZLike,b:XYZLike)=>a.x*b.x+a.y*b.y+a.z*b.z;
const unit=(v:XYZLike)=>{const n=Math.hypot(v.x,v.y,v.z);return xyz(v.x/n,v.y/n,v.z/n);};
const cross=(a:XYZLike,b:XYZLike)=>xyz(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);
export function projectSegments(p:ArrayLike<number>,normal:XYZLike,right:XYZLike):Segment[]{
 const x=unit(right),y=unit(cross(unit(normal),x));const result:Segment[]=[];
 for(let i=0;i+5<p.length;i+=6){const a=xyz(p[i],p[i+1],p[i+2]),b=xyz(p[i+3],p[i+4],p[i+5]);const s:Segment=[dot(a,x),dot(a,y),dot(b,x),dot(b,y)];if(s.every(Number.isFinite)&&Math.hypot(s[2]-s[0],s[3]-s[1])>1e-8)result.push(s);}
 return result;
}
export function makeDraftViews(comp:IShape,section:boolean):ViewData[]{
 const views:[string,XYZLike,XYZLike][]=[
 ["HÌNH CHIẾU ĐỨNG",xyz(0,-1,0),xyz(1,0,0)],
 ["HÌNH CHIẾU BẰNG",xyz(0,0,1),xyz(1,0,0)],
 ["HÌNH CHIẾU CẠNH PHẢI",xyz(1,0,0),xyz(0,1,0)],
 ["HÌNH CHIẾU TRỤC ĐO",xyz(1,-1,1),xyz(1,1,0)]];
 const output:ViewData[]=[];let edges:Float32Array|undefined;
 for(const [name,normal,right] of views){
  let projected:IShape|undefined;let lines:Segment[]=[];
  try{projected=comp.hlr(xyz(0,0,0),unit(normal),unit(right));if(!projected.isNull())lines=projectSegments(projected.edgesMeshPosition().position,xyz(0,0,1),xyz(1,0,0));}catch(e){console.warn("CAD projection",e);}finally{projected?.dispose();}
  const fallback=lines.length===0;
  if(fallback){edges??=comp.edgesMeshPosition().position;lines=projectSegments(edges,normal,right);}
  if(!lines.length)throw Error("Empty projected view: "+name);
  output.push({name,lines,fallback});
 }
 if(section){
  let cut:IShape|undefined;
  try{const center=BoundingBox.center(comp.boundingBox());cut=comp.section(Plane.XY.translateTo(center));if(!cut.isNull()){const lines=projectSegments(cut.edgesMeshPosition().position,xyz(0,0,1),xyz(1,0,0));if(lines.length)output.push({name:"MẶT CẮT XY QUA TÂM BAO HÌNH (CHƯA GẠCH)",lines,fallback:false});}}
  finally{cut?.dispose();}
 }
 return output;
}
function bounds(lines:Segment[]){let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const [x,y,u,v] of lines){minX=Math.min(minX,x,u);maxX=Math.max(maxX,x,u);minY=Math.min(minY,y,v);maxY=Math.max(maxY,y,v);}return {minX,minY,maxX,maxY,w:maxX-minX,h:maxY-minY};}
export function createDraftDxf(views:ViewData[],info:DraftInfo,box:{min:XYZLike;max:XYZLike}):string{
 if(views.length<4||views.some(v=>!v.lines.length))throw Error("Incomplete projection");
 const maxSegments=250000;if(views.reduce((n,v)=>n+v.lines.length,0)>maxSegments)throw Error("Drawing too complex");
 const d:(string|number)[]=[];const put=(...a:(string|number)[])=>d.push(...a);
 const safe=(s:string)=>s.replace(/[\r\n\u0000-\u001f]/g," ").slice(0,150);
 const n=(v:number)=>Number(v.toFixed(6));
 const line=(layer:string,x:number,y:number,u:number,v:number)=>put(0,"LINE",8,layer,10,n(x),20,n(y),30,0,11,n(u),21,n(v),31,0);
 const text=(x:number,y:number,size:number,s:string)=>put(0,"TEXT",8,"NOTES",10,n(x),20,n(y),30,0,40,n(size),1,safe(s),7,"STANDARD");
 const rect=(x:number,y:number,w:number,h:number)=>{line("FRAME",x,y,x+w,y);line("FRAME",x+w,y,x+w,y+h);line("FRAME",x+w,y+h,x,y+h);line("FRAME",x,y+h,x,y);};
 const sizes=views.map(v=>bounds(v.lines));const extent=Math.max(1,...sizes.map(b=>Math.max(b.w,b.h)));const label=extent*.035,gap=extent*.22,cellW=Math.max(...sizes.map(b=>b.w))+gap,cellH=Math.max(...sizes.map(b=>b.h))+gap*1.8;
 const cols=2,rows=Math.ceil(views.length/cols),left=gap*.3,bottom=gap*1.8,gridW=cellW*cols,gridH=cellH*rows;
 put(0,"SECTION",2,"HEADER",9,"$ACADVER",1,"AC1021",9,"$INSUNITS",70,info.units==="mm"?4:info.units==="inch"?1:0,0,"ENDSEC");
 put(0,"SECTION",2,"TABLES",0,"TABLE",2,"LTYPE",70,1,0,"LTYPE",2,"CONTINUOUS",70,0,3,"Solid line",72,65,73,0,40,0,0,"ENDTAB",0,"TABLE",2,"LAYER",70,3);
 for(const [name,color] of [["GEOMETRY",7],["NOTES",7],["FRAME",7]])put(0,"LAYER",2,name,70,0,62,color,6,"CONTINUOUS");
 put(0,"ENDTAB",0,"TABLE",2,"STYLE",70,1,0,"STYLE",2,"STANDARD",70,0,40,0,41,1,50,0,71,0,42,1,3,"NotoSansCJKkr-Regular.otf",4,"",0,"ENDTAB",0,"ENDSEC",0,"SECTION",2,"ENTITIES");
 // Third-angle-style positions: top above front, right beside front; views use common 1:1 model units.
 const slots=[[0,1],[0,0],[1,1],[1,0],[0,2]];
 views.forEach((v,i)=>{const [col,row]=slots[i]??[i%2,Math.floor(i/2)];const b=sizes[i],x=left+col*cellW+gap*.25,y=bottom+(rows-1-row)*cellH+gap*.7;for(const s of v.lines)line("GEOMETRY",s[0]-b.minX+x,s[1]-b.minY+y,s[2]-b.minX+x,s[3]-b.minY+y);text(x,y-gap*.3,label,v.name+(v.fallback?" – KHUNG DÂY":""));});
 rect(0,0,gridW+left*2,gridH+bottom+gap);
 const W=gridW+left*2;line("FRAME",0,bottom*.95,W,bottom*.95);
 const unitText=info.units==="unknown"?"CHƯA XÁC NHẬN":info.units;
 const val=(x:number)=>Number(x.toFixed(3)).toString();
 text(left,bottom*.76,label,"GIS CAD | BẢN NHÁP – KHÔNG DÙNG GIA CÔNG / NGHIỆM THU");
 text(left,bottom*.57,label,"CHI TIẾT: "+info.name+" | MÃ: "+(info.code||"CHƯA NHẬP")+" | REV: "+(info.rev||"CHƯA NHẬP"));
 text(left,bottom*.39,label,"VẬT LIỆU: "+(info.material||"CHƯA XÁC NHẬN")+" | DUNG SAI: "+(info.tolerance||"CHƯA XÁC NHẬN")+" | ĐỘ NHÁM: "+(info.roughness||"CHƯA XÁC NHẬN"));
 text(left,bottom*.22,label,"BAO HÌNH X/Y/Z (THAM KHẢO): "+[box.max.x-box.min.x,box.max.y-box.min.y,box.max.z-box.min.z].map(val).join(" / ")+" | ĐƠN VỊ: "+unitText);
 text(left,bottom*.06,label*.75,"ĐƯỜNG CONG RỜI RẠC; NÉT KHUẤT, KÍCH THƯỚC CHI TIẾT VÀ YÊU CẦU GIA CÔNG CẦN KIỂM TRA.");
 put(0,"ENDSEC",0,"EOF");return d.join("\n")+"\n";
}
export function openDrawingDraft(doc:IDocument|undefined){
 const vi=String(I18n.currentLanguage()).toLowerCase().startsWith("vi"),tr=(v:string,e:string)=>vi?v:e;
 if(!doc){alert(tr("Hãy mở mô hình 3D trước.","Open a 3D model first."));return;}
 const all=doc.modelManager.findNodes().filter(n=>n instanceof GeometryNode&&n.visible&&n.parentVisible&&!!doc.visual.context.getVisual(n));
 const selected=doc.selection.getSelectedNodes();
 const included=(n:typeof all[number])=>{if(!selected.length)return true;for(let p:INode|undefined=n;p;p=p.parent)if(selected.includes(p))return true;return false;};
 const source=all.filter(included).filter(n=>!(n instanceof ShapeNode&&n.isReferenceGeometry));
 const nodes=source.filter((n):n is ShapeNode=>n instanceof ShapeNode&&n.shape.isOk);
 if(!nodes.length){alert(tr("Không có khối CAD B-Rep được chọn. STL/lưới và các đối tượng không có B-Rep chưa hỗ trợ.","No supported B-Rep shape. Mesh-only objects are not supported."));return;}
 if(nodes.length!==source.length){alert(tr("Có đối tượng không hỗ trợ trong phạm vi. Hãy chọn riêng các khối STEP/IGES.","Unsupported objects in scope. Select only STEP/IGES bodies."));return;}
 const dialog=document.createElement("dialog");Object.assign(dialog.style,{width:"min(92vw,540px)",maxHeight:"86dvh",overflowY:"auto",background:"var(--background-color)",color:"var(--foreground-color)",borderRadius:"10px",padding:"14px"});
 const heading=document.createElement("h3");heading.textContent=tr("3D → 2D / Bản vẽ gia công nháp","3D → 2D / Manufacturing draft");dialog.append(heading);
 const fields=(label:string,initial="")=>{const l=document.createElement("label");l.style.cssText="display:flex;flex-direction:column;gap:4px;margin:7px 0";l.textContent=label;const input=document.createElement("input");input.value=initial;input.maxLength=100;input.style.minHeight="40px";l.append(input);dialog.append(l);return input;};
 const name=fields(tr("Tên chi tiết","Part name"),doc.name),code=fields(tr("Mã chi tiết","Part code")),rev=fields("REV"),material=fields(tr("Vật liệu (tự xác nhận)","Material (confirm)")),tol=fields(tr("Dung sai (tự xác nhận)","Tolerance (confirm)")),rough=fields(tr("Độ nhám (tự xác nhận)","Roughness (confirm)"));
 const units=document.createElement("select");for(const [v,t] of [["unknown",tr("Đơn vị chưa xác nhận","Units unconfirmed")],["mm","mm"],["inch","inch"]]){const o=document.createElement("option");o.value=v;o.textContent=t;units.append(o);}dialog.append(units);
 const section=document.createElement("input");section.type="checkbox";const sl=document.createElement("label");sl.style.display="block";sl.append(section,document.createTextNode(tr(" Thêm mặt cắt XY qua tâm bao hình"," Add mid-XY section")));dialog.append(sl);
 const note=document.createElement("p");note.textContent=tr("Tạo 4 hình chiếu từ "+nodes.length+" khối. Đường cong xuất dạng đoạn thẳng; nét khuất chưa được xác minh. Không tự suy đoán thông số gia công.","Create four views from "+nodes.length+" bodies. Curves are segmented; hidden lines are unverified. Manufacturing specifications are not inferred.");dialog.append(note);
 const bar=document.createElement("div");bar.style.cssText="display:flex;gap:6px;flex-wrap:wrap";dialog.append(bar);
 const btn=(label:string,fn:()=>void)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.style.minHeight="44px";b.onclick=fn;bar.append(b);return b;};
 let file:File|undefined;
 const close=btn(tr("Đóng","Close"),()=>dialog.close());
 const generate=btn(tr("Tạo bản vẽ nháp","Generate draft"),()=>{
 generate.disabled=true;close.disabled=true;save.disabled=saveAs.disabled=preview.disabled=true;file=undefined;note.textContent=tr("Đang chiếu hình học…","Generating geometry…");
 requestAnimationFrame(()=>setTimeout(()=>{
 let comp:IShape|undefined;const copies:IShape[]=[];
 try{
 for(const n of nodes)copies.push(n.shape.value.transformedMul(n.worldTransform()));
 const result=doc.application.shapeProvider.factory.combine(copies);if(!result.isOk)throw Error(result.error);comp=result.value;
 const views=makeDraftViews(comp,section.checked);
 if(section.checked&&views.length<5)throw Error("Section empty");
 const dxf=createDraftDxf(views,{name:name.value,code:code.value,rev:rev.value,material:material.value,tolerance:tol.value,roughness:rough.value,units:units.value as DraftInfo["units"]},comp.boundingBox());
 file=new File([dxf],(name.value||"GIS").replace(/[\\/:*?"<>|]/g,"_")+"-DRAFT.dxf",{type:"application/dxf"});
 note.textContent=tr("Đã tạo bản nháp DXF. Mở xem trước để kiểm tra và xuất PDF; không dùng gia công.","DXF draft ready. Preview to verify and export PDF; not for manufacturing.");save.disabled=saveAs.disabled=preview.disabled=false;
 }catch(e){console.error(e);note.textContent=tr("Không tạo được bản nháp. Kiểm tra khối được chọn hoặc bỏ mặt cắt.","Draft generation failed. Check the selected shapes or omit the section.");}
 finally{comp?.dispose();for(const s of copies)s.dispose();generate.disabled=close.disabled=false;}
 },0));
 });
 const saveFile=(chooseLocation:boolean)=>{if(file)void saveCadFile(file,chooseLocation).then(r=>{if(r.saved)note.textContent=tr("Đã lưu và kiểm tra: ","Saved and verified: ")+r.path+" ("+r.bytes+" byte)";}).catch(e=>{console.error(e);note.textContent=tr("Không lưu được DXF.","Could not save DXF.");});};
 const save=btn(tr("Lưu Downloads","Save Downloads"),()=>saveFile(false));
 const saveAs=btn(tr("Chọn nơi lưu","Save as"),()=>saveFile(true));
 const preview=btn(tr("Xem 2D / Xuất PDF","Preview 2D / PDF"),()=>{if(file){dialog.close();openAdvancedCadViewer(file);}});
 save.disabled=saveAs.disabled=preview.disabled=true;
 dialog.addEventListener("cancel",e=>{if(generate.disabled)e.preventDefault();});
 dialog.addEventListener("close",()=>dialog.remove(),{once:true});document.body.append(dialog);dialog.showModal();
}
