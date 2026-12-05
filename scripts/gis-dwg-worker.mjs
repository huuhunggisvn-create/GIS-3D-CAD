// LibreDWG (GPL-3.0-or-later), via @mlightcad/libredwg-web.
import { LibreDwg } from "@mlightcad/libredwg-web";
import { createModule } from "@mlightcad/libredwg-web/wasm/libredwg-web.js";
self.onmessage = async ({data}) => {
    try {
        const {drawing, wasm} = data;
        if (!(drawing instanceof ArrayBuffer) || !drawing.byteLength) throw new Error("Empty DWG file");
        if (!(wasm instanceof ArrayBuffer) || !WebAssembly.validate(wasm)) throw new Error("Invalid packaged LibreDWG WASM");
        // Supply actual bytes. No worker-side implicit fetch, URL guessing or streaming MIME dependence.
        const module = await createModule({wasmBinary:new Uint8Array(wasm)});
        const engine = LibreDwg.createByWasmInstance(module);
        const result = engine.dwg_write_dxf(drawing);
        if (!result || !result.length) throw new Error("LibreDWG could not convert this DWG");
        self.postMessage({text:new TextDecoder().decode(result)});
    } catch(error) {
        self.postMessage({error:String(error)});
    }
};
