# /// script
# requires-python = ">=3.11"
# dependencies = ["fonttools", "brotli"]
# ///
"""Rebuild src/assets/fonts from the subsets that Fontsource publishes, cut to the weights in use.

    uv run scripts/build-fonts.py <download-dir>

Source files (about 100 kB) are downloaded into <download-dir> when missing. When a range changes
here, change the @font-face rules in src/index.css too.
"""

import sys
import urllib.request
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

BASE = "https://cdn.jsdelivr.net/npm/@fontsource-variable/"
FONTS = [
    ("space-grotesk@6.0.2/files/space-grotesk-latin-wght-normal.woff2", "space-grotesk-latin.woff2", (500, 600)),
    ("inter@6.0.2/files/inter-latin-wght-normal.woff2", "inter-latin.woff2", (400, 600)),
    ("noto-sans-thai@6.0.1/files/noto-sans-thai-thai-wght-normal.woff2", "noto-sans-thai.woff2", (400, 600)),
]
OUT = Path(__file__).resolve().parent.parent / "src" / "assets" / "fonts"


def main(downloads: Path) -> None:
    downloads.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    for source, name, weights in FONTS:
        path = downloads / Path(source).name
        if not path.exists():
            urllib.request.urlretrieve(BASE + source, path)
        font = instancer.instantiateVariableFont(TTFont(path), {"wght": weights})
        font.flavor = "woff2"
        font.save(OUT / name)
        print(f"{name}: {path.stat().st_size} to {(OUT / name).stat().st_size} bytes")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
