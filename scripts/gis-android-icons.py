import sys
from pathlib import Path
from PIL import Image
src = Image.open(sys.argv[1]).convert("RGBA")
res = Path(sys.argv[2])
for directory in res.glob("mipmap-*"):
    for target in directory.glob("ic_launcher*.png"):
        with Image.open(target) as old:
            size = old.size
        img = src.resize(size, Image.Resampling.LANCZOS)
        if "foreground" in target.stem:
            img = src.resize((round(size[0]*0.65),round(size[1]*0.65)),Image.Resampling.LANCZOS)
            bg = Image.new("RGBA",size,"white")
            bg.alpha_composite(img,((size[0]-img.width)//2,(size[1]-img.height)//2))
            img=bg
        img.save(target)
for directory in res.glob("mipmap-anydpi*"):
    for xml in directory.glob("ic_launcher*.xml"):
        xml.unlink()
