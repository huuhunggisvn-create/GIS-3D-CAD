// LibreDWG (GPL-3.0-or-later), via @mlightcad/libredwg-web.
import { LibreDwg, createModule } from "@mlightcad/libredwg-web";
function decodeCadBytes(bytes){
    try{return new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{}
    const probe=new TextDecoder("windows-1252").decode(bytes.subarray(0,65536));
    const page=/\$DWGCODEPAGE\s*\r?\n\s*3\s*\r?\n\s*([^\r\n]+)/i.exec(probe)?.[1].trim().toUpperCase()??"";
    const enc={ANSI_949:"euc-kr",ANSI_932:"shift_jis",ANSI_936:"gbk",ANSI_950:"big5",ANSI_1258:"windows-1258",ANSI_1251:"windows-1251",ANSI_1252:"windows-1252",DOS949:"euc-kr"};
    return new TextDecoder(enc[page]??"utf-8").decode(bytes);
}
self.onmessage = async ({data}) => {
    try {
        const {drawing, wasm, raw} = data;
        if (!(drawing instanceof ArrayBuffer) || !drawing.byteLength) throw new Error("Empty DWG file");
        if (!(wasm instanceof ArrayBuffer) || !WebAssembly.validate(wasm)) throw new Error("Invalid packaged LibreDWG WASM");
        // Supply actual bytes. No worker-side implicit fetch, URL guessing or streaming MIME dependence.
        const module = await createModule({wasmBinary:new Uint8Array(wasm)});
        const engine = LibreDwg.createByWasmInstance(module);
        const result = engine.dwg_write_dxf(drawing);
        if (!result || !result.length) throw new Error("LibreDWG could not convert this DWG");
        if(raw===true){const bytes=new Uint8Array(result);self.postMessage({bytes:bytes.buffer},[bytes.buffer]);}
        else self.postMessage({text:decodeCadBytes(result)});
    } catch(error) {
        self.postMessage({error:String(error)});
    }
};
