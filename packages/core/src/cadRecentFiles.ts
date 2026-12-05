// Local-only original CAD file history. AGPL-3.0.
export type CadRecent = {id:string;name:string;kind:"2D"|"3D";state:"loaded"|"partial";openedAt:number;modified:number;size:number;mime:string;bytes:Blob};
const MAX_COUNT=20,MAX_BYTES=100*1024*1024;
const dbName="gis-cad-recent-files-v1";
function openRecent():Promise<IDBDatabase>{
    return new Promise((resolve,reject)=>{
        const request=indexedDB.open(dbName,1);
        request.onupgradeneeded=()=>request.result.createObjectStore("files",{keyPath:"id"});
        request.onsuccess=()=>resolve(request.result);
        request.onerror=()=>reject(request.error);
    });
}
export async function listCadFiles():Promise<CadRecent[]>{
    const db=await openRecent();
    try{return await new Promise((resolve,reject)=>{
        const r=db.transaction("files","readonly").objectStore("files").getAll();
        r.onsuccess=()=>resolve((r.result as CadRecent[]).sort((a,b)=>b.openedAt-a.openedAt));r.onerror=()=>reject(r.error);
    });}finally{db.close();}
}
export async function rememberCadFile(file:File,kind:CadRecent["kind"],state:CadRecent["state"]="loaded"):Promise<void>{
    if(typeof indexedDB==="undefined")return;
    if(file.size>MAX_BYTES)throw Error("Recent files: file exceeds 100 MB storage limit");
    const bytes=await file.arrayBuffer();
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
    const id=kind+":"+file.name+":"+hash;
    const item:CadRecent={id,name:file.name,kind,state,openedAt:Date.now(),modified:file.lastModified,size:file.size,mime:file.type,bytes:new Blob([bytes],{type:file.type})};
    const db=await openRecent();
    try{await new Promise<void>((resolve,reject)=>{
        const tx=db.transaction("files","readwrite"),store=tx.objectStore("files");
        tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
        const r=store.getAll();
        r.onsuccess=()=>{
            const existing=(r.result as CadRecent[]).filter(x=>x.id!==id).sort((a,b)=>b.openedAt-a.openedAt);
            let size=item.size,count=1;
            for(const old of existing){if(count>=MAX_COUNT||size+old.size>MAX_BYTES)store.delete(old.id);else{count++;size+=old.size;}}
            store.put(item);
        };
    });}finally{db.close();}
}
export async function removeCadFile(id:string):Promise<void>{
    const db=await openRecent();
    try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction("files","readwrite");tx.objectStore("files").delete(id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}
}
export function recentCadFile(item:CadRecent):File{return new File([item.bytes],item.name,{type:item.mime,lastModified:item.modified});}
