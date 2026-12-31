"""素材转 WebP 写入 public/

  --photos       heroes/{id}.webp
  --art          cards/{id}.webp
  --relics       relics/{id}.webp
  --relic-table  src/lib/relic-quality.json
  --hero-names   src/lib/hero-names.json（只保留有头像的角色）
"""
import argparse
import json
import re
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("cwebp")
parser.add_argument("--photos", type=Path)
parser.add_argument("--art", type=Path)
parser.add_argument("--relics", type=Path)
parser.add_argument("--relic-table", type=Path)
parser.add_argument("--hero-names", type=Path)
args = parser.parse_args()
public = Path(__file__).resolve().parents[1] / "public"

jobs: dict[str, list[tuple[Path, Path]]] = {}
if args.photos:
    jobs["heroes"] = [
        (photo, public / "heroes" / f"{m.group(1)}.webp")
        for photo in args.photos.glob("photo_*.png")
        if (m := re.fullmatch(r"photo_(\d+)\.png", photo.name)) and int(m.group(1)) < 1000
    ]
if args.art:
    jobs["cards"] = [
        (card, public / "cards" / f"{m.group(1)}.webp")
        for folder in args.art.iterdir()
        if (m := re.match(r"^(\d+)_", folder.name)) and int(m.group(1)) < 1000
        and (card := folder / f"bust_{m.group(1)}_0.png").is_file()
    ]
if args.relics:
    jobs["relics"] = [
        (icon, public / "relics" / f"{icon.stem}.webp")
        for icon in args.relics.glob("*.png") if icon.stem.isdigit()
    ]

WIDTH = {"cards": 784, "relics": 96}
TRIM = {"heroes": 0.06, "relics": 0.04}


def trimmed(src: Path, margin: float, tmp: Path) -> Path:
    from PIL import Image

    im = Image.open(src).convert("RGBA")
    box = im.getchannel("A").getbbox()
    if not box:
        return src
    side = max(box[2] - box[0], box[3] - box[1])
    side = int(side * (1 + 2 * margin))
    cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
    left, top = int(cx - side / 2), int(cy - side / 2)
    canvas = Image.new("RGBA", (side, side))
    canvas.paste(im.crop((left, top, left + side, top + side)), (0, 0))
    out = tmp / f"{src.parent.name}_{src.stem}.png"
    canvas.save(out)
    return out

for sub in jobs:
    (public / sub).mkdir(parents=True, exist_ok=True)
    for old in (public / sub).iterdir():
        old.unlink()


def convert(job: tuple[Path, Path]) -> None:
    src, dst = job
    if (margin := TRIM.get(dst.parent.name)) is not None:
        src = trimmed(src, margin, TMP)
    width = WIDTH.get(dst.parent.name)
    resize = ["-resize", str(width), "0"] if width else []
    subprocess.run([str(args.cwebp), "-quiet", "-q", "82", "-alpha_q", "90", *resize, str(src), "-o", str(dst)],
                   check=True)


flat = [job for items in jobs.values() for job in items]
with tempfile.TemporaryDirectory() as tmp, ThreadPoolExecutor() as pool:
    TMP = Path(tmp)
    list(pool.map(convert, flat))
print(f"converted {len(flat)} images: " + ", ".join(f"{k} {len(v)}" for k, v in jobs.items()))

if args.relic_table:
    info = json.loads(args.relic_table.read_text(encoding="utf-8"))["InfoDict"]
    quality = {
        k: v["relicQualityType"].removeprefix("RelicQualityType_").lower()
        for k, v in sorted(info.items(), key=lambda kv: int(kv[0]))
        if v.get("relicQualityType")
    }
    out = Path(__file__).resolve().parents[1] / "src" / "lib" / "relic-quality.json"
    out.write_text(json.dumps(quality, indent=2) + "\n", encoding="utf-8")
    print(f"relic quality: {len(quality)}")

if args.hero_names:
    names = json.loads(args.hero_names.read_text(encoding="utf-8"))
    have = {int(f.stem) for f in (public / "heroes").glob("*.webp") if f.stem.isdigit()}
    table = {k: v for k, v in sorted(names.items(), key=lambda kv: int(kv[0])) if int(k) in have}
    out = Path(__file__).resolve().parents[1] / "src" / "lib" / "hero-names.json"
    out.write_text(json.dumps(table, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"hero names: {len(table)}")
