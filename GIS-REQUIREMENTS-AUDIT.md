# GIS CAD requirements audit — V1.9.5
Scope: original Chili3D preserved; mobile read/measure workflow, no new 2D drawing editor.
| Requirement | Source-level status / limitation |
|---|---|
| DWG/DXF offline | Advanced MLightCAD + LibreDWG; fallback retained. Drawing-specific fidelity still requires review. |
| STEP/STP/IGES/IGS/STL | Original importer; 3D CAD commands retained. |
| Mobile zoom/pan/fit and measurement | Existing controls and camera fixes retained. Exact measurement of every entity not established. |
| Layer / assembly isolate / explode | 2D layer manager and 3D assembly tools present. Cannot split single solid automatically. |
| Recent files | IndexedDB originals, 20 files / 100 MB. |
| Day/night, Vietnamese, glossary | Existing 818-key Chili3D translation, 84 terms, additional 2D Find/Review translations. Not proof of every screen fully translated. |
| Korean/Vietnamese fonts | Offline Noto CJK substitute; original commercial SHX/TTF not bundled. User font import not implemented. |
| Android default open | V1.9.3 MIME compatibility; physical OPPO not verified. |
| Vector PDF A4–A0 | Existing exporter; fit to paper, not fixed scale. Known malformed Leader can fail. |
| 2D manufacturing | Separate button; vector drawing pages + manually entered requirements sheet. DXF reference copy/conversion. No change to original. Not a released manufacturing drawing. |
| 3D→2D | Existing four-view segmented projection and optional XY section draft. |
| Manufacturing completeness | Still open: exact arcs/curves in generated 3D DXF, verified hidden-line styles, centerlines, hatched section, exploded drawing, automatic detailed dimensions, hole/thread detection, geometric tolerance callouts, fixed print scale. |
| Android saving | Existing validated Downloads and Save As. New formats use same native bridge. |
| Windows/Cloudflare | Browser code retained; separate EXE and production deployment not verified here. |
| Open source compliance | Original license retained. Complete dependency/source audit remains open. |
Build gates: original tests, offline DWG and PDF smoke, manufacturing PDF page count and DXF bytes, Android instrumentation. Physical device and drawing fidelity are separate acceptance gates.

V1.9.5: PDF requirements sheet uses a separate static TrueType font rather than CFF OTF; added Poppler Unicode extraction and rendering gate. CAD vector font remains unchanged. PU-A25 original DWG unavailable for comparison.
