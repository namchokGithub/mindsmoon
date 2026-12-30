# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "pillow", "tifffile", "imagecodecs"]
# ///
"""Rebuild the src/assets/moon-* textures from the NASA SVS CGI Moon Kit, and earth-2k.avif from NASA Blue Marble.

    uv run scripts/build-textures.py <download-dir>

Source files (about 49 MB) are downloaded into <download-dir> when missing.
"""

import sys
import urllib.request
from pathlib import Path

import numpy as np
import tifffile
from PIL import Image

BASE = "https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/"
COLOR = "lroc_color_poles_4k.tif"
ELEVATION = "ldem_16_uint.tif"  # unsigned half-metres
EARTH = "https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography/july/world.topo.200407.3x5400x2700.jpg"
CLOUDS = "https://assets.science.nasa.gov/content/dam/science/esd/eo/content-feature/bluemarble/images/cloud_combined_2048.jpg"
OUT = Path(__file__).resolve().parent.parent / "src" / "assets"
MOON_RADIUS_M = 1_737_400
# The LROC mosaic has a brown cast; keep a trace of it so the surface reads as neutral grey.
SATURATION = 0.25


def download(directory: Path, url: str) -> Path:
    path = directory / url.rsplit("/", 1)[1]
    if not path.exists():
        print("downloading", path.name)
        urllib.request.urlretrieve(url, path)
    return path


def source(directory: Path, name: str) -> np.ndarray:
    return tifffile.imread(download(directory, BASE + name))


def color_map(rgb: np.ndarray) -> Image.Image:
    values = rgb[..., :3].astype(np.float32)
    luma = values @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    values = luma[..., None] + (values - luma[..., None]) * SATURATION
    return Image.fromarray(np.clip(values, 0, 255).astype(np.uint8))


def normal_map(elevation: np.ndarray, width: int) -> Image.Image:
    """Tangent-space normals: red is east, green is north, blue is up."""
    height = width // 2
    metres = Image.fromarray(elevation.astype(np.float32) * 0.5)
    h = np.asarray(metres.resize((width, height), Image.Resampling.BOX))
    step = np.pi * MOON_RADIUS_M / height
    latitude = np.pi / 2 - (np.arange(height) + 0.5) * np.pi / height
    # Columns converge at the poles, where a pixel-wide derivative is meaningless.
    cos_lat = np.maximum(np.cos(latitude), 0.05)[:, None]
    east = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * step * cos_lat)
    north = -np.gradient(h, step, axis=0)
    n = np.stack([-east, -north, np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return Image.fromarray(np.round((n * 0.5 + 0.5) * 255).astype(np.uint8))


def earth_map(ground: Image.Image, clouds: Image.Image) -> Image.Image:
    """The Earth from space: the ground in July under one composite of clouds, not those of any date."""
    size = (2048, 1024)
    surface = np.asarray(ground.convert("RGB").resize(size, Image.Resampling.LANCZOS), np.float32) / 255
    cover = np.asarray(clouds.convert("L").resize(size, Image.Resampling.LANCZOS), np.float32)[..., None] / 255
    # The ground map has no air in it, which leaves the sea almost black. Scattered light makes it blue.
    air = np.array([0.03, 0.08, 0.17], np.float32)
    surface = surface + air * (1 - surface)
    # Thin haze would wash the ground out, so only what is clearly cloud counts.
    cover = np.clip((cover - 0.12) / 0.75, 0, 1) * 0.85
    return Image.fromarray(np.round((surface * (1 - cover) + 0.95 * cover) * 255).astype(np.uint8))


def near_side_disc(color: Image.Image, size: int) -> Image.Image:
    """Orthographic Earth-facing disc for the calendar illustrations."""
    texels = np.asarray(color.convert("L"), np.float32)
    rows, cols = texels.shape
    axis = (np.arange(size * 4) + 0.5) / (size * 2) - 1
    x, y = np.meshgrid(axis, -axis)
    # Clamping outside the limb repeats edge texels, so antialiased edges stay bright.
    scale = np.maximum(np.hypot(x, y) / 0.995, 1)
    x, y = x / scale, y / scale
    z = np.sqrt(np.maximum(1 - x * x - y * y, 0))
    u = (np.arctan2(x, z) / (2 * np.pi) + 0.5) * cols
    v = (0.5 - np.arcsin(y) / np.pi) * rows
    disc = texels[np.clip(v.astype(int), 0, rows - 1), u.astype(int) % cols]
    disc = np.clip(disc * 1.25 + 35, 0, 255).astype(np.uint8)
    return Image.fromarray(disc).resize((size, size), Image.Resampling.LANCZOS)


def save(image: Image.Image, name: str, quality: int) -> None:
    path = OUT / name
    # Normals keep their slopes in the colour channels, so those stay at full resolution.
    options = {"speed": 4, "subsampling": "4:4:4" if "normal" in name else "4:2:0"} if path.suffix == ".avif" else {"method": 6}
    image.save(path, quality=quality, **options)
    print(f"{name}: {image.width}x{image.height}, {path.stat().st_size / 1024:.0f} KiB")


def main() -> None:
    directory = Path(sys.argv[1])
    directory.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    color = color_map(source(directory, COLOR))
    elevation = source(directory, ELEVATION)
    save(color, "moon-color-4k.avif", 60)
    save(color.resize((2048, 1024), Image.Resampling.LANCZOS), "moon-color-2k.avif", 60)
    save(color.resize((512, 256), Image.Resampling.LANCZOS), "moon-color-512.webp", 76)
    save(normal_map(elevation, 4096), "moon-normal-4k.avif", 58)
    save(normal_map(elevation, 2048), "moon-normal-2k.avif", 60)
    save(near_side_disc(color, 96), "moon-face.webp", 80)
    earth = earth_map(Image.open(download(directory, EARTH)), Image.open(download(directory, CLOUDS)))
    save(earth, "earth-2k.avif", 60)


if __name__ == "__main__":
    main()
