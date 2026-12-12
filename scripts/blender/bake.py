"""Render transparent posters and indexed WebP sequences for the CPU playback path.

After npm install, install Pillow and Playwright for Python and run
python -m playwright install chromium. Use python scripts/blender/bake.py
to rebuild all rides, or append a model name, e.g. tardis.
"""

import argparse
import base64
import json
import os
import subprocess
from io import BytesIO
from pathlib import Path
from struct import pack
from urllib.parse import urlparse

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
MODELS = ROOT / "public/models"
# Render dimensions, fallback dimensions and duration in frames at 30 fps.
SIZES = {
    "tardis": (1200, 800, 1080, 720, 76),
    "time-stone": (1344, 2240, 936, 1560, 72),
    "delorean": (1600, 1280, 1280, 1024, 79),
}


def write_sequence(method, output, capture):
    """One fetch, independent frame decoding. Trim transparent margins and
    prefix the WebPs with a little-endian index length and a JSON index.
    Each entry gives the original x/y origin, byte offset and byte length.
    """
    _, _, w, h, count = SIZES[method]
    stream = BytesIO()
    frames = []
    for frame in range(count):
        data = capture(frame)
        if frame == 0:
            (output / "posters" / (method + ".webp")).write_bytes(data)
        with Image.open(BytesIO(data)) as image:
            small = image.convert("RGBA").resize((w, h), Image.Resampling.LANCZOS)
        bounds = small.getbbox() or (0, 0, 1, 1)
        start = stream.tell()
        small.crop(bounds).save(stream, format="WEBP", quality=90, method=4)
        frames.append([*bounds[:2], start, stream.tell() - start])

    index = json.dumps({"width": w, "height": h, "frames": frames}).encode()
    dest = output / "frames" / (method + ".bin")
    dest.write_bytes(pack("<I", len(index)) + index + stream.getvalue())
    print(dest, flush=True)


def render(browser, script, method, output):
    width, height = SIZES[method][:2]
    page = browser.new_page(viewport={"width": width, "height": height})

    def serve(route):
        path = urlparse(route.request.url).path
        if path == "/":
            route.fulfill(
                content_type="text/html",
                body=(
                    '<!doctype html><link rel="icon" href="data:,">'
                    '<div id="root" style="position:fixed;inset:0"></div>'
                    '<script src="/scene.js"></script>'
                ),
            )
        elif path == "/scene.js":
            route.fulfill(content_type="text/javascript", body=script)
        elif path in {"/models/" + p.name for p in MODELS.glob("*.glb")}:
            route.fulfill(path=MODELS / Path(path).name)
        else:
            route.abort()

    page.route("**/*", serve)
    page.goto("http://localhost/?" + method)
    page.wait_for_function("typeof window.capture === 'function'", timeout=60000)

    def capture(frame):
        uri = page.evaluate("frame => window.capture(frame)", frame)
        return base64.b64decode(uri.split(",")[1])

    write_sequence(method, output, capture)
    page.close()


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("method", choices=SIZES, nargs="?")
    args.add_argument("--output", type=Path, default=MODELS)
    options = args.parse_args()
    for folder in ["frames", "posters"]:
        (options.output / folder).mkdir(parents=True, exist_ok=True)
    bundle = subprocess.check_output(
        [
            ROOT / "node_modules/.bin/esbuild",
            "scripts/blender/capture.tsx",
            "--jsx=automatic",
            "--bundle",
            "--minify",
        ],
        cwd=ROOT,
    )
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=os.getenv("CHROMIUM"), args=["--enable-unsafe-swiftshader"]
        )
        for name in [options.method] if options.method else SIZES:
            render(browser, bundle, name, options.output)
        browser.close()
