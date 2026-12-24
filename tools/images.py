"""Prepare photos for the site, without AI:

    python tools/images.py CHEM-039.jpg [more files or a folder]

The file name decides the experiment: CHEM-039.jpg, CHEM-039-2.png. For each photo it writes a large version
(images/, up to 1600 px) and a small one (images/small/, up to 640 px) as WebP, turns it the right way up,
and leaves out all hidden data (place, time, camera). The original is not changed.
"""
import io, re, sys
from pathlib import Path
from PIL import Image, ImageCms, ImageOps

OUT = Path(__file__).resolve().parent.parent / "images"
NAME = re.compile(r"^(CHEM-\d{3,}(?:-\d+)?)$", re.I)
KINDS = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"}
sys.stdout.reconfigure(encoding="utf8")


def prepare(path):
    im = Image.open(path); icc = im.info.get("icc_profile"); im = ImageOps.exif_transpose(im)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA"); bg = Image.new("RGBA", im.size, "white"); im = Image.alpha_composite(bg, im)
    elif icc and im.mode == "RGB":
        try: im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)), ImageCms.createProfile("sRGB"))
        except ImageCms.PyCMSError: pass
    im = im.convert("RGB"); clean = Image.new("RGB", im.size); clean.paste(im); return clean


def save(im, side, q, out):
    im = im.copy(); im.thumbnail((side, side), Image.LANCZOS); out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out, "WEBP", quality=q, method=6); return im.size, out.stat().st_size // 1024


def main():
    if len(sys.argv) < 2: sys.exit(__doc__)
    files = [f for a in map(Path, sys.argv[1:]) for f in (sorted(a.iterdir()) if a.is_dir() else [a]) if f.suffix.lower() in KINDS]
    bad = 0
    for f in files:
        m = NAME.match(f.stem)
        if not m: print(f"דילוג: {f.name}. השם צריך להיות כמו CHEM-039.jpg או CHEM-039-2.jpg"); bad = 1; continue
        name = m[1].upper() + ".webp"; im = prepare(f)
        # A ready file already in images/ is kept as it is, and only gets its small version
        if f.resolve() != (OUT / name).resolve():
            s, k = save(im, 1600, 86, OUT / name); print(f"{name}: {s[0]}×{s[1]}, {k} ק״ב")
        s, k = save(im, 640, 82, OUT / "small" / name); print(f"small/{name}: {s[0]}×{s[1]}, {k} ק״ב")
    print("רושמים את המקור של כל תמונה חדשה ב־images/credits.csv, ואז מריצים את tools/update.py"); sys.exit(bad)


if __name__ == "__main__": main()
