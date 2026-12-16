#!/usr/bin/env python3
"""Build seamless 8x8 screen assets from the authoritative Light World ZIP.
Serial build rerun: 2026-12-16.
"""
import json, zipfile
from pathlib import Path
from PIL import Image
Image.MAX_IMAGE_PIXELS = None  # trusted, fixed-size project source map (16K x 16K)
ROOT=Path(__file__).resolve().parents[2]
ZIP=ROOT/"alttp-light-world-4x-16384.zip"
OUT=ROOT/"collision-prototype"/"screens"
MASTER=ROOT/"collision-prototype"/"collision-source.json"
SIZE=16384
SCREEN=2048
TILE=32
GRID=8
with zipfile.ZipFile(ZIP) as z:
    png=next(n for n in z.namelist() if n.lower().endswith(".png") and not n.endswith("/"))
    image=Image.open(z.open(png)).convert("RGBA")
if image.size!=(SIZE,SIZE): raise SystemExit(f"Expected {SIZE}x{SIZE}, got {image.size}")
source=json.loads(MASTER.read_text()) if MASTER.exists() else {"tileSize":TILE,"solid":[]}
solid=set(source.get("solid",[]))
screens={}
for sy in range(GRID):
  for sx in range(GRID):
    name=f"{chr(65+sx)}{sy+1}"
    x0,y0=sx*SCREEN,sy*SCREEN
    folder=OUT/name
    folder.mkdir(parents=True,exist_ok=True)
    image.crop((x0,y0,x0+SCREEN,y0+SCREEN)).save(folder/"ground.png",optimize=True)
    local=[]
    for gy in range(64):
      for gx in range(64):
        global_id=(sy*64+gy)*512+(sx*64+gx)
        if global_id in solid: local.append(gy*64+gx)
    (folder/"collision.json").write_text(json.dumps({"screen":name,"tileSize":TILE,"gridSize":64,"solid":local},separators=(",",":")))
    screens[name]={"x":sx,"y":sy,"neighbors":{"N":f"{chr(65+sx)}{sy}" if sy>0 else None,"S":f"{chr(65+sx)}{sy+2}" if sy<7 else None,"W":f"{chr(64+sx)}{sy+1}" if sx>0 else None,"E":f"{chr(66+sx)}{sy+1}" if sx<7 else None}}
# Seamless crops share exact world coordinates; no overlap, gutters, or independent object redraw.
# Thus edge-crossing artwork remains visually continuous when adjacent screens are drawn together.
(image.copy().resize((512,512),Image.Resampling.LANCZOS)).save(OUT/"overview.png",optimize=True)
(OUT/"index.json").write_text(json.dumps({"version":1,"mapSize":SIZE,"screenSize":SCREEN,"tileSize":TILE,"columns":GRID,"rows":GRID,"overview":"overview.png","screens":screens},separators=(",",":")))
print(f"Built {GRID*GRID} screens from {png}; {len(solid)} master collision cells.")
