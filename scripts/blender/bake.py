"""Render transparent posters and WebP sheets for the CPU playback path.

After npm install, install Pillow and Playwright for Python and run
python -m playwright install chromium. Use python scripts/blender/bake.py
to rebuild all rides, or append a model name, e.g. tardis.
"""

import argparse
import base64
from io import BytesIO
import os
from pathlib import Path
import subprocess
from urllib.parse import urlparse

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
MODELS = ROOT / "public/models"
# Render dimensions, downsampled dimensions and sheet layout in RenderedRide.
SIZES = {
    "tardis": (1200, 800, 672, 448, 6),
    "time-stone": (1024, 1536, 540, 810, 6),
    "delorean": (1600, 800, 812, 406, 5),
}


def render(browser, script, method, output):
    width, height, w, h, columns = SIZES[method]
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
    for index in range(3):
        sheet = Image.new("RGBA", (columns * w, (30 // columns) * h))
        for cell in range(30):
            frame = 30 * index + cell
            uri = page.evaluate("frame => window.capture(frame)", frame)
            data = base64.b64decode(uri.split(",")[1])
            if frame == 0:
                (output / "posters" / (method + ".webp")).write_bytes(data)
            with Image.open(BytesIO(data)) as image:
                small = image.convert("RGBA").resize((w, h), Image.Resampling.LANCZOS)
            sheet.paste(small, (cell % columns * w, cell // columns * h))
        dest = output / "frames" / f"{method}-{index}.webp"
        sheet.save(dest, quality=91, method=4)
        print(dest, flush=True)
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
