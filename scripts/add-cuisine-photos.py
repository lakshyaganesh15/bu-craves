#!/usr/bin/env python3
"""Add real photos for one cuisine: makes the three sizes the site uses and adds them to src/lib/cuisine-photos.json.
Usage: python3 scripts/add-cuisine-photos.py <key> <regex> <alt text> photo1.jpg:diet photo2.jpg:diet ...
 diet = veg | egg | meat | any.   Example: python3 scripts/add-cuisine-photos.py momos "momo" "Momos" a.jpg:veg b.jpg:meat
"""
import json, os, sys
from PIL import Image

def crop(im, ar, fx=0.5, fy=0.5):
    w, h = im.size
    nw, nh = (int(h * ar), h) if w / h > ar else (w, int(w / ar))
    x = int(min(max(fx * w - nw / 2, 0), w - nw)); y = int(min(max(fy * h - nh / 2, 0), h - nh))
    return im.crop((x, y, x + nw, y + nh))

key, rx, alt, *items = sys.argv[1:]
path = "src/lib/cuisine-photos.json"
data = json.load(open(path)) if os.path.exists(path) else {"cuisines": []}
entry = next((c for c in data["cuisines"] if c["key"] == key), None)
if not entry:
    entry = {"key": key, "match": rx, "alt": alt, "photos": []}; data["cuisines"].append(entry)
os.makedirs("public/cuisines", exist_ok=True)
for it in items:
    f, diet = (it.rsplit(":", 1) + ["any"])[:2] if ":" in it else (it, "any")
    n = len(entry["photos"]) + 1
    im = Image.open(f).convert("RGB")
    crop(im, 1).resize((256, 256), Image.LANCZOS).save(f"public/cuisines/{key}-{n}-sm.webp", "WEBP", quality=76)
    crop(im, 3 / 4).resize((360, 480), Image.LANCZOS).save(f"public/cuisines/{key}-{n}-md.webp", "WEBP", quality=76)
    crop(im, 16 / 9).resize((800, 450), Image.LANCZOS).save(f"public/cuisines/{key}-{n}-lg.webp", "WEBP", quality=76)
    entry["photos"].append({"n": n, "diet": diet})
json.dump(data, open(path, "w"), indent=2)
print(f"{key}: {len(entry['photos'])} photos")
