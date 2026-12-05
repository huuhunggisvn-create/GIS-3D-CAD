// GIS CAD: temporary assembly review. Never changes serialized nodes or geometry.
import { BoundingBox, I18n, Matrix4, PubSub, VisualNode, FolderNode, type IApplication, type INode, type IVisualObject, type XYZLike, type IView } from "@chili3d/core";

type Axis="radial"|"x"|"y"|"z";
type Entry={node:VisualNode;visual:IVisualObject;local:Matrix4;world:Matrix4;visible:boolean;box:BoundingBox;label:string};
let activeClose:(()=>void)|undefined;
export function displacedLocal(local:Matrix4,world:Matrix4,delta:XYZLike):Matrix4|undefined{
    const inv=local.invert();if(!inv)return;
    const parent=inv.multiply(world);
    const parentInv=parent.invert();if(!parentInv)return;
    return world.multiply(Matrix4.fromTranslation(delta.x,delta.y,delta.z)).multiply(parentInv);
}
export function explodeOffsets(centers:XYZLike[],center:XYZLike,span:number,amount:number,axis:Axis):XYZLike[]{
    if(!centers.length)return [];
    const a=Math.max(0,Math.min(1,amount)),size=Math.max(span,1);
    if(axis!=="radial"){
        const key=axis as "x"|"y"|"z";
        const order=centers.map((p,i)=>({v:p[key],i})).sort((a,b)=>a.v-b.v||a.i-b.i);
        const offsets=centers.map(()=>({x:0,y:0,z:0}));
        order.forEach(({i},rank)=>{offsets[i][key]=(rank-(order.length-1)/2)*size*a*.8/Math.max(1,order.length-1);});
        return offsets;
    }
    return centers.map((p,i)=>{
        const d={x:p.x-center.x,y:p.y-center.y,z:p.z-center.z};
        const len=Math.hypot(d.x,d.y,d.z);
        if(len>size*1e-7)return {x:d.x*a,y:d.y*a,z:d.z*a};
        // Co-located centers: spread deterministically without touching model topology.
        const angle=i*2.399963229728653;
        return {x:Math.cos(angle)*size*a*.3,y:Math.sin(angle)*size*a*.3,z:0};
    });
}
function pathOf(node:INode,root:INode){
    const names=[node.name];for(let n=node.parent;n&&n!==root;n=n.parent)names.unshift(n.name);
    return names.join(" / ");
}
export function openAssemblyViewer(app:IApplication,viewport:HTMLElement){
    activeClose?.();
    const view=app.activeView,doc=view?.document;
    const lang=String(I18n.currentLanguage()).toLowerCase();
    const tr=(v:string,k:string,e:string)=>lang.startsWith("vi")?v:lang.startsWith("ko")?k:e;
    if(!doc||app.executingCommand){alert(tr("Hãy mở mô hình và kết thúc lệnh đang chạy.","모델을 열고 실행 중인 명령을 종료하세요.","Open a model and finish the active command."));return;}
    const ctx=doc.visual.context,root=doc.modelManager.rootNode;
    const entries:Entry[]=[];
    for(const node of doc.modelManager.findNodes()){
        if(!(node instanceof VisualNode)||!(node.parent instanceof FolderNode)||(node as VisualNode&{isReferenceGeometry?:boolean}).isReferenceGeometry)continue;
        const visual=ctx.getVisual(node),box=visual?.boundingBox();
        if(!visual||!box||!BoundingBox.isValid(box)||![box.min.x,box.min.y,box.min.z,box.max.x,box.max.y,box.max.z].every(Number.isFinite))continue;
        entries.push({node,visual,box,local:visual.transform,world:visual.worldTransform(),visible:visual.visible,label:pathOf(node,root)});
    }
    if(!entries.length){alert(tr("Không có linh kiện 3D để xem.","표시할 3D 부품이 없습니다.","No 3D parts available."));return;}
    const min={x:Infinity,y:Infinity,z:Infinity},max={x:-Infinity,y:-Infinity,z:-Infinity};
    for(const e of entries)for(const k of ["x","y","z"] as const){min[k]=Math.min(min[k],e.box.min[k]);max[k]=Math.max(max[k],e.box.max[k]);}
    const center=BoundingBox.center(new BoundingBox(min,max)),span=Math.max(max.x-min.x,max.y-min.y,max.z-min.z);
    const centers=entries.map(e=>BoundingBox.center(e.box));
    const initial=doc.selection.getSelectedNodes();
    const chosen=new Set<INode>(entries.filter(e=>initial.includes(e.node)).map(e=>e.node));
    const host=document.createElement("div");
    Object.assign(host.style,{position:"absolute",top:"8px",left:"8px",width:"min(340px,85%)",maxHeight:"calc(100% - 16px)",zIndex:"25",display:"flex",flexDirection:"column",gap:"6px",padding:"8px",border:"1px solid var(--border-color)",borderRadius:"8px",background:"var(--background-color)",color:"var(--foreground-color)",boxShadow:"0 3px 14px #0005",touchAction:"pan-y"});
    const header=document.createElement("div");header.style.display="flex";header.style.alignItems="center";header.style.gap="6px";
    const title=document.createElement("strong");title.style.flex="1";title.textContent=tr("Linh kiện / Cụm lắp ráp","부품 / 조립체","Parts / Assembly")+" ("+entries.length+")";
    const button=(parent:HTMLElement,label:string,fn:()=>void)=>{const b=document.createElement("button");b.type="button";b.textContent=label;Object.assign(b.style,{minHeight:"44px",padding:"5px 8px",borderRadius:"6px",touchAction:"manipulation"});b.onclick=fn;parent.append(b);return b;};
    const actions=document.createElement("div");Object.assign(actions.style,{display:"flex",gap:"4px",flexWrap:"wrap"});
    const search=document.createElement("input");search.placeholder=tr("Tìm linh kiện","부품 검색","Find part");search.style.minHeight="44px";
    const list=document.createElement("div");Object.assign(list.style,{overflowY:"auto",minHeight:"44px",maxHeight:"35vh",touchAction:"pan-y",overscrollBehavior:"contain"});
    const caption=document.createElement("div");caption.style.fontSize="12px";
    const controls=document.createElement("div");Object.assign(controls.style,{display:"flex",gap:"6px",alignItems:"center",flexWrap:"wrap"});
    const axis=document.createElement("select");axis.style.minHeight="44px";
    for(const [v,label] of [["radial",tr("Tỏa ra","방사형","Radial")],["x","X"],["y","Y"],["z","Z"]]){const o=document.createElement("option");o.value=v;o.textContent=label;axis.append(o);}
    const range=document.createElement("input");range.type="range";range.min="0";range.max="100";range.value="0";range.style.flex="1";range.style.minWidth="80px";range.style.touchAction="none";range.disabled=entries.length<2;
    const percent=document.createElement("span");percent.textContent="0%";
    let closed=false;
    function restoreTransforms(){for(const e of entries)if(ctx.getVisual(e.node)===e.visual)e.visual.transform=e.local;}
    function restoreVisibility(){for(const e of entries)if(ctx.getVisual(e.node)===e.visual)ctx.setVisible(e.node,e.visible);}
    function close(){if(closed)return;closed=true;
        PubSub.default.remove("activeViewChanged",viewChanged);PubSub.default.remove("displayHome",homeChanged);PubSub.default.remove("executeCommand",commandStarted);PubSub.default.remove("documentClosed",docClosed);
        doc!.modelManager.removeNodeObserver(close);doc!.selection.onNodeChanged.remove(selectionChanged);
        window.document.removeEventListener("pointerdown",outside,true);
        try{restoreTransforms();restoreVisibility();doc!.selection.clearSelection();doc!.visual.update();}catch(e){console.warn("Assembly viewer cleanup",e);}
        host.remove();if(activeClose===close)activeClose=undefined;
    }
    function outside(event:PointerEvent){if(event.target instanceof Node&&!viewport.contains(event.target))close();}
    function viewChanged(next:IView|undefined){if(next!==view)close();}
    function homeChanged(show:boolean){if(show)close();}
    function commandStarted(){close();}
    function docClosed(closedDoc:typeof doc){if(closedDoc===doc)close();}
    function refresh(){doc!.visual.update();render();}
    function render(){
        list.replaceChildren();
        const filter=search.value.trim().toLocaleLowerCase();
        entries.forEach((e,i)=>{
            if(filter&&!e.label.toLocaleLowerCase().includes(filter))return;
            const row=document.createElement("div");Object.assign(row.style,{display:"flex",alignItems:"center",gap:"4px",minHeight:"44px",borderBottom:"1px solid var(--border-color)"});
            const check=document.createElement("input");check.type="checkbox";check.checked=chosen.has(e.node);check.style.width="22px";check.style.height="22px";check.setAttribute("aria-label",e.label);
            check.onchange=()=>{if(check.checked)chosen.add(e.node);else chosen.delete(e.node);updateCaption();};
            const name=button(row,e.label||("#"+(i+1)),()=>{chosen.clear();chosen.add(e.node);doc!.selection.setSelectedNodes([e.node],false);render();});
            Object.assign(name.style,{flex:"1",minWidth:"0",whiteSpace:"normal",overflowWrap:"anywhere",textAlign:"left",border:"0"});
            row.prepend(check);
            button(row,e.visual.visible?"◉":"○",()=>{ctx.setVisible(e.node,!e.visual.visible);refresh();}).setAttribute("aria-label",tr("Ẩn / hiện","표시 / 숨기기","Show / hide")+" "+e.label);
            list.append(row);
        });
        updateCaption();
    }
    function updateCaption(){caption.textContent=tr("Đã chọn","선택","Selected")+": "+chosen.size+" · "+tr("Chỉ xem; đóng để khôi phục vị trí và hiển thị gốc.","보기 전용; 닫으면 원래 위치와 표시 상태로 복원.","Review only; close to restore original placement and visibility.");}
    function selectionChanged(nodes:INode[]){if(!nodes.length)return;chosen.clear();for(const e of entries)if(nodes.includes(e.node))chosen.add(e.node);render();}
    function applyVisibility(mode:"isolate"|"hide"|"all"|"reset"){
        if((mode==="hide"||mode==="isolate")&&!chosen.size)return;
        doc!.selection.clearSelection();
        for(const e of entries){
            if(mode==="all")ctx.setVisible(e.node,true);
            else if(mode==="reset")ctx.setVisible(e.node,e.visible);
            else if(mode==="isolate")ctx.setVisible(e.node,chosen.has(e.node));
            else if(chosen.has(e.node))ctx.setVisible(e.node,false);
        }
        refresh();
    }
    function applyExplode(){
        const a=Number(range.value)/100;percent.textContent=range.value+"%";
        restoreTransforms();
        if(a>0&&entries.length>1){
            const offsets=explodeOffsets(centers,center,span,a,axis.value as Axis);
            entries.forEach((e,i)=>{const m=displacedLocal(e.local,e.world,offsets[i]);if(m&&ctx.getVisual(e.node)===e.visual)e.visual.transform=m;});
        }
        doc!.visual.update();
    }
    header.append(title);button(header,tr("Đóng","닫기","Close"),close);
    button(actions,tr("Cô lập chi tiết","선택만","Isolate"),()=>applyVisibility("isolate"));
    button(actions,tr("Ẩn mục đã chọn","선택 숨기기","Hide"),()=>applyVisibility("hide"));
    button(actions,tr("Hiện tất cả","모두 표시","Show all"),()=>applyVisibility("all"));
    button(actions,tr("Khôi phục","복원","Reset"),()=>{range.value="0";applyExplode();applyVisibility("reset");});
    button(actions,tr("Vừa khung nhìn","전체 보기","Fit"),()=>view!.cameraController.fitContent({scope:"all"}));
    search.oninput=render;
    const label=document.createElement("span");label.textContent=tr("Tách cụm lắp ráp","분해 보기","Explode");
    range.oninput=applyExplode;axis.onchange=applyExplode;controls.append(label,axis,range,percent);
    host.append(header,actions,search,list,controls,caption);viewport.append(host);
    activeClose=close;
    PubSub.default.sub("activeViewChanged",viewChanged);PubSub.default.sub("displayHome",homeChanged);PubSub.default.sub("executeCommand",commandStarted);PubSub.default.sub("documentClosed",docClosed);
    doc.modelManager.addNodeObserver(close);doc.selection.onNodeChanged.sub(selectionChanged);
    window.document.addEventListener("pointerdown",outside,true);
    render();
}
