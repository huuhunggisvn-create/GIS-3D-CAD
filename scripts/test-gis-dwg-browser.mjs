import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { existsSync } from "node:fs";
const [engine,fixture]=process.argv.slice(2);
const drawing=await readFile(fixture);
const server=createServer(async(req,res)=>{
    try {
        const p=new URL(req.url,"http://localhost").pathname;
        if(p==="/"){res.setHeader("Content-Type","text/html");res.end("<!doctype html><title>DWG smoke test</title>");return;}
        if(p==="/fixture.dwg"){res.end(drawing);return;}
        if(p!=="/worker.js"&&p!=="/libredwg-web.wasm"){res.writeHead(404);res.end();return;}
        res.setHeader("Content-Type",p.endsWith(".wasm")?"application/wasm":"text/javascript");
        res.end(await readFile(join(engine,p.slice(1))));
    }catch(e){res.writeHead(500);res.end(String(e));}
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
let browser;
try {
    const executablePath=["/usr/bin/google-chrome","/usr/bin/google-chrome-stable","/usr/bin/chromium","/usr/bin/chromium-browser"].find(existsSync);
    if(!executablePath)throw Error("GitHub runner lacks Chromium");
    browser=await chromium.launch({executablePath,headless:true,args:["--no-sandbox"]});
    const page=await browser.newPage();
    await page.goto("http://127.0.0.1:"+server.address().port);
    const length=await page.evaluate(async()=>{
        const drawing=await (await fetch("/fixture.dwg")).arrayBuffer();
        const wasm=await (await fetch("/libredwg-web.wasm")).arrayBuffer();
        if(!WebAssembly.validate(wasm))throw Error("Invalid browser-loaded WASM");
        return await new Promise((resolve,reject)=>{
            const worker=new Worker("/worker.js",{type:"module"});
            const timer=setTimeout(()=>{worker.terminate();reject(Error("DWG smoke test timed out"));},90000);
            worker.onerror=e=>{clearTimeout(timer);worker.terminate();reject(Error(e.message));};
            worker.onmessage=e=>{clearTimeout(timer);worker.terminate();if(e.data.error)reject(Error(e.data.error));else if(typeof e.data.text!=="string"||!e.data.text.includes("ENTITIES")||!e.data.text.includes("EOF"))reject(Error("No valid DXF returned"));else resolve(e.data.text.length);};
            worker.postMessage({drawing,wasm},[drawing,wasm]);
        });
    });
    console.log("Browser DWG-to-DXF smoke test passed:",length,"characters");
}finally{await browser?.close();server.close();}
