"""
Blender Python script to sculpt a sleek, studio-grade stylized miniature 3D DeLorean DMC-12
matching public/images/vehicles/delorean.png and export public/models/delorean.glb.

Key visual fidelity features:
  - True linear RGB satin brushed stainless steel, dark charcoal bumpers/tires, glossy tinted glass
  - Sleek tapered wedge nose, flush sloped windshield with slender A-pillars, fastback louvers
  - Articulated LeftDoorPivot & RightDoorPivot swinging UPWARD like genuine gull-wings (individual lift stops)
  - Multi-spoke turbine alloy wheels & cozy visible leather bucket seats + steering wheel inside
"""

import math
from pathlib import Path

import bpy

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
TEX_DIR = Path(__file__).resolve().parent / "textures"
OUT_GLB = ROOT_DIR / "public" / "models" / "delorean.glb"
OUT_PREVIEW = Path("/tmp/preview_delorean.png")


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(
    name,
    color,
    roughness=0.35,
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
        bsdf.inputs["Coat Roughness"].default_value = 0.16
    if emission is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def make_textured_mat(name, tex_path, roughness=0.40, metallic=0.18):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex_node = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(str(tex_path))
    img.pack()
    tex_node.image = img
    nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


def add_lofted_section(name, slices, mat, bevel_width=0.022, segments=3, parent=None):
    from craft import loft

    loops = []
    for y, w, t, base, top in slices:
        # Rounded fender shoulders and a continuous crown over the bonnet.
        half = [
            (w - 0.054, base),
            (w - 0.019, base + 0.027),
            (w - 0.006, base + 0.062),
            (w, base + 0.122),
            (t + 0.027, top - 0.064),
            (t + 0.018, top - 0.031),
            (t, top - 0.009),
            (t - 0.038, top),
            (t - 0.095, top + 0.003),
        ]
        loops.append(
            [(x, y, z) for x, z in half] + [(-x, y, z) for x, z in reversed(half)]
        )
    return loft(name, parent, loops, mat, bevel_width)


def add_box(
    name, size, location, mat, bevel=0.014, segments=3, rot=(0, 0, 0), parent=None
):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        bev = obj.modifiers.new("Bevel", "BEVEL")
        bev.width = bevel
        bev.segments = segments
        bev.limit_method = "ANGLE"
        bpy.ops.object.modifier_apply(modifier=bev.name)
    bpy.ops.object.shade_smooth()
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def build_turbine_wheel(name, location, side_sign, mat_tire, mat_rim, mat_hub, parent):
    wheel = bpy.data.objects.new(name, None)
    wheel.location = location
    wheel.parent = parent
    bpy.context.scene.collection.objects.link(wheel)

    bpy.ops.mesh.primitive_cylinder_add(
        vertices=64,
        radius=0.24,
        depth=0.17,
        location=(0, 0, 0),
        rotation=(0, math.pi / 2, 0),
    )
    tire = bpy.context.active_object
    tire.name = f"{name}_Tire"
    bev = tire.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.046
    bev.segments = 6
    bpy.ops.object.modifier_apply(modifier=bev.name)
    bpy.ops.object.shade_smooth()
    tire.data.materials.append(mat_tire)
    tire.parent = wheel

    bpy.ops.mesh.primitive_cylinder_add(
        vertices=64,
        radius=0.14,
        depth=0.178,
        location=(0, 0, 0),
        rotation=(0, math.pi / 2, 0),
    )
    rim = bpy.context.active_object
    rim.name = f"{name}_Rim"
    bpy.ops.object.shade_smooth()
    rim.data.materials.append(bpy.data.materials["DeloreanBumper"])
    rim.parent = wheel

    outer_x = side_sign * 0.089
    for i in range(28):
        ang = (i / 28.0) * math.pi * 2
        sy = math.cos(ang) * 0.082
        sz = math.sin(ang) * 0.082
        add_box(
            f"{name}_Spoke_{i}",
            (0.009, 0.095, 0.011),
            (outer_x, sy, sz),
            mat_rim,
            bevel=0.003,
            segments=2,
            rot=(ang, 0, 0),
            parent=wheel,
        )

    bpy.ops.mesh.primitive_cylinder_add(
        vertices=18,
        radius=0.061,
        depth=0.024,
        location=(outer_x + side_sign * 0.004, 0, 0),
        rotation=(0, math.pi / 2, 0),
    )
    cap = bpy.context.active_object
    cap.name = f"{name}_Cap"
    bpy.ops.object.shade_smooth()
    cap.data.materials.append(mat_hub)
    cap.parent = wheel

    for radius, thickness, material in [
        (0.136, 0.011, mat_rim),
        (0.162, 0.003, mat_tire),
        (0.061, 0.002, mat_rim),
    ]:
        bpy.ops.mesh.primitive_torus_add(
            major_radius=radius,
            minor_radius=thickness,
            minor_segments=8,
            location=(outer_x, 0, 0),
            rotation=(0, math.pi / 2, 0),
        )
        ring = bpy.context.object
        ring.parent = wheel
        ring.data.materials.append(material)
        bpy.ops.object.shade_smooth()
    # Wheel center, five inset lug seats and twin tread grooves.
    from craft import tube

    for index in range(5):
        angle = math.tau * index / 5
        y, z = 0.039 * math.cos(angle), 0.039 * math.sin(angle)
        tube(
            name + "Lug",
            wheel,
            [(side_sign * x, y, z) for x in (0.103, 0.106)],
            0.007,
            mat_tire,
        )
    tube(
        name + "Hub",
        wheel,
        [(side_sign * x, 0, 0) for x in (0.103, 0.107, 0.109)],
        [0.023, 0.021, 0.019],
        mat_rim,
        24,
    )
    for x in (-0.029, 0.003, 0.033):
        tube(
            name + "Tread",
            wheel,
            [
                (
                    x,
                    0.237 * math.cos(math.tau * i / 64),
                    0.237 * math.sin(math.tau * i / 64),
                )
                for i in range(65)
            ],
            0.0022,
            mat_tire,
            6,
        )
    # Keep the turbine vanes as a single rotating submesh.
    bpy.ops.object.select_all(action="DESELECT")
    for spoke in wheel.children:
        if spoke.name.startswith(name + "_Spoke"):
            spoke.select_set(True)
            bpy.context.view_layer.objects.active = spoke
    bpy.ops.object.join()
    bpy.context.object.name = name + "_Turbine"
    return wheel


def build_curved_door_shell(name, s, mat_body, mat_trim, mat_glass, parent):
    from craft import loft, spline

    # Section through the roof fold and the convex outer skin, in hinge space.
    def skin(label, section, start, end, thickness):
        stations = spline([(x, z, 0) for x, z in section], 5)
        rings = []
        for i, (x, z, _) in enumerate(stations):
            tangent = (
                stations[min(i + 1, len(stations) - 1)] - stations[max(0, i - 1)]
            ).normalized()
            dx, dz = tangent.y * thickness, -tangent.x * thickness
            y0, y1 = start(z), end(z)
            # Crown the outer skin longitudinally. Roll the very end of
            # the wing into a continuous soft radius at the door corners.
            ring = []
            for face in (0, 1):
                for j in range(15) if not face else reversed(range(15)):
                    u = j / 14
                    v = abs(2 * u - 1)
                    crown = (0.014 if label == "Skin" else 0.009) * (1 - v * v)
                    tip = max(0, (-z - 0.49) / 0.1)
                    ring.append(
                        (
                            s * (x + face * dx + crown),
                            y0 + (y1 - y0) * u,
                            z + face * dz + 0.009 * v**6 * tip**2,
                        )
                    )
            rings.append(ring)
        return loft(name + label, parent, rings, mat_body, 0.007)

    skin(
        "Roof",
        [
            (0, 0.02),
            (0.085, 0.006),
            (0.157, -0.01),
            (0.208, -0.018),
            (0.242, -0.024),
            (0.269, -0.047),
        ],
        lambda z: -0.143 + min(z, 0),
        lambda z: 0.324,
        0.026,
    )
    skin(
        "Skin",
        [
            (0.359, -0.25),
            (0.38, -0.289),
            (0.405, -0.342),
            (0.419, -0.395),
            (0.414, -0.478),
            (0.383, -0.555),
            (0.304, -0.673),
        ],
        lambda z: -0.372 + 0.018 * ((z + 0.317) / 0.26) ** 2,
        lambda z: 0.314 - 0.036 * ((z + 0.31) / 0.25) ** 2,
        0.027,
    )

    # Rolled window channel. Its section steps down into an actual opening.
    def surround(inset, offset):
        loop = []
        for j, (sy, sz) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
            for i in range(7):
                angle = (j + i / 6) * math.pi / 2
                r = 0.022
                z = -0.148 + sz * (0.116 - inset - r) + r * math.sin(angle)
                y = (
                    0.324 - inset - r if sy > 0 else -0.14 + 0.92 * z + inset + r
                ) + r * math.cos(angle)
                loop.append((s * (0.25 - 0.43 * z + offset), y, z))
        return loop

    loft(
        name + "Pillar",
        parent,
        [
            surround(0, -0.024),
            surround(0, -0.004),
            surround(0.007, 0.002),
            surround(0.028, 0.002),
            surround(0.034, -0.004),
            surround(0.034, -0.024),
        ],
        mat_body,
        closed=True,
    )
    loft(
        name + "Gasket",
        parent,
        [
            surround(0.033, -0.019),
            surround(0.033, -0.005),
            surround(0.044, -0.008),
            surround(0.044, -0.019),
        ],
        mat_trim,
        closed=True,
    )
    loft(
        name + "Pane",
        parent,
        [surround(0.042, -0.016), surround(0.042, -0.011)],
        mat_glass,
    )
    # An inset reveal returns around the inner face of the glass.
    loft(
        name + "Inside trim",
        parent,
        [
            surround(0.024, -0.022),
            surround(0.025, -0.032),
            surround(0.042, -0.029),
            surround(0.042, -0.015),
        ],
        mat_trim,
        closed=True,
    )


def build_gullwing_door(
    name, side_sign, mat_body, mat_trim, mat_glass, mat_dark, parent
):
    """
    Build ONE cohesive, smoothly curved gull-wing door pivoted cleanly at the roof spine hinge
    (X = side_sign * 0.156, Z = 0.841).
    Rotation around Y axis:
      - open_angle = -side_sign * lift angle for the illustrated pose
      - closed_angle = 0 seals flush with the roof, windshield pillar, hood, and side sill!
    """
    s = side_sign
    pivot = bpy.data.objects.new(name, None)
    pivot.location = (s * 0.156, 0.031, 0.837)
    pivot.parent = parent
    bpy.context.scene.collection.objects.link(pivot)

    # 1. Continuous sculpted curved door body shell (roof -> window pillar -> lower skin)
    build_curved_door_shell(name, s, mat_body, mat_trim, mat_glass, pivot)

    # 3. Cozy matte dark interior door card on the underside of the gull-wing (visible when open!)
    add_box(
        f"{name}_InnerCard",
        (0.132, 0.46, 0.274),
        (s * 0.283, 0.013, -0.43),
        mat_dark,
        bevel=0.061,
        segments=5,
        parent=pivot,
    )

    add_box(
        name + "_Liner",
        (0.209, 0.386, 0.036),
        (s * 0.121, 0.091, -0.039),
        mat_body,
        bevel=0.015,
        segments=4,
        rot=(0, s * 0.156, 0),
        parent=pivot,
    )
    add_box(
        name + "_Armrest",
        (0.063, 0.302, 0.044),
        (s * 0.24, 0.02, -0.391),
        mat_trim,
        bevel=0.026,
        segments=5,
        parent=pivot,
    )
    # Tapered mirror cap with a gasket at the foot.
    from craft import loft

    # The folded lower return encloses the upholstered pad and latch.
    sections = []
    for z, x, depth, start, end in [
        (-0.294, 0.373, 0.036, -0.324, 0.287),
        (-0.356, 0.401, 0.099, -0.335, 0.288),
        (-0.455, 0.406, 0.131, -0.331, 0.284),
        (-0.545, 0.376, 0.113, -0.318, 0.264),
        (-0.622, 0.327, 0.046, -0.288, 0.231),
    ]:
        sections.append(
            [
                (s * x, start, z),
                (s * x, end, z),
                (s * (x - depth), end, z),
                (s * (x - depth), start, z),
            ]
        )
    loft(name + "_Return", pivot, sections, mat_body, 0.016)
    from craft import tube

    tube(
        name + "_Latch",
        pivot,
        [(s * 0.329, y, -0.521) for y in (-0.32, -0.327)],
        0.013,
        mat_trim,
    )
    profile = []
    for x, y, z, w, h in [
        (0.354, -0.247, -0.259, 0.063, 0.044),
        (0.382, -0.244, -0.264, 0.067, 0.048),
        (0.494, -0.223, -0.315, 0.052, 0.036),
        (0.514, -0.222, -0.314, 0.035, 0.025),
    ]:
        profile.append(
            [
                (
                    s * x,
                    y + dy * w,
                    z + dz * h + (0.045 * (x - 0.44) / 0.09 if s < 0 else -0.033),
                )
                for dy, dz in [
                    (-1, -0.6),
                    (-0.72, -1),
                    (0.72, -1),
                    (1, -0.6),
                    (1, 0.65),
                    (0.7, 1),
                    (-0.7, 1),
                    (-1, 0.65),
                ]
            ]
        )
    loft(name + "_Mirror", pivot, profile, mat_trim, 0.015)

    # Export in iconic OPEN gull-wing pose matching delorean.png!
    # The near and far lifts in the illustration have different stops.
    pivot.rotation_euler = (0, -s * math.radians(86 if s < 0 else 89), 0)
    return pivot


def build_delorean():
    # True linear RGB PBR materials matching delorean.png's warm satin brushed stainless steel!
    mat_body = make_mat(
        "DeloreanSteel",
        (0.304, 0.263, 0.232),
        roughness=0.444,
        metallic=0.29,
        coat=0.16,
    )
    mat_bumper = make_mat(
        "DeloreanBumper", (0.042, 0.032, 0.025), roughness=0.50, metallic=0.10
    )
    mat_dark = make_mat(
        "DeloreanInterior", (0.024, 0.02, 0.018), roughness=0.68, metallic=0.04
    )
    mat_seat = make_mat(
        "DeloreanLeather", (0.102, 0.087, 0.084), roughness=0.54, metallic=0.06
    )
    mat_tire = make_mat(
        "DeloreanTire", (0.028, 0.019, 0.014), roughness=0.80, metallic=0.02
    )
    mat_rim = make_mat(
        "DeloreanRim", (0.25, 0.203, 0.176), roughness=0.51, metallic=0.28
    )
    mat_hub = make_mat(
        "DeloreanHub", (0.25, 0.199, 0.165), roughness=0.43, metallic=0.37
    )
    mat_glass = make_mat(
        "DeloreanGlass", (0.05, 0.035, 0.028), roughness=0.26, metallic=0.18, coat=0.38
    )
    mat_headlight = make_mat(
        "DeloreanHeadlight",
        (0.48, 0.454, 0.41),
        roughness=0.12,
        emission=(1.0, 0.94, 0.78),
        emission_strength=0.12,
    )
    mat_amber = make_mat(
        "DeloreanAmber",
        (0.295, 0.066, 0.017),
        roughness=0.22,
        emission=(1.0, 0.32, 0.02),
        emission_strength=0.06,
    )
    mat_tail = make_mat(
        "DeloreanTaillight",
        (0.72, 0.035, 0.02),
        roughness=0.20,
        emission=(0.95, 0.06, 0.02),
        emission_strength=1.1,
    )
    mat_grille = make_textured_mat(
        "DeloreanGrille", TEX_DIR / "delorean_grille.png", roughness=0.63, metallic=0.08
    )

    root = bpy.data.objects.new("DeloreanRoot", None)
    bpy.context.scene.collection.objects.link(root)

    # 1. Lower dark underbody floorpan
    add_box(
        "ChassisFloor",
        (0.94, 2.08, 0.11),
        (0, 0.02, 0.192),
        mat_bumper,
        bevel=0.022,
        segments=3,
        parent=root,
    )

    # 2. Sleek tapered lofted Front Hood & Fenders (Y: -1.16 -> -0.34)
    hood_slices = [
        (-1.205, 0.498, 0.455, 0.254, 0.468),
        (-1.172, 0.524, 0.477, 0.22, 0.485),
        (-1.07, 0.54, 0.492, 0.202, 0.507),
        (-0.82, 0.547, 0.497, 0.192, 0.549),
        (-0.57, 0.548, 0.488, 0.19, 0.59),
        (-0.34, 0.538, 0.48, 0.182, 0.593),
    ]
    add_lofted_section(
        "FrontHood", hood_slices, mat_body, bevel_width=0.015, parent=root
    )
    add_box(
        "FrontBumper",
        (1.044, 0.129, 0.098),
        (0, -1.16, 0.292),
        mat_bumper,
        0.027,
        5,
        parent=root,
    )
    add_box(
        "Lip", (1.007, 0.12, 0.028), (0, -1.157, 0.244), mat_body, 0.012, 4, parent=root
    )
    add_box(
        "FrontSplitter",
        (0.879, 0.224, 0.034),
        (0, -1.027, 0.163),
        mat_dark,
        0.024,
        4,
        parent=root,
    )

    for side in (-1, 1):
        add_box(
            "Splitter return",
            (0.11, 0.157, 0.106),
            (side * 0.38, -1.055, 0.206),
            mat_bumper,
            0.038,
            5,
            parent=root,
        )
    add_box(
        "Air intake",
        (0.843, 0.217, 0.11),
        (0, -1.01, 0.2),
        mat_dark,
        0.022,
        4,
        parent=root,
    )
    add_box(
        "Grille bezel",
        (0.444, 0.026, 0.102),
        (0, -1.214, 0.401),
        mat_bumper,
        0.009,
        parent=root,
    )
    for side in (-1, 1):
        add_box(
            "Indicator recess",
            (0.148, 0.024, 0.057),
            (side * 0.324, -1.223, 0.295),
            mat_dark,
            0.007,
            parent=root,
        )
    # Center DMC grille plate + Quad rectangular headlights + Amber signals
    bpy.ops.mesh.primitive_plane_add(
        size=1.0, location=(0, -1.23, 0.401), rotation=(math.pi / 2, 0, 0)
    )
    grille = bpy.context.active_object
    grille.name = "DMCGrille"
    grille.scale = (0.433, 0.089, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    grille.data.materials.append(mat_grille)
    grille.parent = root

    for idx, hx in enumerate([-0.38, -0.266, 0.266, 0.38]):
        add_box(
            f"Headlight_{idx}",
            (0.101, 0.021, 0.069),
            (hx, -1.213, 0.403),
            mat_headlight,
            bevel=0.008,
            segments=2,
            parent=root,
        )
    for sx in (-1, 1):
        add_box(
            f"TurnSignal_{sx}",
            (0.093, 0.028, 0.036),
            (sx * 0.324, -1.225, 0.295),
            mat_amber,
            bevel=0.006,
            segments=2,
            parent=root,
        )
        add_box(
            f"SideMarkerFront_{sx}",
            (0.022, 0.128, 0.031),
            (sx * 0.534, -1.068, 0.339),
            mat_amber,
            bevel=0.005,
            segments=2,
            parent=root,
        )

    # 3. Sleek tapered Fastback Rear Quarter Body (Y: +0.36 -> +1.14)
    rear_slices = [
        (0.36, 0.535, 0.36, 0.224, 0.854),
        (0.50, 0.548, 0.39, 0.224, 0.848),
        (0.66, 0.551, 0.422, 0.227, 0.816),
        (0.89, 0.54, 0.448, 0.235, 0.718),
        (1.054, 0.515, 0.451, 0.239, 0.603),
        (1.13, 0.489, 0.446, 0.24, 0.495),
    ]
    add_lofted_section(
        "RearFastback", rear_slices, mat_body, bevel_width=0.015, parent=root
    )
    from craft import loft, spline, tube

    for side in (-1, 1):
        # Tapered rear quarter light and rolled door seals.
        glass = [
            (0.427, 0.464, 0.792),
            (0.432, 0.483, 0.794),
            (0.455, 0.553, 0.774),
            (0.474, 0.686, 0.735),
            (0.483, 0.78, 0.691),
            (0.485, 0.793, 0.664),
            (0.486, 0.775, 0.649),
            (0.482, 0.568, 0.625),
            (0.478, 0.543, 0.637),
        ]
        loft(
            "QuarterLight",
            root,
            [[(side * (x + d), y, z) for x, y, z in glass] for d in (-0.026, 0.005)],
            mat_glass,
            0.008,
        )
        jamb = spline(
            [
                (side * x, y, z)
                for x, y, z in [
                    (0.11, 0.355, 0.827),
                    (0.335, 0.355, 0.806),
                    (0.391, 0.356, 0.76),
                    (0.477, 0.34, 0.573),
                    (0.445, 0.301, 0.453),
                    (0.415, 0.289, 0.308),
                    (0.398, 0.22, 0.282),
                    (0.398, -0.31, 0.282),
                ]
            ],
            8,
        )
        tube("Door seal", root, jamb, 0.03, mat_dark)
        tube(
            "Pressed return",
            root,
            [(v.x + side * 0.03, v.y + 0.013, v.z) for v in jamb],
            0.017,
            mat_bumper,
        )
        add_box(
            "Rear marker",
            (0.018, 0.093, 0.035),
            (side * 0.517, 1.01, 0.388),
            mat_amber,
            0.008,
            parent=root,
        )

        # Trim the quarter light in a narrow soft gasket.
        tube(
            "Quarter gasket",
            root,
            [(side * (x + 0.005), y, z) for x, y, z in glass + [glass[0]]],
            0.006,
            mat_bumper,
            12,
        )
    # Each blade stands proud of the curved hatch. The trailing edges pick up
    # the overhead softbox in sequence as the camera rounds the rear quarter.
    graphite = make_mat("Graphite", (0.021, 0.024, 0.032), 0.34, 0.36)
    for i, (y, z) in enumerate(
        [
            (0.481, 0.87),
            (0.58, 0.86),
            (0.68, 0.835),
            (0.78, 0.796),
            (0.88, 0.75),
            (0.98, 0.69),
            (1.066, 0.626),
        ]
    ):
        add_box(
            "Hatch blade",
            (0.647 + i * 0.023, 0.139, 0.033),
            (0, y, z),
            graphite,
            bevel=0.011,
            rot=(-i * 0.057, 0, 0),
            parent=root,
        )
        add_box(
            "Hatch underlay",
            (0.629 + i * 0.023, 0.12, 0.069),
            (0, y, z - 0.04),
            mat_dark,
            bevel=0.012,
            rot=(-i * 0.075, 0, 0),
            parent=root,
        )
    add_box("Lip", (0.9, 0.074, 0.045), (0, 1.123, 0.57), graphite, parent=root)
    # Interior bulkhead behind the bucket seats.
    loft(
        "Cabin lining",
        root,
        [
            [
                (x, y, z)
                for x, z in [
                    (-0.415, 0.264),
                    (0.415, 0.264),
                    (0.455, 0.56),
                    (0.346, 0.804),
                    (-0.346, 0.804),
                    (-0.455, 0.56),
                ]
            ]
            for y in (0.302, 0.364)
        ],
        mat_dark,
        0.019,
    )

    add_box(
        "RearBumper",
        (0.978, 0.122, 0.121),
        (0, 1.112, 0.283),
        mat_bumper,
        bevel=0.035,
        segments=5,
        parent=root,
    )
    add_box(
        "RearFascia",
        (0.962, 0.085, 0.199),
        (0, 1.125, 0.444),
        graphite,
        bevel=0.024,
        segments=4,
        parent=root,
    )
    add_box("Plate surround", (0.239, 0.018, 0.123), (0, 1.171, 0.443), mat_bumper, parent=root)
    enamel = make_mat("Enamel", (0.85, 0.8, 0.68), 0.3)
    add_box("Plate", (0.215, 0.015, 0.097), (0, 1.181, 0.443), enamel, parent=root)
    bpy.ops.object.text_add(location=(0, 1.19, 0.443), rotation=(math.pi / 2, 0, math.pi))
    text = bpy.context.object
    text.data.body = "OUTATIME"
    text.data.align_x = text.data.align_y = "CENTER"
    text.data.extrude = 0.001
    text.scale = (0.036, 0.056, 0.05)
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.transform_apply(scale=True)
    text.data.materials.append(graphite)
    text.parent = root
    for side in (-1, 1):
        for i in range(5):
            for j in range(2):
                lens = mat_tail if j or i in (1, 2, 3) else mat_amber if i else enamel
                add_box(
                    "Lens",
                    (0.055, 0.018, 0.051),
                    (side * (0.166 + i * 0.064), 1.17, 0.414 + j * 0.063),
                    lens,
                    bevel=0.006,
                    parent=root,
                )
        add_box(
            "Tailpipe rim",
            (0.123, 0.115, 0.059),
            (side * 0.353, 1.104, 0.211),
            mat_body,
            parent=root,
        )
        add_box(
            "Exhaust", (0.102, 0.012, 0.039), (side * 0.353, 1.161, 0.211), mat_dark, parent=root
        )
    # 4. Sleek Flush Sloped Windshield & Central Roof Spine
    # Connects hood top (-0.36, 0.57) cleanly up to roof front (-0.06, 0.84) with zero protruding blocks!
    add_box(
        "RoofSpine",
        (0.318, 0.493, 0.044),
        (0, 0.156, 0.84),
        mat_body,
        bevel=0.014,
        segments=3,
        parent=root,
    )

    # Open frame with a separate smoke-tinted single pane.
    def screen(inset, offset):
        points = []
        for i, (sx, sz) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
            for k in range(7):
                a = (i + k / 6) * math.pi / 2
                z = 0.712 + sz * (0.131 - inset - 0.047) + 0.047 * math.sin(a)
                x = sx * (
                    0.472 - 0.56 * (z - 0.696) - inset - 0.048
                ) + 0.048 * math.cos(a)
                points.append((x, -0.282 + 1.57 * (z - 0.696) + offset, z))
        return points

    loft(
        "Windshield surround",
        root,
        [
            screen(0, 0.018),
            screen(0, 0),
            screen(0.009, -0.008),
            screen(0.026, -0.008),
            screen(0.032, 0),
            screen(0.032, 0.018),
        ],
        mat_body,
        closed=True,
    )
    loft(
        "Gasket",
        root,
        [screen(0.03, 0.015), screen(0.03, 0), screen(0.049, 0), screen(0.049, 0.015)],
        mat_dark,
        closed=True,
    )
    pane = make_mat("Smoked glass", (0.155, 0.152, 0.149), roughness=0.23, coat=0.22)
    pane.node_tree.nodes.get("Principled BSDF").inputs["Alpha"].default_value = 0.176
    pane.surface_render_method = "BLENDED"
    from craft import mesh

    boundary = screen(0.038, 0.009)
    mesh("Windshield", root, boundary, [tuple(range(len(boundary)))], pane)
    for x in (-0.19, 0.172):
        add_box(
            "Wiper",
            (0.32, 0.019, 0.014),
            (x, -0.419, 0.62),
            mat_dark,
            0.005,
            rot=(0, 0, -0.081),
            parent=root,
        )

    # Side sill rocker skirts under doors
    for sx in (-1, 1):
        add_box(
            f"SideSill_{sx}",
            (0.112, 0.79, 0.084),
            (sx * 0.448, 0.02, 0.186),
            mat_bumper,
            bevel=0.02,
            segments=3,
            parent=root,
        )

    # 5. Cozy Detailed Interior Cabin
    add_box(
        "Dashboard",
        (0.84, 0.28, 0.162),
        (0, -0.24, 0.49),
        mat_dark,
        bevel=0.022,
        segments=3,
        parent=root,
    )
    add_box(
        "CenterConsole",
        (0.16, 0.70, 0.14),
        (0, 0.04, 0.32),
        mat_dark,
        bevel=0.018,
        segments=3,
        parent=root,
    )

    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.094,
        minor_radius=0.014,
        major_segments=22,
        minor_segments=10,
        location=(0.207, -0.165, 0.566),
        rotation=(math.radians(68), 0, 0),
    )
    sw = bpy.context.active_object
    sw.name = "SteeringWheel"
    bpy.ops.object.shade_smooth()
    sw.data.materials.append(mat_dark)
    sw.parent = root
    add_box(
        "Wheel hub",
        (0.105, 0.038, 0.062),
        (0.202, -0.14, 0.574),
        mat_seat,
        0.018,
        parent=root,
    )
    add_box(
        "Instrument binnacle",
        (0.313, 0.165, 0.096),
        (0.19, -0.244, 0.556),
        mat_dark,
        0.042,
        5,
        parent=root,
    )

    for sx in (-1, 1):
        add_box(
            f"SeatBase_{sx}",
            (0.28, 0.32, 0.09),
            (sx * 0.22, 0.04, 0.30),
            mat_seat,
            bevel=0.024,
            segments=3,
            parent=root,
        )
        add_box(
            f"SeatBack_{sx}",
            (0.292, 0.149, 0.35),
            (sx * 0.22, 0.18, 0.48),
            mat_seat,
            bevel=0.058,
            segments=6,
            rot=(math.radians(-14), 0, 0),
            parent=root,
        )
        add_box(
            f"Headrest_{sx}",
            (0.205, 0.126, 0.134),
            (sx * 0.22, 0.225, 0.693),
            mat_seat,
            bevel=0.048,
            segments=6,
            parent=root,
        )

        for edge in (-1, 1):
            add_box(
                "Seat bolster",
                (0.073, 0.164, 0.308),
                (sx * 0.22 + edge * 0.112, 0.095, 0.489),
                mat_seat,
                0.032,
                5,
                rot=(-0.24, 0, 0),
                parent=root,
            )
        for z in (0.435, 0.49, 0.545):
            add_box(
                "Seat pleat",
                (0.167, 0.02, 0.051),
                (sx * 0.22, 0.11 + (z - 0.49) * 0.24, z),
                mat_seat,
                0.009,
                3,
                rot=(-0.24, 0, 0),
                parent=root,
            )

    # 6. Articulated Gull-Wing Doors (OPEN UPWARD like delorean.png!)
    build_gullwing_door(
        "LeftDoorPivot", -1, mat_body, mat_bumper, mat_glass, mat_dark, root
    )
    build_gullwing_door(
        "RightDoorPivot", 1, mat_body, mat_bumper, mat_glass, mat_dark, root
    )

    # Machine the wheel wells through the fenders and floor pan.
    for y, part in [(-0.765, "FrontHood"), (0.673, "RearFastback")]:
        for side in (-1, 1):
            bpy.ops.mesh.primitive_cylinder_add(
                vertices=64,
                radius=0.268,
                depth=0.4,
                location=(0.54 * side, y, 0.216),
                rotation=(0, math.pi / 2, 0),
            )
            tool = bpy.context.object
            for name in (part, "ChassisFloor"):
                panel = bpy.data.objects[name]
                bpy.context.view_layer.objects.active = panel
                cut = panel.modifiers.new("Wheel well", "BOOLEAN")
                cut.operation = "DIFFERENCE"
                cut.object = tool
                bpy.ops.object.modifier_apply(modifier=cut.name)
            bpy.data.objects.remove(tool, do_unlink=True)
            for sign in (-1, 1):
                if (y < 0 and sign < 0) or (y > 0 and sign > 0):
                    continue
                add_box(
                    "Moulding",
                    (0.021, 0.109, 0.022),
                    (side * 0.537, y + sign * 0.323, 0.36),
                    mat_bumper,
                    0.006,
                    parent=root,
                )
    add_box(
        "Light recess",
        (0.907, 0.023, 0.095),
        (0, -1.203, 0.402),
        mat_dark,
        0.01,
        parent=root,
    )
    for x in (-0.413, 0.413):
        tube(
            "Bonnet seam",
            root,
            [(x, y, z + 0.0035) for y, _, _, _, z in hood_slices],
            0.0017,
            mat_bumper,
            8,
        )

    # 7. Four Articulated Multi-Spoke Turbine Wheels
    build_turbine_wheel(
        "WheelFL", (-0.454, -0.762, 0.238), -1, mat_tire, mat_rim, mat_hub, root
    )
    build_turbine_wheel(
        "WheelFR", (0.454, -0.762, 0.238), 1, mat_tire, mat_rim, mat_hub, root
    )
    build_turbine_wheel(
        "WheelRL", (-0.45, 0.666, 0.238), -1, mat_tire, mat_rim, mat_hub, root
    )
    build_turbine_wheel(
        "WheelRR", (0.45, 0.666, 0.238), 1, mat_tire, mat_rim, mat_hub, root
    )

    # Fender radii ease into the side panels at the arch.
    for name in ("RearFastback", "FrontHood"):
        panel = bpy.data.objects[name]
        bevel = panel.modifiers.new("Arch fillet", "BEVEL")
        bevel.limit_method = "ANGLE"
        bevel.angle_limit = 0.84
        bevel.width = 0.009
        bevel.segments = 3
        bevel.use_clamp_overlap = True
        bpy.context.view_layer.objects.active = panel
        bpy.ops.object.modifier_apply(modifier=bevel.name)
    # Slightly more generous tire sidewalls and a rising belt line.
    # Keep each wheel circular in its rolling plane.
    for part in root.children:
        if part.name.startswith("Wheel"):
            part.scale = (1, 1.04, 1.04)
            part.location.z -= 0.024
        else:
            part.location.z += 0.008
    root.scale = (1.122, 1, 1)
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
    root = build_delorean()
    finish()
    export_glb()
    render(root, OUT_PREVIEW)
