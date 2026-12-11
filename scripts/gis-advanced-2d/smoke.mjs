import {chromium} from "playwright-core";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {existsSync} from "node:fs";
const [root,fixture,validFixture]=process.argv.slice(2);
const base=resolve(root);
const server=createServer(async(req,res)=>{
 try{
  const path=resolve(base,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname==="/" ? "/index.html":new URL(req.url,"http://localhost").pathname));
  const dwgPrefix=resolve(base,"../dwg-engine")+sep;
  const actual=new URL(req.url,"http://localhost").pathname.startsWith("/dwg-engine/")?resolve(base,"..","."+decodeURIComponent(new URL(req.url,"http://localhost").pathname)):path;
  if(!actual.startsWith(base+sep)&&!actual.startsWith(dwgPrefix)){res.writeHead(403);res.end();return;}
  const mime={".html":"text/html",".js":"text/javascript",".wasm":"application/wasm",".json":"application/json",".css":"text/css",".otf":"font/otf"}[extname(path)]||"application/octet-stream";
  const b=await readFile(actual);res.setHeader("Content-Type",mime);res.end(req.method==="HEAD"?undefined:b);
 }catch(e){res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));let browser;
try{
 const exe=["/usr/bin/google-chrome","/usr/bin/google-chrome-stable","/usr/bin/chromium","/usr/bin/chromium-browser"].find(existsSync);
 if(!exe)throw Error("Chromium not installed");
 browser=await chromium.launch({executablePath:exe,headless:true,args:["--no-sandbox","--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
 const page=await browser.newPage({viewport:{width:720,height:950}});
 page.on("pageerror",e=>console.log("Page error:",e.message));
 page.on("console",msg=>{if(msg.type()==="error")console.log("Viewer:",msg.text());});
 const origin="http://127.0.0.1:"+server.address().port;
 await page.route("**/*",route=>route.request().url().startsWith(origin+"/")?route.continue():route.abort());
 await page.goto(origin);
 await page.waitForFunction(()=>document.body.dataset.state==="ready");
 await page.locator("#file").setInputFiles(fixture);
 await page.waitForFunction(()=>["opened","error"].includes(document.body.dataset.state),{},{timeout:120000});
 const state=await page.locator("body").getAttribute("data-state");
 if(state!=="opened")throw Error(await page.locator("#status").innerText());
 if(!(await page.locator("#viewer canvas").count()))throw Error("Missing CAD canvas");
 await page.locator("#fit").click();
 await page.locator("#pdf").click();
 await page.locator("#pdf-generate").click();
 await page.waitForFunction(()=>["generated","error"].includes(document.querySelector("#pdf-options")?.dataset.state),{},{timeout:120000});
 const leaderState=await page.locator("#pdf-options").getAttribute("data-state");
 if(leaderState==="error"&&!(await page.locator("#pdf-save").isDisabled()))throw Error("Failed PDF must not be downloadable");
 console.log("Known problematic Leader fixture PDF state:",leaderState);
 await page.locator("#pdf-close").click();
 await page.locator("#file").setInputFiles(validFixture);
 await page.waitForFunction(()=>["opened","error"].includes(document.body.dataset.state),{},{timeout:120000});
 if(await page.locator("body").getAttribute("data-state")!=="opened")throw Error("Valid DWG could not open");
 await page.locator("#pdf").click();await page.locator("#pdf-generate").click();
 await page.waitForFunction(()=>["generated","error"].includes(document.querySelector("#pdf-options")?.dataset.state),{},{timeout:120000});
 if(await page.locator("#pdf-options").getAttribute("data-state")!=="generated")throw Error("Vector PDF export failed for valid DWG");
 const pending=page.waitForEvent("download");await page.locator("#pdf-save").click();const download=await pending;const pdf=await readFile(await download.path());if(pdf.subarray(0,5).toString()!=="%PDF-")throw Error("Invalid downloaded PDF");
 console.log("Vector PDF offline export passed",pdf.length);
 await page.locator("#pdf-close").click();
 await page.locator("#manufacturing").click();
 await page.locator("#mfg-material").fill("SUS304");
 await page.locator("#mfg-rev").fill("0.1");
 await page.locator("#mfg-generate").click();
 await page.waitForFunction(()=>["generated","error"].includes(document.querySelector("#manufacturing-dialog")?.dataset.state),{},{timeout:120000});
 if(await page.locator("#manufacturing-dialog").getAttribute("data-state")!=="generated")throw Error("Manufacturing PDF failed");
 const packet=page.waitForEvent("download");await page.locator("#mfg-save").click();const packetDownload=await packet;const packetBytes=await readFile(await packetDownload.path());
 const {PDFDocument}=await import("pdf-lib");const packetDoc=await PDFDocument.load(packetBytes);const originalDoc=await PDFDocument.load(pdf);if(packetDoc.getPageCount()<=originalDoc.getPageCount())throw Error("Missing manufacturing sheet");
 console.log("Manufacturing PDF pages:",packetDoc.getPageCount());
 await page.locator("#mfg-dxf").click();
 await page.waitForFunction(()=>["generated","error"].includes(document.querySelector("#manufacturing-dialog")?.dataset.state),{},{timeout:120000});
 if(await page.locator("#manufacturing-dialog").getAttribute("data-state")!=="generated")throw Error("Reference DXF failed");
 const refDownload=page.waitForEvent("download");await page.locator("#mfg-save").click();const ref=await refDownload;const refBytes=await readFile(await ref.path());if(!refBytes.length||!refBytes.subarray(-64).toString().trim().endsWith("EOF"))throw Error("Invalid reference DXF");
 console.log("Reference DXF offline export passed",refBytes.length);
 await page.locator("#mfg-close").click();
 console.log("Advanced 2D offline DWG open and Fit passed");
}finally{await browser?.close();server.close();}
