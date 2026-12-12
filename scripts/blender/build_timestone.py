"""
Blender Python script to sculpt a studio-grade 3D Doctor Strange Eye of Agamotto Time Stone
pendant matching public/images/vehicles/timestone.png and export public/models/timestone.glb
plus a studio preview render.

Named articulated sub-objects for Three.js Design Spell micro-interactions:
  - TimeStoneRoot (cord apex at Z=2.05)
  - MedallionGroup (centered on the golden Eye of Agamotto medallion)
  - IrisRingOuter, IrisRingInner (interlocking golden iris rings that smoothly rotate open!)
  - TimeStoneCore (luminous faceted emerald core with arcane energy veins)
"""

import math
from pathlib import Path

import bpy

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
TEX_DIR = Path(__file__).resolve().parent / "textures"
OUT_GLB = ROOT_DIR / "public" / "models" / "timestone.glb"
OUT_PREVIEW = Path("/tmp/preview_timestone.png")


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(
    name,
    color,
    roughness=0.32,
    metallic=0.0,
    coat=0.0,
    emission=None,
    emission_strength=0.0,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = 0.14
    if emission is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def build_timestone():
    from itertools import pairwise
    from math import cos, sin, tau

    from craft import joint, loft, spline, tube

    root = joint("TimeStoneRoot")
    gold = make_mat("AgamottoGold", (0.523, 0.271, 0.098), 0.39, 0.66, 0.14)
    rim = make_mat("Burnished edges", (0.635, 0.292, 0.088), 0.29, 0.78)
    bronze = make_mat("Aged bronze", (0.244, 0.085, 0.024), 0.42, 0.67)
    ink = make_mat("Chased incisions", (0.076, 0.018, 0.006), 0.5, 0.4)
    cord = make_mat("CordBlack", (0.012, 0.011, 0.014), 0.72)
    red = make_mat("CordRed", (0.39, 0.018, 0.01), 0.61)

    # Centre-line measurements relative to the jewel in the 1024 px illustration.
    # The depth coordinates separate the cords where they cross.
    unit = 2.666 / 1024

    def path(points):
        return spline(
            [
                ((x - 179) * unit, depth, (773 - z) * unit + 0.16)
                for x, z, depth in points
            ],
            12,
        )

    def strand(name, points, mat, striped=None):
        points = path(points)
        if not striped:
            tube(name, root, points, 0.03, mat, 20)
        else:
            # Bias the cross-sections along the tangent for clean diagonal
            # stripes. Each colour boundary follows one complete edge loop.
            from mathutils import Vector

            dist = [0]
            for a, b in pairwise(points):
                dist.append(dist[-1] + (a - b).length)
            count = round(dist[-1] / 0.034)
            rings = []
            i = 0
            for k in range(count * 4 + 1):
                distance = k * dist[-1] / (count * 4)
                while i < len(points) - 2 and dist[i + 1] < distance:
                    i += 1
                v = points[i].lerp(
                    points[i + 1], (distance - dist[i]) / (dist[i + 1] - dist[i])
                )
                t = (points[i + 1] - points[i]).normalized()
                u = t.cross(Vector((0, 1, 0))).normalized()
                w = u.cross(t)
                skew = min(1, k / 4, (count * 4 - k) / 4) * 0.013
                rings.append(
                    [
                        v + 0.031 * (w * cos(a) + u * sin(a)) + t * skew * sin(a)
                        for a in [tau * j / 20 for j in range(20)]
                    ]
                )
            obj = loft(name, root, rings, mat)
            obj.data.materials.append(striped)
            for poly in obj.data.polygons:
                poly.material_index = poly.index // 80 % 2
        return points

    strand(
        "Charcoal",
        [
            (104, 654, 0),
            (94, 635, 0),
            (73, 579, 0),
            (82, 476, 0),
            (101, 379, -0.018),
            (94, 316, -0.024),
            (64, 240, 0),
            (49, 162, 0),
            (63, 89, 0),
            (115, 47, 0),
            (178, 39, 0),
            (245, 57, 0),
            (302, 105, 0),
            (321, 168, 0),
            (303, 222, -0.005),
            (274, 283, -0.028),
            (264, 356, -0.03),
            (277, 430, -0.041),
            (297, 506, -0.052),
            (288, 559, -0.044),
        ],
        cord,
    )
    strand(
        "Vermilion",
        [
            (271, 657, 0),
            (297, 609, 0),
            (309, 550, 0.006),
            (287, 477, 0.018),
            (257, 406, 0.021),
            (258, 338, 0.026),
            (297, 261, 0.036),
            (339, 184, 0.032),
            (332, 127, 0.04),
            (282, 69, 0.049),
            (222, 39, 0.05),
            (162, 30, 0.05),
            (114, 45, 0.054),
            (85, 74, 0.032),
            (69, 109, -0.039),
        ],
        red,
    )
    strand(
        "Silk winding",
        [(69, 109, -0.039), (68, 151, -0.054), (77, 204, -0.062), (97, 259, -0.065)],
        cord,
        red,
    )
    strand(
        "Return",
        [
            (97, 259, -0.065),
            (118, 333, -0.04),
            (110, 412, 0.013),
            (101, 490, 0.034),
            (116, 565, 0.01),
        ],
        red,
    )
    strand(
        "Banded loop",
        [
            (114, 562, 0.01),
            (142, 595, -0.014),
            (185, 613, -0.033),
            (239, 606, -0.045),
            (274, 581, -0.044),
            (291, 552, -0.044),
        ],
        red,
        cord,
    )

    def ferrule(a, b, r1, r2, material):
        axis = b - a
        tube(
            "Binding",
            root,
            [a, a + axis * 0.05, a + axis * 0.12, a + axis * 0.87, a + axis * 0.96, b],
            [r1 * 0.92, r1, r1, r2, r2, r2 * 0.91],
            material,
            24,
        )

    for x, z, dx, dz in [(119, 682, -21, -39), (254, 684, 21, -34)]:
        a, b = path([(x, z, 0), (x + dx, z + dz, 0)])[::12]
        ferrule(a, b, 0.024, 0.045, gold)
        ferrule(a.lerp(b, 0.87), b, 0.045, 0.047, rim)
    for a, b in [
        ((75, 84, -0.029), (68, 115, -0.042)),
        ((104, 533, 0.024), (116, 568, 0.01)),
    ]:
        p, q = path([a, b])[::12]
        ferrule(p, q, 0.036, 0.037, gold)
        for k in range(6):
            ferrule(p.lerp(q, k / 6), p.lerp(q, (k + 0.25) / 6), 0.037, 0.037, rim)
    for a, b, r in [
        ((84, 256, -0.048), (93, 276, -0.048), 0.065),
        ((296, 254, -0.002), (288, 268, -0.002), 0.058),
        ((136, 40, 0.022), (141, 38, 0.022), 0.045),
    ]:
        p, q = path([a, b])[::12]
        ferrule(p, q, r, r, red)
        for k in range(5):
            ferrule(
                p.lerp(q, k / 5), p.lerp(q, (k + 0.45) / 5), r + 0.001, r + 0.001, red
            )

    body = joint("MedallionGroup", root, (0, 0, 0.16))

    # A turned section with an almond outline and circular inner bore.
    def casing(name, parent, profile, material, almond=False):
        rings = []
        for radius, depth in profile:
            row = []
            for i in range(96):
                a = tau * i / 96
                stretch = max(0, (radius - 0.22) / 0.065) if almond else 0
                row.append(
                    (
                        cos(a) * (radius + 0.069 * stretch),
                        depth,
                        sin(a) * radius * (1 - 0.22 * stretch * abs(cos(a)) ** 6),
                    )
                )
            rings.append(row)
        return loft(name, parent, rings, material, closed=True)

    casing(
        "Case",
        body,
        [
            (0.215, 0.054),
            (0.27, 0.045),
            (0.291, 0.024),
            (0.291, -0.038),
            (0.286, -0.055),
            (0.276, -0.067),
            (0.241, -0.07),
            (0.220, -0.062),
            (0.214, -0.048),
        ],
        gold,
        True,
    )
    casing(
        "Outer rolled edge",
        body,
        [(0.283, -0.061), (0.287, -0.056), (0.29, -0.049), (0.284, -0.048)],
        bronze,
        True,
    )
    casing(
        "Rehaut",
        body,
        [(0.213, -0.064), (0.222, -0.065), (0.23, -0.06), (0.221, -0.044)],
        rim,
    )
    casing(
        "Shadow well",
        body,
        [(0.112, 0.056), (0.217, 0.056), (0.218, -0.052), (0.112, -0.05)],
        bronze,
    )
    for r in (0.146, 0.182, 0.203):
        casing(
            "Stepped rim",
            body,
            [(r, -0.051), (r + 0.004, -0.066), (r + 0.017, -0.064), (r + 0.014, -0.05)],
            bronze,
        )

    # Small chased marks follow the four individual glyphs on the bezel.
    def local(x, z, d):
        return ((x - 179) * unit, d, (773 - z) * unit)

    # These coordinates use the 320 x 290 bezel crop starting at (340, 655).
    marks = [
        [(38, 128), (41, 122), (48, 121), (53, 113), (61, 107)],
        [(43, 114), (47, 118), (52, 121), (58, 121), (57, 118)],
        [(45, 129), (46, 124), (48, 123), (49, 131), (51, 126), (54, 124)],
        [(42, 168), (37, 164), (37, 158), (42, 157), (45, 163), (42, 162)],
        [(45, 159), (50, 155), (50, 164), (47, 171)],
        [(268, 113), (273, 117), (277, 126), (282, 131)],
        [(264, 118), (271, 120), (277, 125), (285, 126)],
        [(271, 134), (265, 127), (268, 126), (273, 129)],
        [(261, 166), (269, 172), (278, 172), (282, 167), (279, 165), (277, 169)],
        [(273, 184), (268, 183), (270, 179), (265, 180), (260, 186)],
        [(263, 177), (268, 172), (270, 163)],
    ]
    for mark in marks:
        stroke = spline([local(x + 17, z + 623, -0.0695) for x, z in mark], 5)
        radii = [
            0.0014 + 0.00185 * math.sin(math.pi * i / (len(stroke) - 1)) ** 0.6
            for i in range(len(stroke))
        ]
        tube("Engraving", body, stroke, radii, ink, 8)
    for a in [0, 24, 50, 62, 110, 125, 150, 176, 205, 237, 263, 293, 314, 336]:
        angle = math.radians(a)
        tube(
            "Case division",
            body,
            [
                (cos(angle) * r, d, sin(angle) * h)
                for r, d, h in [
                    (0.234, -0.071, 0.225),
                    (0.307, -0.07, 0.268),
                    (0.355, -0.062, 0.282),
                ]
            ],
            0.0034,
            bronze,
        )
    outer = joint("IrisRingOuter", body, (0, -0.073, 0))
    inner = joint("IrisRingInner", body, (0, -0.08, 0))
    for parent, coords in [
        (outer, [(190, 691), (180, 725), (148, 766), (104, 800)]),
        (inner, [(127, 707), (142, 748), (178, 789), (219, 831)]),
        (outer, [(261, 767), (225, 772), (170, 801), (129, 837)]),
        (inner, [(98, 767), (128, 777), (162, 805), (181, 854)]),
    ]:
        line = spline([local(x, z, 0) for x, z in coords], 16)
        points, widths = [], []
        for i, p in enumerate(line):
            t = i / (len(line) - 1)
            p.y = -(0.117 if parent == inner else 0.096) * (
                1 - min(1, (p.length / 0.245) ** 2)
            )
            points.append(p)
            widths.append(0.006 + 0.013 * abs(2 * t - 1) ** 2)
        tube("Pierced bridge", parent, points, widths, rim, 12)

    # A soft polished crown with a darker girdle around its edge.
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.128)
    core = bpy.context.object
    core.name = "TimeStoneCore"
    core.parent = body
    core.location.y = -0.061
    for v in core.data.vertices:
        v.co.y *= 0.63
    for i, (color, power) in enumerate(
        [
            ((0.009, 0.31, 0.036), 0.85),
            ((0.015, 0.44, 0.052), 0.84),
            ((0.036, 0.46, 0.093), 1.15),
            ((0.005, 0.145, 0.015), 0.7),
        ]
    ):
        name = "TimeStoneEmerald" if i == 0 else f"Facet{i}"
        core.data.materials.append(
            make_mat(name, color, 0.14, 0.13, 0.75, color, power)
        )
    for f in core.data.polygons:
        f.use_smooth = True
        f.material_index = (
            3
            if f.center.y > -0.044
            else 0
            if f.center.y > -0.057
            else 1
            if f.center.y > -0.076
            else 2
        )
    shine = make_mat(
        "Caustic", (0.38, 1, 0.42), emission=(0.38, 1, 0.42), emission_strength=2.1
    )
    for arc in [
        [(141, 760), (172, 765), (225, 767)],
        [(207, 733), (189, 751), (179, 792), (155, 811)],
        [(167, 725), (191, 746)],
        [(146, 799), (207, 785)],
    ]:
        tube(
            "Luminous vein",
            body,
            spline([local(x, z, -0.145) for x, z in arc], 8),
            0.009,
            shine,
        )
    return root


def export_glb():
    OUT_GLB.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(OUT_GLB),
        export_format="GLB",
        export_materials="EXPORT",
        export_yup=True,
    )
    print(f"Exported {OUT_GLB} ({OUT_GLB.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    import sys

    sys.path.insert(0, str(Path(__file__).parent))
    from studio import finish, render

    clear_scene()
    root = build_timestone()
    finish()
    export_glb()
    render(root, OUT_PREVIEW)
