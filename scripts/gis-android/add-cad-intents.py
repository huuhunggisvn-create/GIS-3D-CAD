"""Register CAD MIME types and unknown binary compatibility. Keep launcher untouched."""
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
path=Path(sys.argv[1])
ns="http://schemas.android.com/apk/res/android"
ET.register_namespace("android",ns)
a=lambda n:"{"+ns+"}"+n
tree=ET.parse(path)
activity=next(x for x in tree.findall("./application/activity") if x.get(a("name"))==".MainActivity")
types=["image/vnd.dwg","application/dwg","application/x-dwg","image/x-dwg","image/vnd.dxf","application/dxf","application/x-dxf","image/x-dxf","model/step","application/step","application/x-step","model/iges","application/iges","application/x-iges","model/stl","application/sla","application/vnd.ms-pki.stl","application/x-stl"]
def make(action):
    f=ET.SubElement(activity,"intent-filter")
    ET.SubElement(f,"action",{a("name"):"android.intent.action."+action})
    ET.SubElement(f,"category",{a("name"):"android.intent.category.DEFAULT"})
    ET.SubElement(f,"category",{a("name"):"android.intent.category.OPENABLE"})
    return f
for action in ("VIEW","SEND"):
    f=make(action)
    if action=="VIEW": ET.SubElement(f,"data",{a("scheme"):"content"})
    for mime in types: ET.SubElement(f,"data",{a("mimeType"):mime})
# Android providers often use opaque content URI paths and generic binary MIME.
# Register only unknown/binary MIME, never all MIME without a CAD suffix.
# Runtime must check DISPLAY_NAME before reading or importing any data.
unknown_types=["application/octet-stream","binary/octet-stream","application/x-binary","application/x-unknown","application/unknown","application/x-unknown-content-type"]
for action in ("VIEW","SEND"):
    f=make(action)
    if action=="VIEW": ET.SubElement(f,"data",{a("scheme"):"content"})
    for mime in unknown_types: ET.SubElement(f,"data",{a("mimeType"):mime})
# Retain extension-specific fallback for providers that expose the filename in the URI.
for ext in ("dwg","dxf","step","stp","iges","igs","stl"):
    for variant in (ext,ext.upper()):
        f=make("VIEW")
        ET.SubElement(f,"data",{a("scheme"):"content",a("host"):"*",a("mimeType"):"*/*",a("pathPattern"):".*\\\\."+variant})
ET.indent(tree,space="    ")
tree.write(path,encoding="utf-8",xml_declaration=True)
