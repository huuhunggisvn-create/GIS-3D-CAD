// Separate manufacturing review packet. Never overwrite source geometry or infer tolerances.
import {PDFDocument,rgb} from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import {renderCadPdf} from "./pdf-export.js";
const MAX=100*1024*1024;
const cleanName=name=>name.replace(/\.[^.]+$/,"").replace(/[\\/:*?"<>|]/g,"_").slice(0,120)||"drawing";
const trLabel=(tr,key)=>({
 part:tr("Tên chi tiết","부품명","Part"),
 code:tr("Mã chi tiết","부품 번호","Part number"),
 rev:"REV",
 units:tr("Đơn vị bản vẽ","도면 단위","Drawing units"),
 material:tr("Vật liệu","재질","Material"),
 tolerance:tr("Dung sai kích thước / hình học","치수 / 기하 공차","Dimensional / geometric tolerances"),
 holes:tr("Lỗ / ren / chiều sâu","홀 / 나사 / 깊이","Holes / threads / depth"),
 edges:tr("Bo tròn / vát mép","라운드 / 모따기","Fillets / chamfers"),
 roughness:tr("Độ nhám / xử lý bề mặt","표면 거칠기 / 처리","Roughness / surface finish"),
 notes:tr("Yêu cầu và ghi chú gia công","가공 요구사항 및 비고","Manufacturing notes")
})[key];
const fields=["part","code","rev","units","material","tolerance","holes","edges","roughness","notes"];
export async function drawingDxfCopy(source){
 if(!source.size||source.size>MAX)throw Error("Invalid drawing size");
 let bytes=await source.arrayBuffer();
 if(/\.dwg$/i.test(source.name)){
  const response=await fetch(new URL("../dwg-engine/libredwg-web.wasm",location.href));if(!response.ok)throw Error("DWG converter unavailable");
  const wasm=await response.arrayBuffer();if(!WebAssembly.validate(wasm))throw Error("Invalid WASM");
  bytes=await new Promise((resolve,reject)=>{
   const worker=new Worker(new URL("../dwg-engine/worker.js",location.href),{type:"module"});
   const finish=(err,value)=>{clearTimeout(timer);worker.terminate();err?reject(err):resolve(value);};
   const timer=setTimeout(()=>finish(Error("DWG conversion timeout")),120000);
   worker.onerror=e=>finish(Error(e.message));worker.onmessage=({data})=>data.bytes instanceof ArrayBuffer?finish(null,data.bytes):finish(Error(data.error||"DWG conversion failed"));
   worker.postMessage({drawing:bytes,wasm,raw:true},[bytes,wasm]);
  });
 }else if(!/\.dxf$/i.test(source.name))throw Error("Unsupported format");
 const view=new Uint8Array(bytes),tail=new TextDecoder("ascii").decode(view.slice(-64)).trim();
 if(!view.length||view.length>MAX||!tail.endsWith("EOF"))throw Error("Incomplete or unsupported binary DXF");
 return new File([bytes],cleanName(source.name)+"-REFERENCE.dxf",{type:"application/dxf"});
}
export async function buildManufacturingPdf(original,source,values,checked,tr){
 const doc=await PDFDocument.load(original);if(!doc.getPageCount())throw Error("Empty drawing PDF");
 const fontUrl=new URL("fonts/NotoSansKR-PDF-Regular.ttf",location.href);
 const response=await fetch(fontUrl);if(!response.ok)throw Error("Missing offline font");
 // Use static TrueType outlines, not CFF/OTF: pdf-lib CFF embedding produced invalid fonts in Android readers.
 const fontBytes=await response.arrayBuffer();if(new DataView(fontBytes).getUint32(0)!==0x00010000)throw Error("Expected static TrueType font");
 doc.registerFontkit(fontkit);const font=await doc.embedFont(fontBytes,{subset:true});
 const W=595.28,H=841.89,M=36;let page,y;
 const dark=rgb(.12,.18,.23),red=rgb(.65,.12,.12);
 function pageStart(){page=doc.addPage([W,H]);y=H-42;page.drawText("GIS CAD",{x:M,y,font,size:17,color:dark});y-=25;
  page.drawText(tr("PHIẾU YÊU CẦU GIA CÔNG – BẢN NHÁP","가공 요구사항 – 초안","MANUFACTURING REQUIREMENTS – DRAFT"),{x:M,y,font,size:12,color:red});y-=24;}
 function line(text,size=10,color=dark){
  const paragraphs=String(text).normalize("NFC").replace(/[\u0000-\u0008\u000b-\u001f]/g," ").split("\n");
  for(const p of paragraphs){let row="";for(const ch of p){if(row&&font.widthOfTextAtSize(row+ch,size)>W-2*M){if(y<46)pageStart();page.drawText(row,{x:M,y,font,size,color});y-=size+5;row="";}row+=ch;}if(y<46)pageStart();page.drawText(row||" ",{x:M,y,font,size,color});y-=size+5;}
 }
 pageStart();
 line(tr("Bản vẽ nguồn: ","원본 도면: ","Source drawing: ")+source.name);
 line(tr("Các trang hình học phía trước được xuất từ bản vẽ đang mở. Không sửa số đo hoặc chú thích gốc.","앞 페이지는 원본 도면에서 출력했습니다. 치수와 주석을 수정하지 않았습니다.","Preceding geometry pages are exported from the open drawing. Source dimensions and annotations are not edited."));
 line(tr("Tỷ lệ in: vừa giấy, không đo trực tiếp trên PDF.","인쇄 축척: 용지에 맞춤. PDF에서 직접 측정하지 마세요.","Print scale: fit to paper; do not measure from PDF."));
 y-=6;
 for(const key of fields){line(trLabel(tr,key)+": "+(values[key]?.trim()||tr("CHƯA XÁC NHẬN","미확인","UNCONFIRMED")));y-=3;}
 line(tr("Đối chiếu kích thước, chú thích, mặt cắt, lớp và phông với nguồn: ","원본 치수, 주석, 단면, 레이어 및 글꼴 확인: ","Source dimensions, notes, sections, layers and fonts reviewed: ")+(checked?tr("Người dùng đã đánh dấu","사용자 확인 표시","User marked"):tr("Chưa xác nhận","미확인","Unconfirmed")));
 y-=5;line(tr("KHÔNG DÙNG GIA CÔNG HOẶC NGHIỆM THU KHI CHƯA ĐƯỢC PHÊ DUYỆT. Không tự suy ra dung sai, ren, vật liệu hoặc độ nhám.","승인 전 가공 및 검사에 사용하지 마십시오. 공차, 나사, 재질 및 거칠기를 추정하지 않습니다.","DO NOT MACHINE OR ACCEPT BEFORE APPROVAL. Tolerances, threads, material and roughness are not inferred."),10,red);
 doc.setTitle(cleanName(source.name)+" - manufacturing draft");return doc.save();
}
let dialog;
export function openManufacturing(manager,source,tr,send){
 if(dialog?.open)return;
 const d=document.createElement("dialog");dialog=d;d.id="manufacturing-dialog";d.style.background=document.body.classList.contains("light")?"#eef3f7":"#172638";d.style.color="inherit";
 const title=document.createElement("h3");title.textContent=tr("Bản vẽ gia công từ 2D – bản nháp","2D 가공 도면 – 초안","2D manufacturing drawing – draft");d.append(title);
 const intro=document.createElement("p");intro.textContent=tr("Giữ các trang hình học từ bản gốc. Bổ sung phiếu yêu cầu gia công vào PDF. DXF là bản tham chiếu, không tự sửa hình học.","원본 도면 페이지를 유지하고 PDF에 가공 요구사항을 추가합니다. DXF는 참조용입니다.","Retain original drawing pages and append manufacturing requirements to PDF. DXF is reference only.");d.append(intro);
 const inputRow=(label,input)=>{const l=document.createElement("label");l.style.cssText="display:flex;flex-direction:column;gap:3px;margin:7px 0";l.textContent=label;l.append(input);d.append(l);return input;};
 const inputs={};
 for(const key of fields){const input=document.createElement(["notes","holes","tolerance","edges"].includes(key)?"textarea":"input");input.id="mfg-"+key;input.maxLength=key==="notes"?500:200;if(key==="part")input.value=cleanName(source.name);inputs[key]=inputRow(trLabel(tr,key),input);}
 const select=(label,options)=>{const s=document.createElement("select");for(const [v,t] of options){const o=document.createElement("option");o.value=v;o.textContent=t;s.append(o);}return inputRow(label,s);};
 const paper=select(tr("Khổ giấy","용지","Paper"),["A4","A3","A2","A1","A0"].map(x=>[x,x]));paper.value="A3";
 const orientation=select(tr("Hướng giấy","방향","Orientation"),[["landscape",tr("Ngang","가로","Landscape")],["portrait",tr("Dọc","세로","Portrait")]]);
 const color=select(tr("Màu bản vẽ","색상","Color"),[["monochrome",tr("Đen trắng","흑백","Monochrome")],["color",tr("Màu gốc","원본 색상","Color")]]);
 const layout=select(tr("Phạm vi","범위","Scope"),[["current",tr("Bố cục hiện tại","현재 배치","Current layout")],["all",tr("Tất cả bố cục","모든 배치","All layouts")]]);
 const check=document.createElement("input");check.type="checkbox";const checkLabel=document.createElement("label");checkLabel.style.cssText="display:flex;align-items:center;gap:8px;margin:10px 0";checkLabel.append(check,document.createTextNode(tr("Đã đối chiếu kích thước và chú thích với bản gốc (không thay thế phê duyệt).","원본 치수 및 주석 확인 (승인 아님).","Reviewed source dimensions and notes (not approval).")));d.append(checkLabel);
 const note=document.createElement("p");note.id="mfg-status";note.setAttribute("role","status");note.textContent=tr("Chưa có file xuất.","아직 내보낸 파일 없음.","No export yet.");d.append(note);
 const bar=document.createElement("div");bar.style.cssText="display:flex;gap:6px;flex-wrap:wrap";d.append(bar);
 let file,busy=false,url;
 const btn=(id,label,fn)=>{const b=document.createElement("button");b.id=id;b.textContent=label;b.onclick=fn;bar.append(b);return b;};
 const close=btn("mfg-close",tr("Đóng","닫기","Close"),()=>{if(!busy)d.close();});
 const make=async kind=>{
  if(busy)return;busy=true;file=undefined;d.dataset.state="generating";generate.disabled=reference.disabled=save.disabled=saveAs.disabled=preview.disabled=close.disabled=true;
  note.textContent=tr("Đang tạo file…","파일 생성 중…","Generating…");
  try{
   if(kind==="pdf"){
    const geometry=await renderCadPdf(manager,{paper:paper.value,orientation:orientation.value,color:color.value,allLayouts:layout.value==="all"});
    const data=await buildManufacturingPdf(geometry,source,Object.fromEntries(fields.map(k=>[k,inputs[k].value])),check.checked,tr);
    file=new File([data],cleanName(source.name)+"-GIA-CONG-NHAP.pdf",{type:"application/pdf"});
   }else file=await drawingDxfCopy(source);
   if(!file.size||file.size>MAX)throw Error("Invalid output size");
   note.textContent=file.name+" · "+file.size.toLocaleString()+" byte · "+tr("Cần đối chiếu trước khi sử dụng.","사용 전 검토 필요.","Review required before use.");
   d.dataset.state="generated";save.disabled=saveAs.disabled=false;preview.disabled=kind!=="pdf";
  }catch(e){console.error(e);d.dataset.state="error";note.textContent=tr("Không xuất được file. Không tạo tệp rỗng hoặc bỏ qua đối tượng lỗi.","내보내기 실패. 빈 파일을 만들지 않습니다.","Export failed. No empty or silently incomplete file created.");}
  finally{busy=false;generate.disabled=reference.disabled=close.disabled=false;}
 };
 const generate=btn("mfg-generate",tr("Tạo PDF gia công nháp","가공 PDF 초안","Generate draft PDF"),()=>void make("pdf"));
 const reference=btn("mfg-dxf",tr("Xuất DXF tham chiếu","참조 DXF","Reference DXF"),()=>void make("dxf"));
 const saveFile=choose=>{if(!file)return;if(parent!==window)send("save-file",{file,chooseLocation:choose});else{const u=URL.createObjectURL(file),a=document.createElement("a");a.href=u;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);}};
 const save=btn("mfg-save",tr("Lưu Downloads","다운로드에 저장","Save Downloads"),()=>saveFile(false));
 const saveAs=btn("mfg-save-as",tr("Chọn nơi lưu","저장 위치 선택","Save as"),()=>saveFile(true));
 const preview=btn("mfg-preview",tr("Xem PDF","PDF 보기","Preview PDF"),()=>{if(!file)return;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(file);const a=document.createElement("a");a.href=url;a.target="_blank";a.rel="noopener";a.click();});
 save.disabled=saveAs.disabled=preview.disabled=true;
 d.addEventListener("cancel",e=>{if(busy)e.preventDefault();});
 d.addEventListener("close",()=>{if(url)URL.revokeObjectURL(url);d.remove();dialog=undefined;},{once:true});document.body.append(d);d.showModal();
}
