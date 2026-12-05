// Part of the Chili3d Project, under the AGPL-3.0 License.
// See LICENSE file in the project root for full license information.

import en from "./en";
import ptBr from "./pt-br";
import ru from "./ru";
import zhCn from "./zh-cn";

import vi from "./vi";
const gisEn:Record<string,string>={"gis.glossary":"CAD glossary","gis.viewer2d":"2D Viewer · DWG / DXF","gis.history":"Recently opened files","gis.itemsProperties":"☰ Items / Properties","gis.fit3d":"Fit 3D","gis.distance":"↔ Distance","gis.angle":"∠ Angle","gis.measure":"Measure","gis.assembly":"▤ Parts / Assembly","gis.theme":"☀ / ☾ Day / Night"};
const gisVi:Record<string,string>={"gis.glossary":"Thuật ngữ CAD","gis.viewer2d":"Xem bản vẽ 2D · DWG / DXF","gis.history":"Lịch sử bản vẽ đã mở","gis.itemsProperties":"☰ Chi tiết / Thuộc tính","gis.fit3d":"Vừa khung nhìn 3D","gis.distance":"↔ Khoảng cách","gis.angle":"∠ Góc","gis.measure":"Đo kích thước","gis.assembly":"▤ Linh kiện / Cụm lắp ráp","gis.theme":"☀ / ☾ Sáng / Tối"};
Object.assign(en.translation,gisEn);
Object.assign(vi.translation,gisVi);
export { en, ptBr, ru, zhCn, vi };
