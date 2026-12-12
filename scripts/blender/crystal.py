"""Procedural absorption bands, internal inclusions and caustics on the cabochon."""

from pathlib import Path
import numpy as np
from PIL import Image


def crystal(size=768):
    rng = np.random.default_rng(415)
    y, x = np.mgrid[-1 : 1 : complex(size), -1 : 1 : complex(size)]

    def field():
        return sum(
            np.asarray(
                Image.fromarray(rng.normal(size=(k, k)).astype("f")).resize(
                    (size, size), Image.Resampling.BICUBIC
                )
            )
            * a
            for k, a in [
                (5, 0.4),
                (10, 0.2),
                (24, 0.088),
                (70, 0.033),
                (208, 0.017),
                (458, 0.008),
            ]
        )

    a, b = field(), field()
    r = np.hypot(x, y)
    u = x + 0.087 * b + 0.055 * np.sin(6 * y)
    v = y + 0.066 * a + 0.051 * np.cos(5 * x)
    # Interior fractures follow three differently oriented planes.
    strands = np.zeros_like(x)
    for k, l, c in [
        (1, 0.77, 0.25),
        (0.84, -0.88, 0.09),
        (0.14, 1, 0.32),
        (-0.39, 1, 0.56),
    ]:
        d = np.abs(u * k + v * l + c)
        strands += 0.31 * np.exp(-d * 90) + 0.3 * np.exp(-d * 16)
    curl = np.sin(23 * v + 7 * u + 7 * a + 4 * b)
    intensity = np.clip(
        0.65
        + 0.23 * a
        + 0.18 * b
        + 0.071 * curl
        + strands * 0.39
        + 0.16 * (1 - r) ** 2,
        0,
        1.4,
    )
    intensity *= np.clip(1.7 - 1.63 * r, 0.08, 1.0)
    intensity += 0.28 * np.exp(-(((r - 0.85) * 25) ** 2))
    colour = np.stack(
        (
            28 + 85 * intensity**2,
            53 + 176 * intensity,
            13 + 55 * intensity + 44 * b * intensity,
        ),
        axis=-1,
    )
    # Four light paths curve just beneath the surface of the cabochon.
    paths = np.minimum.reduce(
        [
            np.abs(y + 0.088 + 0.048 * x - 0.091 * x * x),
            np.abs(x - 0.51 * y * y + 0.56 * y - 0.12),
            np.abs(x - 1.05 * y - 0.47) * 0.76 * (1 + 9 * np.maximum(0, y + 0.51)),
            np.abs(y + 0.33 - 0.87 * x * x - 0.043 * x) * 1.41
            + np.maximum(0, -0.15 - y) * 4,
        ]
    )
    paths = np.minimum(paths, np.abs(y - 0.48 + 0.26 * x) + np.maximum(0, x + 0.09) * 2)
    strength = (
        0.81 * np.exp(-((paths / 0.078) ** 4)) + 0.18 * np.exp(-((paths / 0.17) ** 2))
    ) * np.clip((0.975 - r) * 10, 0, 1)
    colour += strength[:, :, None] * (np.array([196, 255, 180]) - colour)
    Image.fromarray(np.uint8(np.clip(colour, 0, 255))).save(
        Path(__file__).with_name("textures") / "emerald.png"
    )


if __name__ == "__main__":
    crystal()
