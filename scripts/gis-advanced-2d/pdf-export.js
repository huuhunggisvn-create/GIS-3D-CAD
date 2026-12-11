import {AcApSettingManager} from "@mlightcad/cad-simple-viewer";
import {acexPdfBuildRendererOptions} from "@mlightcad/cad-pdf-core";
import {exportDatabaseToPdf} from "@mlightcad/pdf-renderer";
let current;
export async function renderCadPdf(manager,{paper="A4",orientation="landscape",color="monochrome",allLayouts=false}={}){
 const dims={A4:[210,297],A3:[297,420],A2:[420,594],A1:[594,841],A0:[841,1189]}[paper];
 if(!dims)throw Error("Unsupported paper");
 const [w,h]=orientation==="landscape"?[dims[1],dims[0]]:dims;
 const doc=manager.context.doc,db=doc.database;
 const options=acexPdfBuildRendererOptions(db,{title:doc.fileName||doc.docTitle,modelSpaceFit:"extents",exportLayouts:allLayouts,exportEmptyLayouts:false,colorMode:color,textMode:"vector",fontMapping:AcApSettingManager.instance.fontMapping});
 const bytes=await exportDatabaseToPdf(db,{...options,paper:{widthMm:w,heightMm:h},marginMm:8});
 if(bytes.length<100||String.fromCharCode(...bytes.slice(0,5))!=="%PDF-")throw Error("Invalid PDF");
 return bytes;
}
export function openPdfExport(manager,tr,status,send){
 if(current?.open)return;
 const dialog=document.createElement("dialog");current=dialog;dialog.id="pdf-options";
 Object.assign(dialog.style,{maxWidth:"90vw",width:"420px",borderRadius:"10px",padding:"16px",color:"inherit",background:document.body.classList.contains("light")?"#fff":"#172638"});
 const title=document.createElement("h3");title.textContent=tr("Xuất bản vẽ PDF","PDF 도면 내보내기","Export drawing PDF");dialog.append(title);
 const row=(label,items)=>{const l=document.createElement("label");l.style.cssText="display:flex;align-items:center;justify-content:space-between;gap:8px;margin:10px 0";l.append(document.createTextNode(label));const s=document.createElement("select");s.style.minHeight="44px";for(const [v,t] of items){const o=document.createElement("option");o.value=v;o.textContent=t;s.append(o);}l.append(s);dialog.append(l);return s;};
 const paper=row(tr("Khổ giấy","용지","Paper"),[["A4","A4"],["A3","A3"],["A2","A2"],["A1","A1"],["A0","A0"]]);
 const direction=row(tr("Hướng giấy","방향","Orientation"),[["landscape",tr("Ngang","가로","Landscape")],["portrait",tr("Dọc","세로","Portrait")]]);
 const color=row(tr("Màu","색상","Color"),[["monochrome",tr("Đen trắng","흑백","Monochrome")],["color",tr("Màu bản vẽ","컬러","Color")]]);
 const layout=row(tr("Phạm vi","범위","Scope"),[["current",tr("Bố cục hiện tại","현재 배치","Current layout")],["all",tr("Tất cả bố cục","모든 배치","All layouts")]]);
 const note=document.createElement("p");note.textContent=tr("PDF vector, vừa khổ giấy. Không phải bản in tỷ lệ cố định. Kiểm tra phông thay thế và chi tiết trước khi sử dụng.","벡터 PDF, 용지에 맞춤. 고정 축척이 아닙니다. 글꼴과 상세를 확인하세요.","Vector PDF, fit to paper, not fixed scale. Verify substituted fonts and details.");dialog.append(note);
 const buttons=document.createElement("div");buttons.style.cssText="display:flex;gap:8px;flex-wrap:wrap";
 const button=(id,label,action)=>{const x=document.createElement("button");x.id=id;x.textContent=label;x.onclick=action;buttons.append(x);return x;};
 let file,previewUrl;
 const close=button("pdf-close",tr("Đóng","닫기","Close"),()=>dialog.close());
 const generate=button("pdf-generate",tr("Tạo PDF","PDF 생성","Generate PDF"),async()=>{
 generate.disabled=true;close.disabled=true;save.disabled=true;saveAs.disabled=true;preview.disabled=true;file=undefined;
 note.textContent=tr("Đang tạo PDF…","PDF 생성 중…","Generating PDF…");
 try{
 const bytes=await renderCadPdf(manager,{paper:paper.value,orientation:direction.value,color:color.value,allLayouts:layout.value==="all"});
 const doc=manager.context.doc;
 file=new File([bytes],(doc.fileName||doc.docTitle||"drawing").replace(/\.[^.]+$/,"").replace(/[\\/:*?"<>|]/g,"_")+".pdf",{type:"application/pdf"});
 note.textContent=tr("Đã tạo PDF. Chọn Lưu PDF hoặc xem trước (nếu thiết bị hỗ trợ).","PDF 생성 완료. 저장 또는 미리 보기.","PDF generated. Save or preview if supported.");
 dialog.dataset.state="generated";save.disabled=false;saveAs.disabled=false;preview.disabled=false;
 }catch(e){console.error(e);note.textContent=tr("Không xuất được PDF. Hãy kiểm tra bản vẽ.","PDF 내보내기 실패.","PDF export failed.");dialog.dataset.state="error";}
 finally{generate.disabled=false;close.disabled=false;}
 });
 const saveFile=chooseLocation=>{
 if(!file)return;
 if(parent!==window){send("save-file",{file,chooseLocation});}else{const url=URL.createObjectURL(file),a=document.createElement("a");a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
 };
 const save=button("pdf-save",tr("Lưu Downloads","다운로드에 저장","Save Downloads"),()=>saveFile(false));
 const saveAs=button("pdf-save-as",tr("Chọn nơi lưu","저장 위치 선택","Save as"),()=>saveFile(true));
 const preview=button("pdf-preview",tr("Xem trước","미리 보기","Preview"),()=>{if(!file)return;if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=URL.createObjectURL(file);const link=document.createElement("a");link.href=previewUrl;link.target="_blank";link.rel="noopener";link.click();});
 save.disabled=saveAs.disabled=preview.disabled=true;dialog.append(buttons);dialog.addEventListener("close",()=>{if(previewUrl)URL.revokeObjectURL(previewUrl);dialog.remove();current=undefined;},{once:true});document.body.append(dialog);dialog.showModal();
}
