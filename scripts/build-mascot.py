# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow"]
# ///
"""Rebuild src/assets/mascot.json and mascot.webp from the Lottie file with its picture inside.

    uv run scripts/build-mascot.py scripts/mascot/lottie-v2.json

The picture is a PNG in base64, most of a megabyte. Apart from the animation and as WebP it is a
tenth of that, and it can stand in for the animation while the player loads.
"""

import base64
import io
import json
import sys
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "src" / "assets"


def main(source: Path) -> None:
    animation = json.loads(source.read_text())
    (picture,) = animation["assets"]
    png = base64.b64decode(picture["p"].split(",", 1)[1])
    Image.open(io.BytesIO(png)).save(OUT / "mascot.webp", "WEBP", quality=82, method=6)
    # Mascot.tsx puts the address of the picture here.
    picture["p"] = ""
    (OUT / "mascot.json").write_text(json.dumps(animation, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(Path(sys.argv[1]))
