// Verified export path. Do not use WebView blob downloads on Android.
export type SaveResult={saved:boolean;name?:string;path?:string;bytes?:number;sha256?:string;requested?:boolean};
type NativeSave={save(options:{name:string;mime:string;data:string;bytes:number;chooseLocation:boolean}):Promise<SaveResult>};
export function validateSaveResult(result:SaveResult,expected:number):SaveResult{
 if(result.saved&&(!Number.isSafeInteger(expected)||expected<=0||result.bytes!==expected||!result.sha256||!result.path))throw Error("Saved file verification failed");
 return result;
}
export async function saveCadFile(file:File,chooseLocation=false):Promise<SaveResult>{
 if(!file.size||file.size>100*1024*1024)throw Error("Invalid export file size");
 const cap=(window as unknown as {Capacitor?:{isNativePlatform?:()=>boolean;registerPlugin?:(name:string)=>NativeSave;Plugins?:Record<string,NativeSave>}}).Capacitor;
 if(cap?.isNativePlatform?.()){
  const plugin=cap.Plugins?.["GisFileSave"]??cap.registerPlugin?.("GisFileSave");
  if(!plugin)throw Error("Native file save unavailable");
  const data=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(",")[1]??"");r.onerror=()=>reject(r.error);r.readAsDataURL(file);});
  if(!data)throw Error("Empty export payload");
  return validateSaveResult(await plugin.save({name:file.name,mime:file.type||"application/octet-stream",data,bytes:file.size,chooseLocation}),file.size);
 }
 const url=URL.createObjectURL(file),a=document.createElement("a");a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 return {saved:false,requested:true,name:file.name};
}
