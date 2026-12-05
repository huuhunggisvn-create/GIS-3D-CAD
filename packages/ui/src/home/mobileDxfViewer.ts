// GIS mobile read-only DXF viewer. AGPL-3.0.
import { openCadGlossary } from "../cadGlossary";
import { Config, I18n, rememberCadFile } from "@chili3d/core";

type Point = { x: number; y: number };
type Line = { kind: "line"; a: Point; b: Point; layer: string };
type Arc = { kind: "arc"; c: Point; r: number; start: number; sweep: number; layer: string };
type Note = { kind: "text"; p: Point; text: string; height: number; rotation: number; layer: string };
type Path = {kind:"path"; points:Point[]; layer:string};
type Entity = (Line | Arc | Note | Path) & { annotation?: boolean };
type Pair = [number, string];
const TAU = Math.PI * 2;
const norm = (a: number) => ((a % TAU) + TAU) % TAU;
const at = (c: Point, r: number, a: number): Point => ({x:c.x+r*Math.cos(a),y:c.y+r*Math.sin(a)});
const distance = (a: Point,b: Point) => Math.hypot(a.x-b.x,a.y-b.y);
const get = (p: Pair[], code: number) => p.find(v=>v[0]===code)?.[1];
const num = (p: Pair[], code: number, fallback=NaN) => {const v=get(p,code);return v===undefined?fallback:Number(v);};
const pt = (p:Pair[], code=10):Point => ({x:num(p,code),y:num(p,code+10)});
const valid = (p:Point) => Number.isFinite(p.x)&&Number.isFinite(p.y);
export function decodeCadBytes(bytes:Uint8Array):string{
    try{return new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{}
    const probe=new TextDecoder("windows-1252").decode(bytes.subarray(0,65536));
    const page=/\$DWGCODEPAGE\s*\r?\n\s*3\s*\r?\n\s*([^\r\n]+)/i.exec(probe)?.[1].trim().toUpperCase()??"";
    const enc:Record<string,string>={ANSI_949:"euc-kr",ANSI_932:"shift_jis",ANSI_936:"gbk",ANSI_950:"big5",ANSI_1258:"windows-1258",ANSI_1251:"windows-1251",ANSI_1252:"windows-1252",DOS949:"euc-kr"};
    return new TextDecoder(enc[page]??"utf-8").decode(bytes);
}
export function cleanCadText(raw:string):string{
    return raw.replace(/\\U\+([0-9A-Fa-f]{4})/g,(_,hex:string)=>String.fromCharCode(parseInt(hex,16)))
        .replace(/%%[dD]/g,"°").replace(/%%[pP]/g,"±").replace(/%%[cC]/g,"Ø")
        .replace(/\\P/g,"\n").replace(/\\~/g," ")
        .replace(/\\S([^;]*);/g,(_,s:string)=>s.replace(/[#^]/g,"/"))
        .replace(/\\[fFhHwWtTqQaAcCpP][^;]*;/g,"").replace(/\\[LlOoKk]/g,"")
        .replace(/(?<!\\)[{}]/g,"").replace(/\\([{}\\])/g,"$1").normalize("NFC");
}
function repeatedPoints(p:Pair[], code:number):Point[]{
    const out:Point[]=[];
    for(const [k,v] of p){if(k===code)out.push({x:Number(v),y:NaN});else if(k===code+10&&out.length)out[out.length-1].y=Number(v);}
    return out;
}
// Sample rational B-splines for viewing only, not for exact measurement.
function splinePoints(p:Pair[]):Point[]{
    const cps=repeatedPoints(p,10),knots=p.filter(([k])=>k===40).map(([,v])=>Number(v));
    const weights=p.filter(([k])=>k===41).map(([,v])=>Number(v));
    const degree=num(p,71),n=cps.length-1;
    if(!Number.isInteger(degree)||degree<1||degree>12||n<degree||n>4096||knots.length!==n+degree+2||cps.some(q=>!valid(q))||knots.some((v,i)=>!Number.isFinite(v)||(i>0&&v<knots[i-1]))||(weights.length!==0&&weights.length!==cps.length)||weights.some(v=>!Number.isFinite(v)||v<=0))return [];
    const out:Point[]=[];
    for(let span=degree;span<=n;span++){
        if(knots[span+1]<=knots[span])continue;
        for(let j=0;j<=16;j++){
            const t=knots[span]+(knots[span+1]-knots[span])*j/16;
            const d=Array.from({length:degree+1},(_,i)=>{const k=span-degree+i,w=weights[k]??1;return [cps[k].x*w,cps[k].y*w,w];});
            for(let r=1;r<=degree;r++)for(let i=degree;i>=r;i--){
                const k=span-degree+i,den=knots[k+degree-r+1]-knots[k],a=den?(t-knots[k])/den:0;
                d[i]=d[i-1].map((v,m)=>v*(1-a)+d[i][m]*a);
            }
            const q=d[degree],point={x:q[0]/q[2],y:q[1]/q[2]};
            if(!valid(point))return [];
            out.push(point);
        }
    }
    return out;
}
function ellipsePoints(p:Pair[]):Point[]{
    const c=pt(p),a=pt(p,11),az=num(p,31,0),ratio=num(p,40);
    const nx=num(p,210,0),ny=num(p,220,0),nz=num(p,230,1),len=Math.hypot(nx,ny,nz);
    const major=Math.hypot(a.x,a.y,az),start=num(p,41,0),end=num(p,42,TAU);
    if(!valid(c)||!valid(a)||!Number.isFinite(major)||major<=0||!(ratio>0&&ratio<=1)||!Number.isFinite(len)||len===0||!Number.isFinite(start)||!Number.isFinite(end))return [];
    const b={x:(ny*az-nz*a.y)*ratio/len,y:(nz*a.x-nx*az)*ratio/len};
    const sweep=Math.abs(end-start)>=TAU-1e-9?TAU:norm(end-start);
    if(!sweep)return [];
    const steps=Math.max(16,Math.ceil(128*sweep/TAU));
    return Array.from({length:steps+1},(_,i)=>{const t=start+sweep*i/steps;return {x:c.x+a.x*Math.cos(t)+b.x*Math.sin(t),y:c.y+a.y*Math.cos(t)+b.y*Math.sin(t)};});
}

const arcContains = (e:Arc,a:number) => Math.abs(e.sweep)>=TAU-1e-9 || (e.sweep>=0?norm(a-e.start):norm(e.start-a))<=Math.abs(e.sweep)+1e-9;

export function parseMobileDxf(source:string) {
    if (source.startsWith("AutoCAD Binary DXF")) throw new Error("Binary DXF");
    const rows=source.replace(/^\uFEFF/,"").split(/\r\n|\n|\r/);
    const pairs:Pair[]=[];
    for(let i=0;i+1<rows.length;i+=2){
        if(!/^\s*\d+\s*$/.test(rows[i])) throw new Error("Invalid DXF");
        pairs.push([Number(rows[i]),rows[i+1].trim()]);
    }
    if(!pairs.some(p=>p[0]===0&&p[1]==="EOF")) throw new Error("Incomplete DXF");
    const entities:Entity[]=[];
    const skipped=new Map<string,number>();
    const skip=(name:string)=>skipped.set(name,(skipped.get(name)??0)+1);
    const u=pairs.findIndex(p=>p[0]===9&&p[1]==="$INSUNITS");
    const units=u>=0&&pairs[u+1]?.[0]===70?Number(pairs[u+1][1]):0;
    let section="", found=false;
    type Raw = {type:string; p:Pair[]};
    const blocks = new Map<string,{base:Point; records:Raw[]}>();
    const model:Raw[]=[];
    let block: {base:Point; records:Raw[]} | undefined;
    const addLine=(a:Point,b:Point,layer:string,bulge=0)=>{
        if(!valid(a)||!valid(b)||!Number.isFinite(bulge)||distance(a,b)===0){skip("invalid segment");return;}
        if(Math.abs(bulge)<1e-10){entities.push({kind:"line",a,b,layer});return;}
        const d=distance(a,b), k=(1-bulge*bulge)/(4*bulge);
        const c={x:(a.x+b.x)/2-(b.y-a.y)*k,y:(a.y+b.y)/2+(b.x-a.x)*k};
        const r=distance(c,a);
        entities.push({kind:"arc",c,r,start:Math.atan2(a.y-c.y,a.x-c.x),sweep:4*Math.atan(bulge),layer});
    };
    for(let i=0;i<pairs.length;){
        const [code,type]=pairs[i++];
        if(code!==0)continue;
        if(type==="SECTION"){section=pairs[i]?.[0]===2?pairs[i][1]:"";if(section==="ENTITIES")found=true;continue;}
        if(type==="ENDSEC"){section="";continue;}
        if(section!=="ENTITIES"&&section!=="BLOCKS")continue;
        const begin=i;while(i<pairs.length&&pairs[i][0]!==0)i++;
        const p=pairs.slice(begin,i);
        if(section==="ENTITIES"){model.push({type,p});continue;}
        if(type==="BLOCK"){
            const name=get(p,2);
            block={base:{x:num(p,10,0),y:num(p,20,0)},records:[]};
            if(name)blocks.set(name.toUpperCase(),block);
        }else if(type==="ENDBLK"){block=undefined;}
        else block?.records.push({type,p});
    }
    let work=0;
    const expand=(record:Raw,depth=0,inheritedLayer="0",annotation=false)=>{
        const {type,p}=record;
        const rawLayer=get(p,8)??"0", layer=rawLayer==="0"?inheritedLayer:rawLayer;
        if(++work>250000||depth>24){skip("block expansion limit");return;}
        if(depth===0&&(num(p,67,0)===1||((get(p,410)??"Model").toLowerCase()!=="model"))){skip("paper space");return;}
        if(!["LINE","POINT","SPLINE","ELLIPSE","LEADER"].includes(type)&&(num(p,210,0)!==0||num(p,220,0)!==0||num(p,230,1)!==1)){skip(type+" (OCS)");return;}
        if(type==="INSERT"||type==="DIMENSION"){
            const definition=blocks.get((get(p,2)??"").toUpperCase());
            if(!definition){skip(type);return;}
            const dim=type==="DIMENSION";
            const origin=dim?{x:0,y:0}:{x:num(p,10,0),y:num(p,20,0)};
            const sx=dim?1:num(p,41,1),sy=dim?1:num(p,42,1),rot=dim?0:num(p,50,0)*Math.PI/180;
            if(!valid(origin)||!valid(definition.base)||![sx,sy,rot].every(Number.isFinite)||sx===0||sy===0){skip(type+" invalid transform");return;}
            const cols=dim?1:num(p,70,1),rows=dim?1:num(p,71,1);
            if(!Number.isInteger(cols)||!Number.isInteger(rows)||cols<1||rows<1||cols*rows>10000){skip(type+" array");return;}
            const cs=Math.cos(rot),sn=Math.sin(rot);
            for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
                const transform=(q:Point):Point=>{
                    const x=(q.x-definition.base.x)*sx+col*num(p,44,0);
                    const y=(q.y-definition.base.y)*sy+row*num(p,45,0);
                    return {x:origin.x+x*cs-y*sn,y:origin.y+x*sn+y*cs};
                };
                const start=entities.length;
                for(const child of definition.records)expand(child,depth+1,layer,annotation||dim);
                const expanded=entities.splice(start);
                for(const e of expanded){
                    if(e.kind==="line"){e.a=transform(e.a);e.b=transform(e.b);}
                    else if(e.kind==="arc"){
                        if(Math.abs(Math.abs(sx)-Math.abs(sy))>1e-9*Math.max(Math.abs(sx),Math.abs(sy))){skip("nonuniform scaled arc");continue;}
                        const a=transform(at(e.c,e.r,e.start));e.c=transform(e.c);e.r*=Math.abs(sx);
                        e.start=Math.atan2(a.y-e.c.y,a.x-e.c.x);e.sweep*=Math.sign(sx*sy);
                    }else if(e.kind==="path"){
                        e.points=e.points.map(transform);
                    }else{
                        e.p=transform(e.p);e.height*=Math.abs(sy);e.rotation=rot+Math.atan2(sy*Math.sin(e.rotation),sx*Math.cos(e.rotation));
                        if(sx*sy<0||Math.abs(Math.abs(sx)-Math.abs(sy))>1e-9)skip("transformed text layout");
                    }
                    if(annotation||dim)e.annotation=true;
                    entities.push(e);
                }
            }
            return;
        }
        const first=entities.length;
        if(type==="LINE"){
            const projected=num(p,30,0)!==num(p,31,0);
            const a=pt(p),b=pt(p,11);
            if(projected){if(valid(a)&&valid(b)&&distance(a,b)>0)entities.push({kind:"path",points:[a,b],layer,annotation:true});skip("3D line projected (view only)");}
            else addLine(a,b,layer);
        }else if(type==="POINT"){
            const a=pt(p);if(valid(a))entities.push({kind:"path",points:[a],layer,annotation:true});else skip(type);
        }else if(type==="SPLINE"||type==="ELLIPSE"){
            const curve=type==="SPLINE"?splinePoints(p):ellipsePoints(p);
            if(curve.length>1){entities.push({kind:"path",points:curve,layer,annotation:true});skip(type+" sampled (view only)");}else skip(type);
        }else if(type==="LEADER"){
            const vertices=repeatedPoints(p,10);
            if(vertices.length>1&&vertices.every(valid))entities.push({kind:"path",points:vertices,layer,annotation:true});else skip(type);
        }else if(type==="HATCH"){
            // Draw supported straight polyline boundary loops, retaining the partial warning.
            let pos=p.findIndex(([k])=>k===91)+1;
            if(pos>0)for(let loop=0;loop<num(p,91,0)&&pos<p.length;loop++){
                if(p[pos]?.[0]!==92)break;
                const flags=Number(p[pos++][1]);
                if(!(flags&2))break;
                const from=pos;while(pos<p.length&&p[pos][0]!==97&&p[pos][0]!==92)pos++;
                const edge=p.slice(from,pos),verts=repeatedPoints(edge,10);
                if(verts.length>2&&verts.every(valid)&&!edge.some(([k,v])=>k===42&&Number(v)!==0))
                    entities.push({kind:"path",points:num(edge,73,0)?[...verts,verts[0]]:verts,layer,annotation:true});
                if(p[pos]?.[0]===97){const refs=Number(p[pos++][1]);for(let i=0;i<refs&&p[pos]?.[0]===330;i++)pos++;}
            }
            skip("HATCH partial");
        }else if(type==="CIRCLE"||type==="ARC"){
            const c=pt(p),r=num(p,40),start=type==="CIRCLE"?0:num(p,50)*Math.PI/180;
            const sweep=type==="CIRCLE"?TAU:norm(num(p,51)*Math.PI/180-start);
            if(valid(c)&&r>0&&Number.isFinite(r)&&Number.isFinite(start)&&sweep>0)entities.push({kind:"arc",c,r,start,sweep,layer});else skip(type);
        }else if(type==="LWPOLYLINE"){
            const vertices:Array<Point&{bulge:number}>=[];
            for(const [k,v] of p){
                if(k===10)vertices.push({x:Number(v),y:NaN,bulge:0});
                else if(k===20&&vertices.length)vertices[vertices.length-1].y=Number(v);
                else if(k===42&&vertices.length)vertices[vertices.length-1].bulge=Number(v);
            }
            if(vertices.length!==num(p,90,vertices.length)||vertices.length<2||vertices.some(v=>!valid(v))){skip(type);return;}
            for(let j=1;j<vertices.length;j++)addLine(vertices[j-1],vertices[j],layer,vertices[j-1].bulge);
            if(num(p,70,0)&1)addLine(vertices[vertices.length-1],vertices[0],layer,vertices[vertices.length-1].bulge);
            if(p.some(([k,v])=>[40,41,43].includes(k)&&Number(v)!==0))skip("polyline width");
        }else if(type==="TEXT"||type==="MTEXT"||type==="ATTRIB"){
            const multi=type==="MTEXT";
            const align=num(p,72,0),vertical=num(p,73,0);
            const p0=!multi&&(align||vertical)&&valid(pt(p,11))?pt(p,11):pt(p),height=num(p,40);
            const raw=p.filter(([k])=>k===1||k===3).map(([,v])=>v).join("");
            const text=cleanCadText(raw);
            if(valid(p0)&&height>0){
                const direction=pt(p,11);
                const rotation=multi&&valid(direction)&&Math.hypot(direction.x,direction.y)>0?Math.atan2(direction.y,direction.x):num(p,50,0)*Math.PI/180;
                entities.push({kind:"text",p:p0,text,height,rotation,layer});
                if(multi||align||vertical||/\\|[{}]/.test(text))skip(type+" layout approximation");
                if(text.includes("\uFFFD"))skip("text encoding unresolved");
            }else skip(type);
        }else if(type==="SOLID"||type==="TRACE"){
            const vertices=[pt(p),pt(p,11),pt(p,13),pt(p,12)].filter(valid);
            for(let i=0;i<vertices.length;i++){const a=vertices[i],b=vertices[(i+1)%vertices.length];if(distance(a,b)>0)addLine(a,b,layer);}
            if(vertices.length<3)skip(type);
        }else if(type!=="SEQEND")skip(type);
        if(annotation)for(let i=first;i<entities.length;i++)entities[i].annotation=true;
    };
    for(const record of model)expand(record);
    if(!found)throw new Error("Missing ENTITIES");
    return {entities,skipped,units};
}
const labels = {
    en:{close:"Back",open:"Open DWG / DXF",fit:"Fit",pan:"View",dist:"Distance",angle:"Angle",radius:"Radius / Ø",clear:"Clear",layers:"Layers",light:"Light / dark",empty:"Open a DWG or ASCII DXF file",snap:"Tap a CAD endpoint, midpoint, center or quadrant",circle:"Tap a circle or arc",partial:"PARTIAL DRAWING — not for final inspection",error:"Cannot read drawing",unit:"drawing units",large:"File exceeds 20 MB",none:"No supported geometry",miss:"No snap point nearby",unsupported:"Unsupported / omitted",ready:"Drag to pan; pinch to zoom"},
    vi:{close:"Quay lại",open:"Mở DWG / DXF",fit:"Vừa khung nhìn",pan:"Xem",dist:"Khoảng cách",angle:"Góc",radius:"Bán kính / Đường kính",clear:"Xóa đo",layers:"Lớp",light:"Sáng / tối",empty:"Mở DWG hoặc DXF dạng văn bản",snap:"Chạm đầu mút, trung điểm, tâm hoặc điểm phần tư",circle:"Chạm đường tròn hoặc cung",partial:"BẢN VẼ CHƯA ĐẦY ĐỦ — không dùng nghiệm thu",error:"Không đọc được bản vẽ",unit:"đơn vị bản vẽ",large:"Tệp vượt 20 MB",none:"Không có hình học được hỗ trợ",miss:"Không có điểm bắt gần đây",unsupported:"Không hỗ trợ / bỏ qua",ready:"Kéo để di chuyển; chụm hoặc tách hai ngón để thu phóng"},
    ko:{close:"뒤로",open:"DWG / DXF 열기",fit:"전체 보기",pan:"보기",dist:"거리",angle:"각도",radius:"반지름 / Ø",clear:"측정 지우기",layers:"레이어",light:"밝게 / 어둡게",empty:"DWG 또는 ASCII DXF 열기",snap:"끝점, 중점, 중심 또는 사분점을 선택",circle:"원 또는 호 선택",partial:"일부 도면 — 최종 검사에 사용 금지",error:"도면 읽기 실패",unit:"도면 단위",large:"20 MB 초과",none:"지원되는 형상 없음",miss:"주변 스냅점 없음",unsupported:"미지원 / 생략",ready:"드래그 이동, 두 손가락 확대/축소"},
};
export function openMobileDxfViewer(initialFile?:File){
    const lang=String(I18n.currentLanguage()).toLowerCase();
    const t=lang.startsWith("vi")?labels.vi:lang.startsWith("ko")?labels.ko:labels.en;
    const host=document.createElement("div");
    Object.assign(host.style,{position:"fixed",inset:"0",zIndex:"2147483000"});
    const shadow=host.attachShadow({mode:"open"});
    const css=document.createElement("style");
    css.textContent=`
      :host{font:14px system-ui,sans-serif} *{box-sizing:border-box}
      .shell{height:100%;display:flex;flex-direction:column;background:#f1f5f9;color:#142436;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
      .bar{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:5px;background:#e1e9f0}
      button,select{font:inherit;min-height:44px;border:1px solid #8799ab;border-radius:7px;background:#fff;color:#142436;padding:6px 10px}
      button[aria-pressed=true]{background:#12568a;color:#fff}
      .name{min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
      .stage{flex:1;min-height:0;position:relative;background:#142233}
      canvas{display:block;width:100%;height:100%;touch-action:none}
      .info{padding:5px 10px;min-height:24px;overflow-wrap:anywhere;max-height:20vh;overflow:auto}
      .warn{background:#fff2c3;color:#733500;max-height:16vh;overflow:auto;padding:5px 10px}
      .layers{position:absolute;right:6px;top:6px;background:#fff;color:#142436;max-height:90%;max-width:75%;overflow:auto;padding:8px;border-radius:8px;box-shadow:0 2px 8px #0006}
      .layers label{display:flex;align-items:center;min-height:44px;gap:8px}
      .layers input{width:22px;height:22px}
      .dark{background:#142233;color:#e8eef4}.dark .bar{background:#263b50}.dark button,.dark select{background:#35495d;color:#fff}.dark button[aria-pressed=true]{background:#0c6aab}
    `;
    const shell=document.createElement("div");shell.className="shell dark";
    const bar=document.createElement("div");bar.className="bar";
    const tools=document.createElement("div");tools.className="bar";
    const name=document.createElement("span");name.className="name";name.textContent="GIS 2D";
    const file=document.createElement("input");file.type="file";file.hidden=true;
    const stage=document.createElement("div");stage.className="stage";
    const canvas=document.createElement("canvas");stage.append(canvas);
    const layerPanel=document.createElement("div");layerPanel.className="layers";layerPanel.hidden=true;stage.append(layerPanel);
    const warn=document.createElement("div");warn.className="warn";warn.hidden=true;
    const info=document.createElement("div");info.className="info";info.textContent=t.empty;
    const unit=document.createElement("select");unit.setAttribute("aria-label","Drawing unit");
    for(const [v,l] of [["native",t.unit],["mm","mm"],["in","inch"]]){const o=document.createElement("option");o.value=v;o.textContent=l;unit.append(o);}
    let data:ReturnType<typeof parseMobileDxf>|undefined;
    let visible=new Set<string>(),scale=1,ox=0,oy=0,w=1,h=1,dark=Config.instance.themeMode==="dark"||(Config.instance.themeMode==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);
    shell.classList.toggle("dark",dark);
    let mode:"pan"|"dist"|"angle"|"radius"="pan", picks:Point[]=[],selected:Arc|undefined;
    let loadId=0;
    const ctx=canvas.getContext("2d");
    if(!ctx)return;
    const button=(parent:HTMLElement,label:string,fn:()=>void)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=fn;parent.append(b);return b;};
    const show=(s:string)=>{info.textContent=s;};
    const active=()=>data?.entities.filter(e=>visible.has(e.layer))??[];
    const screen=(p:Point)=>({x:p.x*scale+ox,y:-p.y*scale+oy});
    const world=(p:Point)=>({x:(p.x-ox)/scale,y:(oy-p.y)/scale});
    const unitFactors: Record<number,number> = {1:25.4,2:304.8,4:1,5:10,6:1000};
    const sourceMm=()=>unitFactors[data?.units??0]??0;
    const format=(n:number)=>{
        const factor=sourceMm();
        const target=unit.value;
        if(target==="mm"&&factor)return (n*factor).toFixed(3)+" mm";
        if(target==="in"&&factor)return (n*factor/25.4).toFixed(4)+" in";
        return n.toFixed(3)+" "+(data?.units===4?"mm":data?.units===1?"in":t.unit);
    };
    const points=(e:Entity):Point[]=>{
        if(e.kind==="line")return [e.a,e.b,{x:(e.a.x+e.b.x)/2,y:(e.a.y+e.b.y)/2}];
        if(e.kind==="arc")return [e.c,at(e.c,e.r,e.start),at(e.c,e.r,e.start+e.sweep),...[0,Math.PI/2,Math.PI,Math.PI*1.5].filter(a=>arcContains(e,a)).map(a=>at(e.c,e.r,a))];
        if(e.kind==="path")return e.points;
        return [];
    };
    const draw=()=>{
        ctx.clearRect(0,0,w,h);ctx.fillStyle=dark?"#142233":"#fff";ctx.fillRect(0,0,w,h);
        ctx.strokeStyle=dark?"#e0e9f2":"#172c40";ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=1;
        for(const e of active()){
            ctx.beginPath();
            if(e.kind==="line"){const a=screen(e.a),b=screen(e.b);ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
            else if(e.kind==="arc"){const c=screen(e.c);ctx.arc(c.x,c.y,e.r*scale,-e.start,-e.start-e.sweep,e.sweep>0);ctx.stroke();}
            else if(e.kind==="path"){const pts=e.points.map(screen);if(pts.length===1){ctx.moveTo(pts[0].x-2,pts[0].y);ctx.lineTo(pts[0].x+2,pts[0].y);ctx.moveTo(pts[0].x,pts[0].y-2);ctx.lineTo(pts[0].x,pts[0].y+2);}else if(pts.length){ctx.moveTo(pts[0].x,pts[0].y);for(const q of pts.slice(1))ctx.lineTo(q.x,q.y);}ctx.stroke();}
            else{const p=screen(e.p);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-e.rotation);ctx.font=Math.max(1,e.height*scale)+'px "Noto Sans CJK KR", "Noto Sans KR", "Noto Sans", "Malgun Gothic", sans-serif';e.text.split("\n").forEach((line,i)=>ctx.fillText(line,0,i*e.height*scale*1.25));ctx.restore();}
        }
        ctx.strokeStyle="#1dcc80";ctx.fillStyle="#1dcc80";ctx.lineWidth=2;
        if(selected){const c=screen(selected.c);ctx.beginPath();ctx.arc(c.x,c.y,selected.r*scale,-selected.start,-selected.start-selected.sweep,selected.sweep>0);ctx.stroke();}
        ctx.beginPath();picks.forEach((p,i)=>{const s=screen(p);if(i===0)ctx.moveTo(s.x,s.y);else ctx.lineTo(s.x,s.y);});ctx.stroke();
        for(const p of picks){const s=screen(p);ctx.beginPath();ctx.arc(s.x,s.y,5,0,TAU);ctx.fill();}
    };
    const resize=()=>{const r=canvas.getBoundingClientRect();const d=Math.min(devicePixelRatio||1,3);const oldW=w,oldH=h;w=Math.max(1,r.width);h=Math.max(1,r.height);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);ox+=(w-oldW)/2;oy+=(h-oldH)/2;draw();};
    const fit=()=>{let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const e of active()){for(const p of e.kind==="text"?[e.p]:points(e)){minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);}}
        if(!Number.isFinite(minX))return;
        scale=Math.max(1e-9,Math.min(Math.max(1,w-36)/Math.max(1e-9,maxX-minX),Math.max(1,h-36)/Math.max(1e-9,maxY-minY),1e9));
        ox=w/2-(minX+maxX)/2*scale;oy=h/2+(minY+maxY)/2*scale;draw();
    };
    const result=()=>{
        if(mode==="radius"&&selected){show("R = "+format(selected.r)+"   Ø = "+format(2*selected.r));return;}
        if(mode==="dist"&&picks.length===2){const [a,b]=picks;show("L = "+format(distance(a,b))+"   ΔX = "+format(Math.abs(b.x-a.x))+"   ΔY = "+format(Math.abs(b.y-a.y)));return;}
        if(mode==="angle"&&picks.length===3){const [a,b,c]=picks;const d=distance(a,b)*distance(b,c);if(d>0){const cos=((a.x-b.x)*(c.x-b.x)+(a.y-b.y)*(c.y-b.y))/d;show("∠ "+(Math.acos(Math.max(-1,Math.min(1,cos)))*180/Math.PI).toFixed(2)+"°");return;}}
        show(mode==="pan"?t.ready:mode==="radius"?t.circle:t.snap+(mode==="angle"?" ("+picks.length+"/3)":" ("+picks.length+"/2)"));
    };
    const measure=(p:Point)=>{
        if(mode==="pan")return;
        const q=world(p);
        if(mode==="radius"){
            let best=22/scale;selected=undefined;
            for(const e of active())if(!e.annotation&&e.kind==="arc"&&arcContains(e,Math.atan2(q.y-e.c.y,q.x-e.c.x))){const d=Math.abs(distance(q,e.c)-e.r);if(d<best){best=d;selected=e;}}
            if(!selected){show(t.miss);draw();return;}
        }else{
            let best=22/scale,hit:Point|undefined;
            for(const e of active())if(!e.annotation)for(const a of points(e)){const d=distance(q,a);if(d<best){best=d;hit=a;}}
            if(!hit){show(t.miss);return;}
            if(picks.length===(mode==="angle"?3:2))picks=[];
            if(picks.some(a=>distance(a,hit!)<1e-12)){show(t.snap);return;}
            picks.push(hit);
        }
        result();draw();
    };
    const zoom=(p:Point,f:number)=>{const q=world(p);scale=Math.max(1e-9,Math.min(1e9,scale*f));ox=p.x-q.x*scale;oy=p.y+q.y*scale;};
    const fingers=new Map<number,Point>();let down:Point|undefined,moved=false;
    const local=(e:PointerEvent|WheelEvent)=>{const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
    canvas.onpointerdown=e=>{const p=local(e);canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,p);if(fingers.size===1){down=p;moved=false;}else moved=true;};
    canvas.onpointermove=e=>{const a=fingers.get(e.pointerId);if(!a)return;const b=local(e);if(fingers.size===1){if(down&&distance(down,b)>5)moved=true;if(moved){ox+=b.x-a.x;oy+=b.y-a.y;}}else if(fingers.size===2){const other=[...fingers].find(([id])=>id!==e.pointerId)?.[1];if(other){const mid={x:(a.x+other.x)/2,y:(a.y+other.y)/2};const next={x:(b.x+other.x)/2,y:(b.y+other.y)/2};const old=distance(a,other);if(old>0){zoom(mid,distance(b,other)/old);ox+=next.x-mid.x;oy+=next.y-mid.y;}}}fingers.set(e.pointerId,b);draw();};
    canvas.onpointerup=e=>{if(fingers.size===1&&!moved)measure(local(e));fingers.delete(e.pointerId);if(!fingers.size)down=undefined;};
    canvas.onpointercancel=e=>{fingers.delete(e.pointerId);moved=true;};
    canvas.addEventListener("wheel",e=>{e.preventDefault();zoom(local(e),Math.exp(-e.deltaY*0.001));draw();},{passive:false});
    const observer=new ResizeObserver(resize);
    button(bar,t.close,()=>{loadId++;observer.disconnect();host.remove();});
    button(bar,t.open,()=>{file.value="";file.click();});
    bar.append(name);
    button(bar,t.fit,fit);
    button(bar,lang.startsWith("vi")?"Thuật ngữ CAD":lang.startsWith("ko")?"CAD 용어":"CAD glossary",openCadGlossary);
    button(bar,t.light,()=>{dark=!dark;Config.instance.themeMode=dark?"dark":"light";shell.classList.toggle("dark",dark);draw();});
    const modes:Array<["pan"|"dist"|"angle"|"radius",string]>=[["pan",t.pan],["dist",t.dist],["angle",t.angle],["radius",t.radius]];
    const modeButtons:HTMLButtonElement[]=[];
    for(const [key,label] of modes){const b=button(tools,label,()=>{mode=key;picks=[];selected=undefined;modeButtons.forEach((el,i)=>el.setAttribute("aria-pressed",String(modes[i][0]===mode)));result();draw();});b.setAttribute("aria-pressed",String(key===mode));modeButtons.push(b);}
    button(tools,t.clear,()=>{picks=[];selected=undefined;result();draw();});
    button(tools,t.layers,()=>{layerPanel.hidden=!layerPanel.hidden;});
    tools.append(unit);unit.onchange=result;
    const load=async(f:File)=>{
        const id=++loadId;
        data=undefined;visible.clear();picks=[];selected=undefined;layerPanel.replaceChildren();warn.hidden=true;name.textContent=f.name;draw();
        try{
            if(!/\.(dxf|dwg)$/i.test(f.name))throw new Error("DWG / DXF only");
            if(f.size>20*1024*1024)throw new Error(t.large);
            show(lang.startsWith("vi")?"Đang đọc bản vẽ…":lang.startsWith("ko")?"도면 읽는 중…":"Reading drawing…");
            const isDwg=/\.dwg$/i.test(f.name);
            const source=isDwg?await readDwgOffline(await f.arrayBuffer()):decodeCadBytes(new Uint8Array(await f.arrayBuffer()));
            const parsed=parseMobileDxf(source);if(id!==loadId)return;
            data=parsed;visible=new Set(parsed.entities.map(e=>e.layer));
            unit.options[1].disabled=unit.options[2].disabled=!sourceMm();unit.value=sourceMm()?"mm":"native";
            for(const l of [...visible].sort()){const label=document.createElement("label"),c=document.createElement("input");c.type="checkbox";c.checked=true;c.onchange=()=>{if(c.checked)visible.add(l);else visible.delete(l);picks=[];selected=undefined;result();draw();};label.append(c,document.createTextNode(l));layerPanel.append(label);}
            if(parsed.skipped.size){warn.hidden=false;warn.textContent=t.partial+" · "+t.unsupported+": "+[...parsed.skipped].map(([k,n])=>k+" "+n).join(", ");}
            fit();if(!parsed.entities.some(e=>e.kind!=="text"))show(t.none);else {result();try{await rememberCadFile(f,"2D",parsed.skipped.size>0?"partial":"loaded");}catch(e){if(id===loadId)show(t.ready+" · "+String(e));}}
        }catch(e){if(id===loadId)show(t.error+": "+String(e));}
    };
    file.onchange=()=>{const f=file.files?.[0];if(f)void load(f);};
    shell.append(bar,file,warn,stage,info,tools);shadow.append(css,shell);document.body.append(host);observer.observe(stage);resize();if(initialFile)void load(initialFile);
}

// The worker loads a locally packaged GPL-compatible LibreDWG WebAssembly build.
async function readDwgOffline(bytes:ArrayBuffer):Promise<string>{
    const url=new URL("dwg-engine/libredwg-web.wasm",document.baseURI);
    const response=await fetch(url,{cache:"no-store"});
    if(!response.ok)throw new Error("DWG engine asset HTTP "+response.status);
    const wasm=await response.arrayBuffer();
    if(!wasm.byteLength||!WebAssembly.validate(wasm))throw new Error("Packaged DWG engine is empty or invalid ("+wasm.byteLength+" bytes)");
    return new Promise((resolve,reject)=>{
        const worker=new Worker(new URL("dwg-engine/worker.js",document.baseURI),{type:"module"});
        const done=()=>{clearTimeout(timer);worker.terminate();};
        const timer=window.setTimeout(()=>{done();reject(new Error("DWG conversion timed out"));},90000);
        worker.onmessage=(e:MessageEvent<{text?:string;error?:string}>)=>{done();if(typeof e.data.text==="string")resolve(e.data.text);else reject(new Error(e.data.error??"DWG conversion failed"));};
        worker.onerror=()=>{done();reject(new Error("Offline DWG engine failed to load"));};
        worker.postMessage({drawing:bytes,wasm},[bytes,wasm]);
    });
}
