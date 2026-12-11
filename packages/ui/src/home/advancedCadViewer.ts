// Isolated 2D renderer; retain Chili3D and the basic viewer as fallback.
import { Config, I18n, rememberCadFile } from "@chili3d/core";
import { saveCadFile } from "../cadFileSave";
import { openCadGlossary } from "../cadGlossary";
import { openMobileDxfViewer } from "./mobileDxfViewer";
let activeClose:(()=>void)|undefined;
export function closeAdvancedCadViewer(){activeClose?.();}
export function openAdvancedCadViewer(initialFile?:File){
    closeAdvancedCadViewer();
    const frame=document.createElement("iframe");
    const url=new URL("gis-2d/index.html",document.baseURI);
    url.searchParams.set("lang",String(I18n.currentLanguage()));
    url.searchParams.set("theme",Config.instance.themeMode);
    frame.src=url.href;frame.title="GIS CAD 2D";
    Object.assign(frame.style,{position:"fixed",inset:"0",width:"100%",height:"100%",border:"0",zIndex:"2147483000",background:"var(--background-color)"});
    let last=initialFile;
    const close=()=>{window.removeEventListener("message",receive);frame.remove();if(activeClose===close)activeClose=undefined;};
    activeClose=close;
    function receive(e:MessageEvent){
        if(e.source!==frame.contentWindow||e.origin!==window.location.origin||!e.data||e.data.channel!=="gis-2d")return;
        const {action,file,theme,chooseLocation}=e.data;
        if(action==="ready"&&last)frame.contentWindow?.postMessage({channel:"gis-2d",action:"load",file:last},window.location.origin);
        if(action==="close")close();
        if(action==="glossary")openCadGlossary();
        if(action==="save-file"&&file instanceof File&&/\.(pdf|dxf)$/i.test(file.name)&&file.size<=100*1024*1024)void saveCadFile(file,chooseLocation===true).then(r=>{if(r.saved)alert((String(I18n.currentLanguage()).startsWith("vi")?"Đã lưu và kiểm tra: ":"Saved and verified: ")+r.path+"\n"+r.bytes+" byte");}).catch(e=>{console.error(e);alert(String(I18n.currentLanguage()).startsWith("vi")?"Không lưu được tệp bản vẽ.":"Could not save drawing file.");});
        if(action==="theme"&&(theme==="light"||theme==="dark"))Config.instance.themeMode=theme;
        if(action==="selected"&&file instanceof File)last=file;
        if(action==="opened"&&file instanceof File){last=file;void rememberCadFile(file,"2D","partial").catch(err=>console.warn("CAD history:",err));}
        if(action==="fallback"){close();openMobileDxfViewer(last);}
    }
    window.addEventListener("message",receive);
    document.body.append(frame);
}
