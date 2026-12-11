#!/usr/bin/env python3
"""Generate crisp painted textures for our 3 stylized Blender 3D models (TARDIS, DeLorean, Time Stone)."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

TEX_DIR = Path(__file__).resolve().parent / "textures"
TEX_DIR.mkdir(parents=True, exist_ok=True)


def get_font(size: int):
    for path in [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf",
    ]:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def make_tardis_sign(filename: str, text: str):
    w, h = 1024, 192
    img = Image.new("RGB", (w, h), (22, 52, 102))
    draw = ImageDraw.Draw(img)
    # Subtle inner border highlight
    draw.rectangle([8, 8, w - 9, h - 9], outline=(42, 82, 148), width=4)
    font = get_font(96)
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    x = (w - tw) // 2
    y = (h - th) // 2 - bbox[1]
    # Soft warm-gold lettering matching tardis.png
    draw.text((x, y), text, fill=(247, 232, 186), font=font)
    img.save(TEX_DIR / filename)


def make_tardis_plaque():
    w, h = 256, 320
    img = Image.new("RGB", (w, h), (218, 174, 82))
    draw = ImageDraw.Draw(img)
    draw.rectangle([10, 10, w - 11, h - 11], outline=(145, 108, 42), width=6)
    font_sm = get_font(22)
    font_lg = get_font(28)
    lines = ["POLICE", "TELEPHONE", "FREE", "FOR USE OF", "PUBLIC", "PULL TO OPEN"]
    y = 32
    for i, line in enumerate(lines):
        f = font_lg if i in (0, 2, 5) else font_sm
        bbox = draw.textbbox((0, 0), line, font=f)
        tw = bbox[2] - bbox[0]
        draw.text(((w - tw) // 2, y), line, fill=(58, 42, 18), font=f)
        y += 42
    img.save(TEX_DIR / "tardis_plaque.png")


def make_delorean_grille():
    w, h = 512, 160
    img = Image.new("RGB", (w, h), (34, 35, 37))
    draw = ImageDraw.Draw(img)
    # Horizontal subtle grille ribs
    for ry in range(12, h - 12, 14):
        draw.line([(16, ry), (w - 16, ry)], fill=(48, 50, 53), width=3)
    draw.rectangle([6, 6, w - 7, h - 7], outline=(62, 64, 67), width=4)
    font = get_font(86)
    text = "DMC"
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    draw.text(((w - tw) // 2, (h - th) // 2 - bbox[1]), text, fill=(232, 234, 236), font=font)
    img.save(TEX_DIR / "delorean_grille.png")


def make_emerald_core():
    w, h = 512, 512
    img = Image.new("RGB", (w, h), (6, 86, 26))
    draw = ImageDraw.Draw(img)
    cx, cy = w // 2, h // 2
    # Deep rich jewel emerald radial core glow
    for r in range(245, 8, -4):
        frac = 1.0 - r / 245.0
        col = (
            int(6 + (frac ** 1.8) * 58),
            int(86 + (frac ** 0.9) * 145),
            int(26 + (frac ** 1.6) * 56),
        )
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
    # Crisp luminous arcane veins matching timestone.png
    vein = (210, 255, 222)
    draw.line([(cx - 180, cy - 40), (cx + 180, cy + 30)], fill=vein, width=10)
    draw.line([(cx - 150, cy + 95), (cx + 160, cy - 80)], fill=vein, width=8)
    draw.line([(cx - 40, cy - 170), (cx + 35, cy + 170)], fill=vein, width=8)
    draw.ellipse([cx - 110, cy - 110, cx + 110, cy + 110], outline=(165, 255, 192), width=7)
    img.save(TEX_DIR / "timestone_core.png")


def main():
    make_tardis_sign("tardis_sign_front.png", "POLICE  BOX")
    make_tardis_sign("tardis_sign_side.png", "POLICE  PUBLIC")
    make_tardis_plaque()
    make_delorean_grille()
    make_emerald_core()
    print(f"Generated textures in {TEX_DIR}")


if __name__ == "__main__":
    main()
