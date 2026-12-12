"""Bake the supplied illustrations' small printed details into planar UV decals.

Run with ImageMagick 6 installed. Coordinates are in source pixels, clockwise
from top left. Only the lettering panels are sampled, never the vehicle body.
"""

from pathlib import Path
from subprocess import run

TEX_DIR = Path(__file__).resolve().parent / "textures"
SOURCES = TEX_DIR.parents[2] / "images" / "Vehicle Class"


def bake(source, name, quad, width, height):
    target = [(0, 0), (width - 1, 0), (width - 1, height - 1), (0, height - 1)]
    points = " ".join(f"{x},{y} {u},{v}" for (x, y), (u, v) in zip(quad, target))
    run(
        [
            "convert",
            str(SOURCES / source),
            "-define",
            f"distort:viewport={width}x{height}+0+0",
            "-distort",
            "Perspective",
            points,
            "+repage",
            "-strip",
            str(TEX_DIR / name),
        ],
        check=True,
    )


if __name__ == "__main__":
    box = "2025-12-13-gemini-image-2.png"
    bake(box, "tardis_sign_front.png", [(950, 695), (1552, 584), (1552, 689), (950, 802)], 768, 114)
    bake(box, "tardis_sign_side.png", [(358, 567), (818, 690), (818, 794), (358, 670)], 768, 114)
    bake(box, "tardis_plaque.png", [(1005, 1207), (1153, 1175), (1153, 1373), (1005, 1401)], 180, 204)
    bake("unnamed (1).jpg", "delorean_grille.png", [(199, 629), (360, 644), (360, 683), (199, 669)], 322, 80)
