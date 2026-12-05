// Save generated CAD files without changing or uploading the source.
type SaveResult={saved:boolean;name?:string};
type NativeSave={save(options:{name:string;mime:string;data:string}):Promise<SaveResult>};
export async function saveCadFile(file:File):Promise<SaveResult>{
 const cap=(window as unknown as {Capacitor?:{isNativePlatform?:()=>boolean;registerPlugin?:(name:string)=>NativeSave;Plugins?:Record<string,NativeSave>}}).Capacitor;
 if(cap?.isNativePlatform?.()){
  const plugin=cap.Plugins?.["GisFileSave"]??cap.registerPlugin?.("GisFileSave");
  if(plugin){
   const data=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(",")[1]??"");r.onerror=()=>reject(r.error);r.readAsDataURL(file);});
   return plugin.save({name:file.name,mime:file.type||"application/octet-stream",data});
  }
 }
 const url=URL.createObjectURL(file),a=document.createElement("a");a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 return {saved:false,name:file.name};
}
