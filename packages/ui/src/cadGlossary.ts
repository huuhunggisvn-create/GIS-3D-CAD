// GIS CAD offline bilingual technical reference.
import { I18n } from "@chili3d/core";
export const CAD_TERMS:readonly (readonly [string,string,string,string])[]=[
  [
    "2D",
    "Drawing",
    "Bản vẽ",
    "Biểu diễn hình học và thông tin kỹ thuật của chi tiết."
  ],
  [
    "2D",
    "Layer",
    "Lớp bản vẽ",
    "Nhóm đối tượng để quản lý hiển thị, màu và kiểu nét."
  ],
  [
    "2D",
    "Block",
    "Khối đối tượng",
    "Tập hợp đối tượng được định nghĩa để chèn và dùng lại."
  ],
  [
    "2D",
    "Insert",
    "Chèn khối",
    "Đặt một bản tham chiếu khối vào bản vẽ."
  ],
  [
    "2D",
    "Model Space",
    "Không gian mô hình",
    "Không gian tạo hình theo kích thước thực."
  ],
  [
    "2D",
    "Paper Space",
    "Không gian giấy",
    "Không gian bố trí khung nhìn và trình bày bản in."
  ],
  [
    "2D",
    "Layout",
    "Bố cục bản vẽ",
    "Trang trình bày bản vẽ để in hoặc xuất."
  ],
  [
    "2D",
    "Viewport",
    "Khung nhìn",
    "Vùng hiển thị một góc nhìn của mô hình."
  ],
  [
    "2D",
    "Line",
    "Đoạn thẳng",
    "Đối tượng nối hai điểm."
  ],
  [
    "2D",
    "Polyline",
    "Đường đa tuyến",
    "Chuỗi đoạn thẳng hoặc cung nối liên tục."
  ],
  [
    "2D",
    "Spline",
    "Đường spline",
    "Đường cong trơn xác định bởi điểm điều khiển hoặc điểm nội suy."
  ],
  [
    "2D",
    "Arc",
    "Cung tròn",
    "Phần của một đường tròn."
  ],
  [
    "2D",
    "Ellipse",
    "Elip",
    "Đường cong kín có hai bán trục."
  ],
  [
    "2D",
    "Hatch",
    "Gạch mặt cắt",
    "Mẫu nét hoặc vùng tô; trong hình cắt dùng biểu thị phần vật liệu bị cắt."
  ],
  [
    "2D",
    "Linetype",
    "Kiểu nét",
    "Quy luật hiển thị nét liền, nét đứt hoặc các mẫu nét khác."
  ],
  [
    "2D",
    "Lineweight",
    "Bề dày nét",
    "Độ dày biểu diễn của đường nét."
  ],
  [
    "2D",
    "Leader",
    "Đường dẫn chú thích",
    "Đường nối nội dung chú thích với vị trí được chỉ dẫn."
  ],
  [
    "2D",
    "MTEXT",
    "Văn bản nhiều dòng",
    "Đối tượng chữ CAD hỗ trợ nhiều dòng và định dạng."
  ],
  [
    "2D",
    "Object Snap (OSNAP)",
    "Bắt điểm đối tượng",
    "Chọn chính xác điểm hình học như đầu mút, tâm, trung điểm."
  ],
  [
    "2D",
    "Endpoint",
    "Đầu mút",
    "Điểm ở đầu hoặc cuối của một đoạn hoặc cung."
  ],
  [
    "2D",
    "Midpoint",
    "Trung điểm",
    "Điểm ở giữa đoạn hoặc cung theo tham số tương ứng."
  ],
  [
    "2D",
    "Intersection",
    "Giao điểm",
    "Điểm tại vị trí hai đối tượng giao nhau."
  ],
  [
    "2D",
    "Quadrant",
    "Điểm phần tư",
    "Một trong bốn điểm cực theo trục của đường tròn hoặc elip trong hệ tọa độ phù hợp."
  ],
  [
    "2D",
    "Pan",
    "Dịch chuyển khung nhìn",
    "Di chuyển góc nhìn không làm đổi hình học."
  ],
  [
    "2D",
    "Zoom Extents",
    "Vừa toàn bộ bản vẽ",
    "Thu phóng để hiển thị phạm vi bản vẽ."
  ],
  [
    "3D",
    "Assembly",
    "Cụm lắp ráp",
    "Tập hợp các linh kiện có quan hệ vị trí lắp ráp."
  ],
  [
    "3D",
    "Part",
    "Chi tiết / Linh kiện",
    "Một thành phần riêng trong cụm lắp ráp."
  ],
  [
    "3D",
    "Component",
    "Thành phần lắp ráp",
    "Một chi tiết hoặc cụm con trong cấu trúc lắp ráp."
  ],
  [
    "3D",
    "Exploded View",
    "Hình chiếu tháo rời",
    "Tách vị trí hiển thị các linh kiện để thấy cấu tạo; không sửa hình học gốc."
  ],
  [
    "3D",
    "Explode (geometry)",
    "Phân rã hình học",
    "Chuyển đối tượng tổ hợp thành các đối tượng thành phần; khác với hình chiếu tháo rời."
  ],
  [
    "3D",
    "Isolate",
    "Cô lập chi tiết",
    "Chỉ hiển thị những chi tiết được chọn."
  ],
  [
    "3D",
    "Section View",
    "Hình cắt",
    "Biểu diễn phần bên trong sau khi giả định cắt mô hình bằng mặt phẳng."
  ],
  [
    "3D",
    "Cross Section",
    "Mặt cắt",
    "Hình biểu diễn phần giao của vật thể và mặt phẳng cắt."
  ],
  [
    "3D",
    "Solid Body",
    "Khối đặc",
    "Hình học biểu diễn một thể tích kín."
  ],
  [
    "3D",
    "Shell",
    "Vỏ / Tạo vỏ",
    "Tập hợp mặt; trong lệnh tạo vỏ, làm rỗng khối và tạo thành có chiều dày."
  ],
  [
    "3D",
    "Surface",
    "Bề mặt",
    "Hình học hai chiều trong không gian ba chiều."
  ],
  [
    "3D",
    "Wireframe",
    "Khung dây",
    "Chế độ hiển thị chủ yếu bằng đường và cạnh."
  ],
  [
    "3D",
    "Mesh",
    "Lưới đa giác",
    "Mô hình bề mặt gồm các phần tử đa giác, thường là tam giác."
  ],
  [
    "3D",
    "Face",
    "Mặt",
    "Phần bề mặt được giới hạn bởi đường biên."
  ],
  [
    "3D",
    "Edge",
    "Cạnh",
    "Đường biên của mặt hoặc cạnh giao giữa các mặt."
  ],
  [
    "3D",
    "Vertex",
    "Đỉnh",
    "Điểm hình học tại đầu cạnh."
  ],
  [
    "3D",
    "Sketch",
    "Phác thảo",
    "Hình học phẳng làm cơ sở tạo đặc tính 3D."
  ],
  [
    "3D",
    "Extrude",
    "Đùn tạo khối",
    "Kéo tiết diện theo một hướng để tạo hình."
  ],
  [
    "3D",
    "Revolve",
    "Xoay tạo khối",
    "Quay tiết diện quanh trục để tạo hình."
  ],
  [
    "3D",
    "Sweep",
    "Quét theo đường dẫn",
    "Di chuyển tiết diện dọc theo đường dẫn để tạo hình."
  ],
  [
    "3D",
    "Loft",
    "Nối các tiết diện",
    "Tạo hình chuyển tiếp qua nhiều tiết diện."
  ],
  [
    "3D",
    "Fillet",
    "Bo tròn cạnh",
    "Tạo phần chuyển tiếp cong giữa các cạnh hoặc mặt."
  ],
  [
    "3D",
    "Chamfer",
    "Vát mép",
    "Tạo mặt vát tại cạnh."
  ],
  [
    "3D",
    "Draft Angle",
    "Góc thoát khuôn",
    "Góc nghiêng hỗ trợ tháo sản phẩm khỏi khuôn."
  ],
  [
    "3D",
    "Boolean Union",
    "Hợp khối",
    "Kết hợp các vùng vật liệu."
  ],
  [
    "3D",
    "Boolean Cut",
    "Trừ khối",
    "Loại bỏ vùng vật liệu bằng hình học công cụ."
  ],
  [
    "3D",
    "Boolean Intersection",
    "Giao khối",
    "Giữ lại vùng vật liệu chung."
  ],
  [
    "3D",
    "Pattern",
    "Mảng sao chép",
    "Lặp lại đối tượng theo quy luật tuyến tính, tròn hoặc đường dẫn."
  ],
  [
    "3D",
    "Mirror",
    "Đối xứng gương",
    "Tạo hình đối xứng qua đường hoặc mặt phẳng."
  ],
  [
    "3D",
    "Orthographic",
    "Chiếu vuông góc",
    "Phép chiếu song song vuông góc mặt phẳng chiếu, không có hiệu ứng xa nhỏ gần lớn."
  ],
  [
    "3D",
    "Perspective",
    "Phối cảnh",
    "Phép chiếu có hiệu ứng xa nhỏ gần lớn."
  ],
  [
    "Đo kiểm",
    "Dimension",
    "Kích thước",
    "Trị số biểu thị độ lớn hình học theo quy định bản vẽ."
  ],
  [
    "Đo kiểm",
    "Nominal Dimension",
    "Kích thước danh nghĩa",
    "Kích thước làm cơ sở xác định các giới hạn kích thước."
  ],
  [
    "Đo kiểm",
    "Tolerance",
    "Dung sai",
    "Hiệu giữa hai giới hạn kích thước hoặc phạm vi sai lệch cho phép theo chỉ định."
  ],
  [
    "Đo kiểm",
    "Deviation",
    "Sai lệch",
    "Hiệu đại số giữa giá trị đang xét và giá trị danh nghĩa."
  ],
  [
    "Đo kiểm",
    "Upper Limit",
    "Giới hạn trên",
    "Giá trị lớn nhất cho phép của đại lượng."
  ],
  [
    "Đo kiểm",
    "Lower Limit",
    "Giới hạn dưới",
    "Giá trị nhỏ nhất cho phép của đại lượng."
  ],
  [
    "Đo kiểm",
    "Clearance",
    "Khe hở",
    "Hiệu dương giữa kích thước lỗ và trục trong lắp ghép."
  ],
  [
    "Đo kiểm",
    "Interference",
    "Độ dôi",
    "Mức kích thước trục lớn hơn kích thước lỗ trong lắp ghép."
  ],
  [
    "Đo kiểm",
    "Fit",
    "Lắp ghép",
    "Quan hệ kích thước giữa các chi tiết lắp với nhau; khác lệnh Fit View."
  ],
  [
    "Đo kiểm",
    "Diameter",
    "Đường kính",
    "Hai lần bán kính, thường ký hiệu Ø."
  ],
  [
    "Đo kiểm",
    "Radius",
    "Bán kính",
    "Khoảng cách từ tâm đến đường tròn, thường ký hiệu R."
  ],
  [
    "Đo kiểm",
    "Distance",
    "Khoảng cách",
    "Độ dài giữa hai điểm hoặc các đối tượng theo cách đo được chọn."
  ],
  [
    "Đo kiểm",
    "Angle",
    "Góc",
    "Độ mở giữa hai phương."
  ],
  [
    "Đo kiểm",
    "Area",
    "Diện tích",
    "Độ lớn vùng phẳng hoặc bề mặt."
  ],
  [
    "Đo kiểm",
    "Volume",
    "Thể tích",
    "Độ lớn không gian chiếm bởi vật thể."
  ],
  [
    "Đo kiểm",
    "Datum",
    "Chuẩn",
    "Yếu tố hình học lý tưởng dùng làm tham chiếu trong đặc tả và đo kiểm."
  ],
  [
    "Đo kiểm",
    "GD&T",
    "Dung sai hình học",
    "Hệ thống quy định dung sai hình dạng, hướng, vị trí và độ đảo."
  ],
  [
    "Đo kiểm",
    "Flatness",
    "Độ phẳng",
    "Đặc trưng hình dạng của bề mặt so với vùng dung sai hai mặt phẳng song song."
  ],
  [
    "Đo kiểm",
    "Parallelism",
    "Độ song song",
    "Đặc trưng hướng so với chuẩn."
  ],
  [
    "Đo kiểm",
    "Perpendicularity",
    "Độ vuông góc",
    "Đặc trưng hướng vuông góc so với chuẩn."
  ],
  [
    "Đo kiểm",
    "Position",
    "Dung sai vị trí",
    "Quy định vùng dung sai vị trí của yếu tố hình học."
  ],
  [
    "Đo kiểm",
    "Surface Roughness",
    "Độ nhám bề mặt",
    "Đặc trưng cấu trúc vi hình học bề mặt; không suy ra chỉ từ mô hình CAD."
  ],
  [
    "Định dạng",
    "DWG",
    "Tệp bản vẽ DWG",
    "Định dạng lưu dữ liệu bản vẽ CAD."
  ],
  [
    "Định dạng",
    "DXF",
    "Tệp trao đổi bản vẽ DXF",
    "Định dạng trao đổi dữ liệu bản vẽ CAD."
  ],
  [
    "Định dạng",
    "STEP / STP",
    "Tệp trao đổi mô hình STEP",
    "Định dạng trao đổi mô hình theo ISO 10303."
  ],
  [
    "Định dạng",
    "IGES / IGS",
    "Tệp trao đổi hình học IGES",
    "Định dạng trao đổi hình học CAD."
  ],
  [
    "Định dạng",
    "STL",
    "Tệp lưới tam giác STL",
    "Biểu diễn bề mặt bằng tam giác; thường không chứa cây lắp ráp hay đơn vị."
  ],
  [
    "Định dạng",
    "SHX",
    "Phông chữ SHX",
    "Định dạng phông hoặc hình ký hiệu CAD; thay phông có thể đổi hình dáng chữ."
  ]
];
export function normalizeTerm(s:string){return s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/gi,"d").toLowerCase().trim();}
export function filterCadTerms(query:string,category=""){const words=normalizeTerm(query).split(/\s+/).filter(Boolean);return CAD_TERMS.filter(row=>(!category||row[0]===category)&&words.every(w=>normalizeTerm(row.join(" ")).includes(w)));}
let current:HTMLDialogElement|undefined;
export function openCadGlossary(){
 if(current?.open){current.focus();return;}
 const lang=String(I18n.currentLanguage()).toLowerCase(),vi=lang.startsWith("vi");
 const tr=(v:string,e:string)=>vi?v:e;
 const dialog=document.createElement("dialog");current=dialog;
 dialog.setAttribute("aria-label",tr("Thuật ngữ CAD","CAD glossary"));
 Object.assign(dialog.style,{width:"min(94vw,720px)",maxWidth:"94vw",maxHeight:"88dvh",padding:"12px",borderRadius:"10px",border:"1px solid var(--border-color)",background:"var(--background-color,#142233)",color:"var(--foreground-color,#fff)",overflow:"hidden",boxSizing:"border-box"});
 const panel=document.createElement("div");Object.assign(panel.style,{display:"flex",flexDirection:"column",gap:"8px",maxHeight:"82dvh"});
 const header=document.createElement("div");Object.assign(header.style,{display:"flex",alignItems:"center",gap:"8px"});
 const title=document.createElement("strong");title.textContent=tr("Thuật ngữ CAD – Anh / Việt","CAD glossary – English / Vietnamese");title.style.flex="1";
 const close=document.createElement("button");close.type="button";close.textContent=tr("Đóng","Close");close.style.minHeight="44px";close.onclick=()=>dialog.close();header.append(title,close);
 const input=document.createElement("input");input.type="search";input.placeholder=tr("Tìm tiếng Anh hoặc tiếng Việt (có hoặc không dấu)","Search English or Vietnamese");input.setAttribute("aria-label",input.placeholder);Object.assign(input.style,{minHeight:"44px",width:"100%",boxSizing:"border-box"});
 const select=document.createElement("select");select.style.minHeight="44px";const all=document.createElement("option");all.value="";all.textContent=tr("Tất cả nhóm","All categories");select.append(all);
 for(const c of new Set(CAD_TERMS.map(row=>row[0]))){const o=document.createElement("option");o.value=c;o.textContent=c;select.append(o);}
 const count=document.createElement("div");count.setAttribute("aria-live","polite");
 const list=document.createElement("div");Object.assign(list.style,{overflowY:"auto",minHeight:"0",overscrollBehavior:"contain",touchAction:"pan-y"});
 const note=document.createElement("small");note.textContent=tr("Tra cứu ngoại tuyến. Thuật ngữ đo kiểm cần áp dụng theo tiêu chuẩn ghi trên bản vẽ.","Offline reference. Apply the inspection standard specified on the drawing.");
 function render(){const items=filterCadTerms(input.value,select.value);count.textContent=items.length+" / "+CAD_TERMS.length+" "+tr("thuật ngữ","terms");list.replaceChildren();
 for(const [category,en,vn,definition] of items){const item=document.createElement("div");Object.assign(item.style,{padding:"8px 0",borderBottom:"1px solid var(--border-color,#8896a4)",overflowWrap:"anywhere"});
 const heading=document.createElement("strong");heading.textContent=vn;
 const sub=document.createElement("div");sub.textContent=en+" · "+category;sub.style.opacity=".8";
 const detail=document.createElement("div");detail.textContent=definition;detail.style.marginTop="4px";item.append(heading,sub,detail);list.append(item);}
 if(!items.length){list.textContent=tr("Không tìm thấy thuật ngữ.","No matching terms.");}}
 input.oninput=render;select.onchange=render;
 panel.append(header,input,select,count,list,note);dialog.append(panel);
 dialog.addEventListener("close",()=>{dialog.remove();if(current===dialog)current=undefined;},{once:true});
 document.body.append(dialog);render();dialog.showModal();
}
