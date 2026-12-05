# GIS CAD DWG preview
Offline conversion uses @mlightcad/libredwg-web 0.9.8 (LibreDWG, GPL-3.0-or-later).
Source and build instructions: https://github.com/mlightcad/libredwg-web
This preview converts DWG to DXF in local WebAssembly. The viewer supports a subset of 2D entities and warns about omissions. Do not use incomplete drawings for final inspection. User DWG files are not sent to a server.
Build the engine using scripts/prepare-gis-dwg.sh before npm run build. The build includes the engine dependency lock and license where supplied.