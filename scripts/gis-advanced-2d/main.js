import {AcApDocManager,AcEdOpenMode,layoutBackgroundColorFromRgb} from "@mlightcad/cad-simple-viewer";
import {AcDbDatabaseConverterManager,AcDbFileType} from "@mlightcad/data-model";
import {AcDbLibreDwgConverter} from "@mlightcad/libredwg-converter";
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const lang=(params.get("lang")||"en").toLowerCase();
const vi=lang.startsWith("vi"),ko=lang.startsWith("ko");
const tr=(v,k,e)=>vi?v:ko?k:e;
const labels={back:tr("Quay lại","뒤로","Back"),open:tr("Mở DWG / DXF","DWG / DXF 열기","Open DWG / DXF"),fit:tr("Vừa màn","전체 보기","Fit"),theme:tr("Ngày / Đêm","밝게 / 어둡게","Day / Night"),pan:tr("Di chuyển","이동","Pan"),dist:tr("Khoảng cách","거리","Distance"),angle:tr("Góc","각도","Angle"),arc:tr("Đo cung","호 측정","Arc"),clear:tr("Xóa đo","측정 지우기","Clear"),basic:tr("2D dự phòng","기본 뷰어","Basic viewer")};
for(const [id,label] of Object.entries(labels))$(id).textContent=label;
$("notice").textContent=tr("Bộ xem CAD mới · Font thay thế có thể khác bản gốc. Chưa dùng nghiệm thu khi chưa đối chiếu.","새 CAD 뷰어 · 대체 글꼴은 원본과 다를 수 있습니다. 검증 전 최종 검사 금지.","New CAD viewer · substituted fonts may differ. Verify against the original before inspection.");
const send=(action,extra={})=>parent.postMessage({channel:"gis-2d",action,...extra},location.origin);
let dark=params.get("theme")==="dark"||(params.get("theme")!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);
let manager,opening=false,opened=false;
const busy=()=>document.querySelectorAll("[data-command]").forEach(b=>b.disabled=opening||!opened);
const status=(s,state)=>{$("status").textContent=s;document.body.dataset.state=state;};
const asset=name=>new URL("assets/"+name,location.href).href;
async function initialize(){
    if(manager)return manager;
    const worker=asset("libredwg-parser-worker.js");
    AcDbDatabaseConverterManager.instance.register(AcDbFileType.DWG,new AcDbLibreDwgConverter({convertByEntityType:false,useWorker:true,parserWorkerUrl:worker}));
    AcApDocManager.createInstance({container:$("viewer"),autoResize:true,baseUrl:new URL("./",location.href).href,useMainThreadDraw:true,disableExport:true,checkWorkersOnInit:true,webworkerFileUrls:{dwgParser:worker,mtextRender:asset("mtext-renderer-worker.js")}});
    manager=AcApDocManager.instance;
    if(!await manager.areWorkersReady())throw Error("Offline CAD workers unavailable");
    return manager;
}
async function load(file){
    if(opening||!file)return;
    if(!/\.(dwg|dxf)$/i.test(file.name)){status("DWG / DXF only","error");return;}
    opening=true;opened=false;busy();send("selected",{file});$("name").textContent=file.name;
    status(tr("Đang đọc bản vẽ…","도면 읽는 중…","Opening drawing…"),"loading");
    try{
        const m=await initialize();
        const bg=layoutBackgroundColorFromRgb(dark?0x000000:0xffffff);
        const ok=await m.openDocument(file.name,await file.arrayBuffer(),{mode:AcEdOpenMode.Review,progressiveRendering:false,circleSides:128,drawNoPlotLayers:true,sysVars:{modelbkcolor:bg,paperbkcolor:bg}});
        if(!ok)throw Error("CAD open returned false");
        opened=true;send("opened",{file});
        status(tr("Đã mở · cần đối chiếu bản gốc","열림 · 원본 확인 필요","Opened · verify original"),"opened");
    }catch(e){status(String(e),"error");}finally{opening=false;busy();}
}
$("open").onclick=()=>{$("file").value="";$("file").click();};
$("file").onchange=()=>void load($("file").files?.[0]);
$("back").onclick=()=>send("close");$("basic").onclick=()=>send("fallback");
$("theme").onclick=()=>{dark=!dark;document.body.classList.toggle("light",!dark);send("theme",{theme:dark?"dark":"light"});if(opened)manager.sendStringToExecute("switchbg");};
document.body.classList.toggle("light",!dark);
for(const b of document.querySelectorAll("[data-command]"))b.onclick=()=>{try{if(b.dataset.command==="fit")manager.context.view.zoomToFitDrawing();else manager.sendStringToExecute(b.dataset.command);}catch(e){status(String(e),"error");}};
window.addEventListener("message",e=>{if(e.origin===location.origin&&e.source===parent&&e.data?.channel==="gis-2d"&&e.data.action==="load")void load(e.data.file);});
busy();status(tr("Chọn bản vẽ","도면 선택","Select a drawing"),"ready");send("ready");
