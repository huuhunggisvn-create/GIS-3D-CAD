// Part of the Chili3d Project, under the AGPL-3.0 License.
// See LICENSE file in the project root for full license information.

import en from "./en";
import ptBr from "./pt-br";
import ru from "./ru";
import zhCn from "./zh-cn";

import vi from "./vi";
const gisEn:Record<string,string>={"gis.drawingDraft":"3D → 2D / Drawing draft","gis.glossary":"CAD glossary","gis.viewer2d":"2D Viewer · DWG / DXF","gis.history":"Recently opened files","gis.itemsProperties":"☰ Items / Properties","gis.fit3d":"Fit 3D","gis.distance":"↔ Distance","gis.angle":"∠ Angle","gis.measure":"Measure","gis.assembly":"▤ Parts / Assembly","gis.theme":"☀ / ☾ Day / Night"};
const gisVi:Record<string,string>={"gis.drawingDraft":"3D → 2D / Gia công nháp","gis.glossary":"Thuật ngữ CAD","gis.viewer2d":"Xem bản vẽ 2D · DWG / DXF","gis.history":"Lịch sử bản vẽ đã mở","gis.itemsProperties":"☰ Chi tiết / Thuộc tính","gis.fit3d":"Vừa khung nhìn 3D","gis.distance":"↔ Khoảng cách","gis.angle":"∠ Góc","gis.measure":"Đo kích thước","gis.assembly":"▤ Linh kiện / Cụm lắp ráp","gis.theme":"☀ / ☾ Sáng / Tối"};
Object.assign(en.translation,gisEn);
Object.assign(vi.translation,gisVi);
// Preserve existing locale coverage for GIS additions; translations remain explicit.
Object.assign(zhCn.translation,{"gis.drawingDraft":"三维转二维 / 图纸草稿","gis.glossary":"CAD 术语","gis.viewer2d":"二维查看 · DWG / DXF","gis.history":"最近打开的文件","gis.itemsProperties":"☰ 项目 / 属性","gis.fit3d":"适合视图 3D","gis.distance":"↔ 距离","gis.angle":"∠ 角度","gis.measure":"测量","gis.assembly":"▤ 零件 / 装配","gis.theme":"☀ / ☾ 明暗"});
Object.assign(ptBr.translation,{"gis.drawingDraft":"3D → 2D / Rascunho","gis.glossary":"Glossário CAD","gis.viewer2d":"Visualizador 2D · DWG / DXF","gis.history":"Arquivos recentes","gis.itemsProperties":"☰ Itens / Propriedades","gis.fit3d":"Ajustar 3D","gis.distance":"↔ Distância","gis.angle":"∠ Ângulo","gis.measure":"Medir","gis.assembly":"▤ Peças / Montagem","gis.theme":"☀ / ☾ Claro / Escuro"});
Object.assign(ru.translation,{"gis.drawingDraft":"3D → 2D / Черновик чертежа","gis.glossary":"Словарь CAD","gis.viewer2d":"Просмотр 2D · DWG / DXF","gis.history":"Недавние файлы","gis.itemsProperties":"☰ Элементы / Свойства","gis.fit3d":"Вписать 3D","gis.distance":"↔ Расстояние","gis.angle":"∠ Угол","gis.measure":"Измерение","gis.assembly":"▤ Детали / Сборка","gis.theme":"☀ / ☾ Светлая / Тёмная"});
export { en, ptBr, ru, zhCn, vi };
