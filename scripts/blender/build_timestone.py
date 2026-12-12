"""
Blender Python script to sculpt a studio-grade 3D Doctor Strange Eye of Agamotto Time Stone
pendant matching public/images/vehicles/timestone.png and export public/models/timestone.glb
plus a studio preview render.

Named articulated sub-objects for Three.js Design Spell micro-interactions:
  - TimeStoneRoot (cord apex at Z=2.05)
  - MedallionGroup (centered on the golden Eye of Agamotto medallion)
  - IrisRingOuter, IrisRingInner (counter-rotating races)
  - IrisLeaf0 through IrisLeaf3 (hinged gold aperture)
  - TimeStoneCore (luminous emerald cabochon with internal veining)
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
    gold = make_mat("AgamottoGold", (0.53, 0.257, 0.074), 0.39, 0.66, 0.14)
    rim = make_mat("Burnished edges", (0.695, 0.322, 0.082), 0.29, 0.78)
    bronze = make_mat("Aged bronze", (0.212, 0.075, 0.018), 0.42, 0.67)
    ink = make_mat("Chased incisions", (0.076, 0.018, 0.006), 0.5, 0.4)
    cord = make_mat("CordBlack", (0.012, 0.011, 0.014), 0.72)
    red = make_mat("CordRed", (0.382, 0.014, 0.011), 0.61)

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
            # Hand wrapped silk. A shallow spiral seam follows the length,
            # with a rounded cross-section so it catches the rim light.
            from mathutils import Vector

            tube(name, root, points, 0.03, mat, 16)
            path_points = []
            length = 0
            for p, q in pairwise(points):
                t = (q - p).normalized()
                u = t.cross(Vector((0, 1, 0))).normalized()
                w = u.cross(t)
                steps = max(1, round((p - q).length / 0.0038))
                for j in range(steps):
                    a = length * tau / 0.026
                    path_points.append(
                        p.lerp(q, j / steps) + 0.0296 * (u * sin(a) + w * cos(a))
                    )
                    length += (p - q).length / steps
            tube("Overwind", root, path_points, 0.0011, mat, 5)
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

    # Turned bezel. The cheeks of the case grow out of the circular aperture.
    def profile(radius, depth, a, taper=0):
        return (
            cos(a) * (radius + 0.074 * taper),
            depth,
            sin(a) * radius * (1 - 0.22 * taper * abs(cos(a)) ** 4),
        )

    def turned(name, parent, section, mat):
        loft(
            name,
            parent,
            [
                [profile(r, d, tau * i / 128, *t) for i in range(128)]
                for r, d, *t in section
            ],
            mat,
            closed=True,
        )

    def bead(name, parent, r, d, width, mat, taper=0):
        tube(
            name,
            parent,
            [profile(r, d, tau * i / 100, taper) for i in range(101)],
            width,
            mat,
            10,
        )

    turned(
        "Chased case",
        body,
        [
            (0.211, 0.056),
            (0.251, 0.064, 0.83),
            (0.275, 0.041, 1),
            (0.282, 0.012, 1),
            (0.28, -0.032, 1),
            (0.274, -0.047, 0.93),
            (0.245, -0.065, 0.51),
            (0.222, -0.068),
            (0.203, -0.072),
            (0.211, -0.026),
        ],
        gold,
    )
    turned(
        "Shadow well",
        body,
        [(0.087, 0.055), (0.216, 0.055), (0.213, -0.039), (0.092, -0.044)],
        ink,
    )
    bead("Case return", body, 0.276, -0.042, 0.004, bronze, 0.99)
    bead("Edge wire", body, 0.282, -0.031, 0.004, rim, 1)
    bead("Cheek rim", body, 0.225, -0.068, 0.004, bronze, 0.11)
    bead("Brow", body, 0.208, -0.077, 0.013, rim)
    bead("Scribe", body, 0.198, -0.074, 0.003, ink)
    # The bezel is divided into plates. Inset lines follow the slope on
    # each side, and end under the rolled edge.
    for side in (0, math.pi):
        for angle in (0, 32, 52, 67, -29, -46, -66, -83):
            a = side + math.radians(angle)
            tube(
                "Plate joint",
                body,
                [
                    profile(r, d, a, t)
                    for r, d, t in [
                        (0.214, -0.07, 0),
                        (0.222, -0.069, 0),
                        (0.245, -0.066, 0.52),
                        (0.274, -0.048, 0.93),
                        (0.282, -0.032, 1),
                        (0.283, 0.016, 1),
                    ]
                ],
                0.0026,
                bronze,
                8,
            )

    # A fine set of recessed paths on the angled cheeks.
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
    # Project each incision along the crown so it never floats above
    # the metal or disappears under the bevel.
    bpy.context.view_layer.update()
    case = bpy.data.objects["Chased case"]
    for mark in marks:
        stroke = spline(
            [local(x + (21 if x < 100 else 19), z + 625, -0.15) for x, z in mark], 5
        )
        for p in stroke:
            hit, point, _, _ = case.ray_cast(p, (0, 1, 0))
            if hit:
                p.y = point.y - 0.0004
        radii = [
            0.0015 + 0.002 * math.sin(math.pi * i / (len(stroke) - 1)) ** 0.6
            for i in range(len(stroke))
        ]
        tube("Engraving", body, stroke, radii, ink, 8)
    # Two independently rotating races, each with a shadowed step. The
    # broader, polished face of each ring is visible at the reference angle.
    outer = joint("IrisRingOuter", body)
    inner = joint("IrisRingInner", body)
    for r, parent in [(0.136, inner), (0.167, outer), (0.191, outer)]:
        turned(
            "Recessed race",
            parent,
            [
                (r - 0.009, -0.047),
                (r - 0.007, -0.068),
                (r - 0.004, -0.072),
                (r + 0.008, -0.071),
                (r + 0.009, -0.045),
            ],
            bronze,
        )
        bead("Gilt edge", parent, r - 0.006, -0.07, 0.0019, bronze)
    bead("Crown", body, 0.123, -0.072, 0.008, rim)

    # Each curved bridge has an offset chord through the sockets at its
    # ends. The coordinates are in the 440 px macro study of the supplied
    # Eye. Each hinge opens away from the centre, like an iris.
    from mathutils import Vector

    for k, profile_points in enumerate(
        [
            [(234, 104), (224, 155), (195, 202), (147, 247), (112, 268)],
            [(145, 127), (177, 196), (226, 253), (267, 284), (303, 303)],
            [(151, 315), (192, 274), (238, 244), (291, 223), (333, 217)],
            [(101, 212), (139, 226), (179, 259), (204, 294), (218, 335)],
        ]
    ):
        points = spline(
            [((x - 218) * 0.00178, (220 - y) * 0.00178, 0) for x, y in profile_points],
            10,
        )
        u = (points[-1] - points[0]).normalized()
        normal = Vector((-u.y, u.x, 0))
        if normal.dot(points[0]) < 0:
            points.reverse()
            u = -u
        bearing = joint("Socket", body, (points[0].x, -0.086, points[0].y))
        bearing.rotation_euler.y = -math.atan2(u.y, u.x)
        leaf = joint("IrisLeaf" + str(k), bearing)
        rows = []
        for i, point in enumerate(points):
            t = abs(i / 20 - 1)
            local = point - points[0]
            x = local.dot(u)
            height = (0.081 if k % 2 == 0 else 0.06) * (1 - t * t)
            w = 0.0074 + 0.011 * t**3
            z = local.dot(Vector((-u.y, u.x, 0)))
            rows.append(
                [
                    (x, -height + y, z + t2 * w)
                    for y, t2 in [
                        (0.006, -0.92),
                        (0.006, 0.92),
                        (0.003, 1),
                        (-0.002, 0.96),
                        (-0.004, 0.72),
                        (-0.004, -0.72),
                        (-0.002, -0.96),
                        (0.003, -1),
                    ]
                ]
            )
        loft("Iris bridge", leaf, rows, rim)
    # Cut the stone as a low dome. The atlas is sampled in the plane of the
    # girdle, avoiding a UV pole at the centre in the macro shot.
    crystal = make_mat("TimeStoneEmerald", (0.02, 0.22, 0.048), 0.16, 0.12, 0.6)
    nt = crystal.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(str(TEX_DIR / "emerald.png"))
    tex.image.pack()
    for socket in ("Base Color", "Emission Color"):
        nt.links.new(tex.outputs["Color"], bsdf.inputs[socket])
    bsdf.inputs["Emission Strength"].default_value = 0.79
    dome = [
        (0.006, 0.024),
        (0.093, 0.008),
        (0.096, -0.057),
        (0.09, -0.077),
        (0.08, -0.093),
        (0.062, -0.104),
        (0.04, -0.112),
        (0.018, -0.115),
        (0.002, -0.116),
    ]
    core = loft(
        "TimeStoneCore",
        body,
        [[profile(r * 1.29, d, i * tau / 64) for i in range(64)] for r, d in dome],
        crystal,
    )
    uv = core.data.uv_layers.new()
    for loop in core.data.loops:
        x, y, z = core.data.vertices[loop.vertex_index].co
        uv.data[loop.index].uv = (0.5 + x / 0.249, 0.5 + z / 0.249)
    return root


def export_glb():
    from studio import export_model

    export_model(OUT_GLB)


if __name__ == "__main__":
    import sys

    sys.path.insert(0, str(Path(__file__).parent))
    from studio import finish, render

    clear_scene()
    root = build_timestone()
    finish()
    export_glb()
    render(root, OUT_PREVIEW)
