#!/usr/bin/env python3
"""Pixel-art sprites for Bennett Crave. Edit the maps below, then run:  python3 scripts/build-sprites.py
Writes src/lib/sprites.json (palette + rows). Rows shorter than the sprite width are centred."""
import json, pathlib
PAL = {  # limited 16-bit palette that matches the brand
 "k":"#24211E","w":"#FFFDF7","S":"#D9D2C3","c":"#F7F2E8","o":"#D94F30","O":"#F08A63","r":"#A83A22",
 "y":"#F2BF55","Y":"#FFE39A","g":"#52613B","G":"#8FA760","b":"#8A5A33","B":"#4E301B","t":"#D9A15B","T":"#EFCB8E",
 "p":"#EBB892","s":"#A9A396","h":"#C9C2B2",
}
def build(rows, W):
    out=[]
    for r in rows:
        r = r.replace(" ", ".")
        if len(r)<W:
            l=(W-len(r))//2; r="."*l+r+"."*(W-len(r)-l)
        assert len(r)==W, (len(r), W, r)
        assert all(ch=="." or ch in PAL for ch in r), r
        out.append(r)
    return out
S={}
S["coffee"]=(16,[
"................",
"..kkkkkkkkkkk...",
"..kBbBBBbBBBk...",
"..kwwwwwwwwSk...",
"..kwwwwwwwwSkkk.",
"..kwwwwwwwwSk.k.",
"..kwwwwwwwwSk.k.",
"..kwwwwwwwwSkk..",
"...kwwwwwwwSk...",
"....kkkkkkkk....",
".kSSSSSSSSSSSSk.",
"..kkkkkkkkkkkk..",
])
S["burger"]=(16,[
"....kkkkkkkk....",
"..kkttttttttkk..",
".kttTttTttTtttk.",
".kttttttttttttk.",
".ktTtttTtttTttk.",
".kkkkkkkkkkkkkk.",
".kGgGGgGGgGGgGk.",
".koOooOooOooOok.",
".kyyyyyyyyyyyyk.",
".kBBBBBBBBBBBBk.",
".kBbBBbBBBbBBBk.",
".kttttttttttttk.",
"..kkkkkkkkkkkk..",
])
S["pizza"]=(16,[
"kkkkkkkkkkkkkkkk",
"kttTtttTtttTtttk",
"kkkkkkkkkkkkkkkk",
".kyyyyyyyyyyyyk.",
".kyyorryyyyoryk.",
"..kyyyyyyyyyyk..",
"..kyoryyyyyyyk..",
"...kyyyyyyyyk...",
"...kyyyoryyyk...",
"....kyyyyyyk....",
"....kyoryyyk....",
".....kyyyyk.....",
".....kyyoyk.....",
"......kyyk......",
".......kk.......",
])
S["momos"]=(16,[
"....kkkkkkkk....",
"..kkwwwwwwwwkk..",
".kwwwwwwwwwwwwk.",
"kwSwSwSwSwSwSwwk"[:16],
"kwwwwwwwwwwwwwwk",
".kwwwwwwwwwwwwk.",
"..kkkkkkkkkkkk..",
])
S["noodles"]=(16,[
"..........b.b...",
".........b.b....",
"...yyYyyYyb.b...",
"..yYyyYyyYyyy...",
".yyYyyYyyYyyYy..",
"kkkkkkkkkkkkkkkk",
"k"+"o"*14+"k",
"kooOooOooOooOook",
"k"+"o"*14+"k",
".k"+"r"+"o"*10+"r"+"k.",
"..kkrrrrrrrrkk..",
"....kkkkkkkk....",
])
S["chai"]=(16,[
"kkkkkkkkkkkk",
"kTTtTTTTtTTk",
"krrrrrrrrrrk",
"krrOrrrrOrrk",
"krrrrrrrrrrk",
" krrrrrrrrk ",
" kkrrrrrrkk ",
"  kkkkkkkk  ",
])
S["samosa"]=(16,[
".......kk.......",
"......ktTk......",
".....kttTtk.....",
"....kttTttbk....",
"...kttTtttbtk...",
"..kttttTtbtttk..",
".kttTtttttbtttk.",
"kkkkkkkkkkkkkkkk",
])
S["chef"]=(20,[
"kkkkkk",
"kwwwwwwk",
"kwwwwwwwwk",
"kwwwwwwwwk",
"kkkkkkkkkk",
"kppppppk",
"kpkppkpk",
"kpbbbbpk",
"kkkkkkkk",
"kwwwwwwwwwwk",
"kwwwoooowwwk",
"kwwoooooowwk",
"kwwoooooowwk",
"kkkkkkkkkkkk",
])
S["pan"]=(12,[
"............",
"kkkkkkkkk...",
"ksssssssskbb",
"kkkkkkkkk...",
])
S["egg"]=(16,[
"....kkkkkk......",
"..kkwwwwwwkk....",
".kwwwwwwwwwwk...",
".kwwwyyYywwwwk..",
".kwwyyyyyywwwk..",
".kwwwyyyywwwwk..",
"..kkwwwwwwkkk...",
"....kkkkkk......",
])

def face(mouth, eyes="dots"):
    top=["..kkkkkk..",".kyyyyyyk.","kyyyyyyyyk"]
    e = {"dots":["kyykyykyyk"], "arc":["kyykyykyyk"], "star":["kyokyokyyk"]}[eyes]
    rows=top+e+["kyyyyyyyyk"]+mouth+[".kyyyyyyk.","..kkkkkk.."]
    return rows
S["face1"]=(10,face(["kyykkkkyyk","kyk....kyk"[:10]]))
S["face2"]=(10,face(["kyykkkkyyk","kyyyyyyyyk"]))
S["face3"]=(10,face(["kykyyyykyk","kyykkkkyyk"]))
S["face4"]=(10,face(["kykyyyykyk","kyykwwkyyk"]))
S["face5"]=(10,face(["kyykkkkyyk","kykwwwwkyk"],"star"))
data={name:{"w":W,"rows":build(rows,W)} for name,(W,rows) in S.items()}
pathlib.Path("src/lib/sprites.json").write_text(json.dumps({"palette":PAL,"sprites":data},indent=1))
print({k:(v["w"],len(v["rows"])) for k,v in data.items()})
