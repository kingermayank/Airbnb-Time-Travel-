#!/usr/bin/env python3
"""
Generate true neural 3D depth maps using Depth Anything V2 (ONNX) for:
  1. All 15 WarpBnB listing cover photos (from Supabase public storage URLs)
  2. All 3 photorealistic vehicle departure cinema stills (public/images/warp/*.jpg)

Outputs smooth, edge-preserved grayscale depth PNGs to public/depth/<slug>.png
(white = closest foreground, black = farthest background) for real-time 3D POM
and displaced depth-relighting in Three.js.
"""
import io
import os
import re
import urllib.request
from pathlib import Path

import numpy as np
import onnxruntime as ort
from huggingface_hub import hf_hub_download
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "depth"
OUT_DIR.mkdir(parents=True, exist_ok=True)

LISTINGS = [
    ("crystal-villa-atlantis", "https://bsloiphxznbbwfntuxmu.supabase.co/storage/v1/object/public/listing-images/cf84c7ff-aea0-49f3-ad12-3bc09a52326b/home/v3-cover-exterior-waterfront-a08f780a97.webp"),
    ("manhattan-loft-new-york", "https://bsloiphxznbbwfntuxmu.supabase.co/storage/v1/object/public/listing-images/ecd51b03-31c4-4ee6-8b82-b5e4d9ce9e93/home/v3-cover-aabeb44683.webp"),
    ("alexanders-campaign-tent-persia", "https://bsloiphxznbbwfntuxmu.supabase.co/storage/v1/object/public/listing-images/385e8c54-9458-4fc4-8482-4b2efe7efc2b/home/v3-cover-exterior-view-889ca6fe8b.webp"),
    ("shah-jahans-marble-suite-agra", "https://bsloiphxznbbwfntuxmu.supabase.co/storage/v1/object/public/listing-images/bdf429ac-9274-44e1-9986-b43dcffe87e9/home/v3-cover-lawn-0a5d7f5a45.webp"),
    ("mars-colony-pod-olympus-mons", "https://bsloiphxznbbwfntuxmu.supabase.co/storage/v1/object/public/listing-images/10b2efa4-819b-4a10-99a0-1f5dc580b080/home/v3-cover-fb7daeab28.webp"),
    ("first-class-suite-rms-titanic", "https://bsloiphxznbbwfntuxmu.supabase.co/storage/v1/object/public/listing-images/0580d737-156f-49ea-abcb-621797f493cf/home/v3-cover-exterior-view-61d92086f9.webp"),
    ("floating-mountain-bungalow-pandora", "https://bsloiphxznbbwfntuxmu.supabase.co/storage/v1/object/public/listing-images/41f8401a-e8a8-42fa-9809-10604c91d274/home/v3-cover-exterior-view-1b4969d798.webp"),
    ("nile-villa-ancient-egypt", "https://bsloiphxznbbwfntuxmu.supabase.co/storage/v1/object/public/listing-images/32bb68c5-f89a-4a83-a8f3-90b712482575/home/v3-cover-a52f6c772c.webp"),
    ("lunar-hilton-penthouse-moon", "https://bsloiphxznbbwfntuxmu.supabase.co/storage/v1/object/public/listing-images/a1b2c3d4-e5f6-7890-abcd-333333333333/home/v3-cover-exterior-view-1afcf22dbe.webp"),
    ("neo-showa-capsule-pod-parallel-tokyo", "https://bsloiphxznbbwfntuxmu.supabase.co/storage/v1/object/public/listing-images/a7c3e8f1-5b2d-4a9e-8c6f-3d1e7b4a2c5f/home/cover-living-room-eed0b46f831d.webp"),
    ("classified-barracks-area-51", "https://bsloiphxznbbwfntuxmu.supabase.co/storage/v1/object/public/listing-images/a1b2c3d4-e5f6-7890-abcd-777777777777/home/v3-cover-exterior-view-e9404d4295.webp"),
    ("research-platform-bermuda-triangle", "https://bsloiphxznbbwfntuxmu.supabase.co/storage/v1/object/public/listing-images/a1b2c3d4-e5f6-7890-abcd-666666666666/home/v3-cover-control-deck-847496ec28.webp"),
    ("federation-ambassador-suite-earth", "https://bsloiphxznbbwfntuxmu.supabase.co/storage/v1/object/public/listing-images/a1b2c3d4-e5f6-7890-abcd-555555555555/home/cover-living-quarters-eeafc0687803.webp"),
    ("cave-dwelling-lascaux", "https://bsloiphxznbbwfntuxmu.supabase.co/storage/v1/object/public/listing-images/a1b2c3d4-e5f6-7890-abcd-888888888888/home/v3-cover-cave-entrance-2ffa5c134b.webp"),
    ("resistance-safehouse-loft-berlin", "https://bsloiphxznbbwfntuxmu.supabase.co/storage/v1/object/public/listing-images/903e8b2c-dc8d-4d37-98f4-b98d1b250ae5/home/cover-b14169257cc8.webp"),
]

VEHICLE_SCENES = [
    ("warp-delorean-cockpit", ROOT / "public" / "warp-media" / "delorean-cockpit.jpg"),
    ("warp-tardis-threshold", ROOT / "public" / "warp-media" / "tardis-threshold.jpg"),
    ("warp-timestone-sanctum", ROOT / "public" / "warp-media" / "timestone-sanctum.jpg"),
]

INPUT_SIZE = 518
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)


def load_model():
    print("Downloading Depth Anything V2 Small ONNX model...")
    model_path = hf_hub_download(
        repo_id="onnx-community/depth-anything-v2-small",
        filename="onnx/model.onnx",
    )
    print(f"Loaded model from {model_path}")
    sess = ort.InferenceSession(model_path, providers=["CPUExecutionProvider"])
    return sess


def run_depth(sess: ort.InferenceSession, img: Image.Image) -> Image.Image:
    rgb = img.convert("RGB")
    orig_w, orig_h = rgb.size

    resized = rgb.resize((INPUT_SIZE, INPUT_SIZE), Image.Resampling.BICUBIC)
    arr = np.asarray(resized, dtype=np.float32) / 255.0
    arr = (arr - MEAN) / STD
    arr = np.transpose(arr, (2, 0, 1))[None, ...]  # (1, 3, 518, 518)

    input_name = sess.get_inputs()[0].name
    outputs = sess.run(None, {input_name: arr})
    depth = outputs[0].squeeze()  # (H, W)

    # Robust percentile normalization (prevents tiny outlier pixels from flattening mid-depth)
    p_low, p_high = np.percentile(depth, [1.5, 98.5])
    depth = np.clip((depth - p_low) / max(1e-6, p_high - p_low), 0.0, 1.0)

    # Gentle gamma shaping for natural 3D relief separation
    depth = np.power(depth, 0.92)
    depth_u8 = (depth * 255.0).astype(np.uint8)

    # Resize to crisp 512-wide aspect-preserving grayscale & subtle smoothing to prevent mesh spikes
    out_w = 512
    out_h = max(256, int(round(out_w * (orig_h / orig_w))))
    depth_img = Image.fromarray(depth_u8, mode="L").resize((out_w, out_h), Image.Resampling.BICUBIC)
    # Light gaussian soften eliminates harsh silhouette cliffs in 3D vertex displacement
    depth_img = depth_img.filter(ImageFilter.GaussianBlur(radius=1.6))
    return depth_img


def fetch_image(url: str) -> Image.Image:
    req = urllib.request.Request(url, headers={"User-Agent": "WarpBnB-DepthPipeline/1.0"})
    with urllib.request.urlopen(req, timeout=25) as resp:
        data = resp.read()
    return Image.open(io.BytesIO(data))


def main():
    sess = load_model()

    for slug, url in LISTINGS:
        out_path = OUT_DIR / f"{slug}.png"
        try:
            img = fetch_image(url)
            depth_img = run_depth(sess, img)
            depth_img.save(out_path, optimize=True)
            print(f"  ✓ {slug}.png ({depth_img.size[0]}x{depth_img.size[1]}, {out_path.stat().st_size // 1024} KB)")
        except Exception as e:
            print(f"  ✗ {slug}: {e}")

    for slug, path in VEHICLE_SCENES:
        out_path = OUT_DIR / f"{slug}.png"
        try:
            img = Image.open(path)
            depth_img = run_depth(sess, img)
            depth_img.save(out_path, optimize=True)
            print(f"  ✓ {slug}.png ({depth_img.size[0]}x{depth_img.size[1]}, {out_path.stat().st_size // 1024} KB)")
        except Exception as e:
            print(f"  ✗ {slug}: {e}")

    print("Done! Generated all Depth Anything V2 maps.")


if __name__ == "__main__":
    main()
