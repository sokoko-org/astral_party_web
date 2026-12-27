"""同步角色素材到 public，统一转 WebP

  heroes/{id}.webp  头像，来自 photo_{id}.png
  cards/{id}.webp   受击名片，来自 {id}_*/bust_{id}_0.png，缩到 784 宽

用法：python scripts/sync-assets.py <cwebp> <头像目录> <角色素材目录>
"""
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

cwebp = sys.argv[1]
photos = Path(sys.argv[2])
art = Path(sys.argv[3])
public = Path(__file__).resolve().parents[1] / "public"

jobs = []
for photo in photos.glob("photo_*.png"):
    if (m := re.fullmatch(r"photo_(\d+)\.png", photo.name)) and int(m.group(1)) < 1000:
        jobs.append((photo, public / "heroes" / f"{m.group(1)}.webp"))
for folder in art.iterdir():
    # 只要可玩角色，怪物 id 从 1000 起
    m = re.match(r"^(\d+)_", folder.name)
    if m and int(m.group(1)) < 1000 and (card := folder / f"bust_{m.group(1)}_0.png").is_file():
        jobs.append((card, public / "cards" / f"{m.group(1)}.webp"))

for sub in ("heroes", "cards"):
    (public / sub).mkdir(parents=True, exist_ok=True)
    for old in (public / sub).iterdir():
        old.unlink()


def convert(job):
    src, dst = job
    resize = ["-resize", "784", "0"] if dst.parent.name == "cards" else []
    subprocess.run([cwebp, "-quiet", "-q", "82", "-alpha_q", "90", *resize, str(src), "-o", str(dst)], check=True)


with ThreadPoolExecutor() as pool:
    list(pool.map(convert, jobs))
print(f"converted {len(jobs)} images")
