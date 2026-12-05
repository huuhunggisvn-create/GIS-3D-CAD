// LibreDWG (GPL-3.0-or-later), via @mlightcad/libredwg-web.
import { LibreDwg } from "@mlightcad/libredwg-web";
self.onmessage = async ({data}) => {
    try {
        const engine = await LibreDwg.create(new URL("./",self.location.href).href);
        const result = engine.dwg_write_dxf(data);
        if (!result || !result.length) throw new Error("LibreDWG could not convert this DWG");
        self.postMessage({text:new TextDecoder().decode(result)});
    } catch(error) {
        self.postMessage({error:String(error)});
    }
};
