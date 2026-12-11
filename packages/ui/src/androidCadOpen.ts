// GIS CAD: receive Android ACTION_VIEW / ACTION_SEND without changing existing importers.
import { CAMERA_FLY_DURATION,I18n,Transaction, type IApplication } from "@chili3d/core";
import { closeAdvancedCadViewer,openAdvancedCadViewer } from "./home/advancedCadViewer";
const LIMIT=100*1024*1024;
export function cadFileKind(name:string):"2D"|"3D"|undefined{
 if(/\.(dwg|dxf)$/i.test(name))return "2D";
 if(/\.(step|stp|iges|igs|stl)$/i.test(name))return "3D";
}
type Incoming={available:boolean;name?:string;kind?:string};
type Chunk={data:string;bytes:number;eof:boolean};
type Bridge={next():Promise<Incoming>;readChunk():Promise<Chunk>;cancel():Promise<void>};
export async function readIncomingCad(plugin:Bridge,info:Incoming):Promise<File>{
 if(!info.name||cadFileKind(info.name)!==info.kind)throw Error("Unsupported CAD file");
 const chunks:ArrayBuffer[]=[];let total=0;
 for(let i=0;i<=Math.ceil(LIMIT/(512*1024));i++){
  const result=await plugin.readChunk(),decoded=atob(result.data);
  if(decoded.length!==result.bytes||result.bytes<0||result.bytes>512*1024||(!result.eof&&!result.bytes))throw Error("CAD chunk mismatch");
  total+=decoded.length;if(total>LIMIT)throw Error("CAD file too large");
  if(decoded.length){const buffer=new ArrayBuffer(decoded.length),bytes=new Uint8Array(buffer);for(let j=0;j<bytes.length;j++)bytes[j]=decoded.charCodeAt(j);chunks.push(buffer);}
  if(result.eof){if(!total)throw Error("Empty CAD file");return new File(chunks,info.name,{type:"application/octet-stream"});}
 }
 throw Error("Incomplete CAD file");
}
let installed=false;
export function installAndroidCadOpen(app:IApplication){
 if(installed)return;
 const cap=(window as unknown as {Capacitor?:{isNativePlatform?:()=>boolean;registerPlugin?:(name:string)=>Bridge;Plugins?:Record<string,Bridge>}}).Capacitor;
 if(!cap?.isNativePlatform?.())return;
 const plugin=cap.Plugins?.["GisCadOpen"]??cap.registerPlugin?.("GisCadOpen");if(!plugin)return;
 installed=true;let busy=false;
 const tick=async()=>{
  if(busy||document.hidden||app.executingCommand||document.querySelector("dialog[open]"))return;
  busy=true;
  try{
   const info=await plugin.next();if(!info.available)return;
   const file=await readIncomingCad(plugin,info);
   if(cadFileKind(file.name)==="2D"){openAdvancedCadViewer(file);}
   else{
    closeAdvancedCadViewer();
    const doc=await app.newDocument(file.name);
    await Transaction.executeAsync(doc,"import model",async()=>{await app.dataExchange.import(doc,[file]);});
    app.activeView?.cameraController.fitContent({duration:CAMERA_FLY_DURATION,scope:"all"});
   }
  }catch(e){
   console.warn("GIS CAD external open",e);
   try{await plugin.cancel();}catch{}
   alert(String(I18n.currentLanguage()).startsWith("vi")?"GIS CAD chỉ mở DWG, DXF, STEP, STP, IGES, IGS, STL. Nếu đã đúng định dạng, kiểm tra quyền đọc và dung lượng (tối đa 100 MB).":"GIS CAD opens DWG, DXF, STEP, STP, IGES, IGS and STL only. For supported files, check read permission and size (100 MB limit).");
  }finally{busy=false;}
 };
 window.setInterval(()=>void tick(),1000);
 window.addEventListener("focus",()=>void tick());
 void tick();
}
