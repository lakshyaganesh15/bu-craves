#!/usr/bin/env python3
"""Add real photos for one cuisine: makes the three sizes the site uses and adds them to src/lib/cuisine-photos.json.
Usage: python3 scripts/add-cuisine-photos.py <key> <dish-regex> <alt text> file:diet[:tags[:fx,fy]] ...
 diet = veg | egg | meat | any.  tags = regex of dish names this photo suits best (optional; prefix with ! for "only when the name matches").
 fx,fy = focus point 0-1 (default centre).   Example: python3 scripts/add-cuisine-photos.py momos "momo" "Momos" a.jpg:veg b.jpg:meat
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
    entry = {"key": key, "match": rx, "label": rx, "alt": alt, "photos": []}; data["cuisines"].append(entry)
os.makedirs("public/cuisines", exist_ok=True)
for it in items:
    parts = it.split(":")
    f, diet = parts[0], (parts[1] if len(parts) > 1 else "any")
    tags = parts[2] if len(parts) > 2 else ""
    fx, fy = (map(float, parts[3].split(",")) if len(parts) > 3 else (0.5, 0.5))
    n = len(entry["photos"]) + 1
    Image.MAX_IMAGE_PIXELS = None
    im = Image.open(f).convert("RGB"); im.thumbnail((2400, 2400))
    crop(im, 1, fx, fy).resize((256, 256), Image.LANCZOS).save(f"public/cuisines/{key}-{n}-sm.webp", "WEBP", quality=76)
    crop(im, 3 / 4, fx, fy).resize((360, 480), Image.LANCZOS).save(f"public/cuisines/{key}-{n}-md.webp", "WEBP", quality=76)
    crop(im, 16 / 9, fx, fy).resize((800, 450), Image.LANCZOS).save(f"public/cuisines/{key}-{n}-lg.webp", "WEBP", quality=76)
    ph = {"n": n, "diet": diet}
    if tags.startswith("!"): ph["strict"] = True; tags = tags[1:]
    if tags: ph["tags"] = tags
    entry["photos"].append(ph)
json.dump(data, open(path, "w"), indent=2)
print(f"{key}: {len(entry['photos'])} photos")
