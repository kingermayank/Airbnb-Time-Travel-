"""
Blender Python script to sculpt a studio-grade, toy-like miniature 3D TARDIS
matching public/images/vehicles/tardis.png and export public/models/tardis.glb
plus a studio preview render for visual inspection.

Named sub-objects for Three.js micro-interaction animation:
  - TardisRoot (parent of entire model, base resting cleanly on Z=0)
  - TardisBeaconGlass (emissive roof lantern for warm gold pulsing)
  - TardisWindows (warm golden glowing window panes)
"""

import math
from pathlib import Path

import bpy

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
TEX_DIR = Path(__file__).resolve().parent / "textures"
OUT_GLB = ROOT_DIR / "public" / "models" / "tardis.glb"
OUT_PREVIEW = Path("/tmp/preview_tardis.png")


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_principled_mat(
    name,
    base_color,
    roughness=0.32,
    metallic=0.0,
    coat=0.0,
    emission=None,
    emission_strength=0.0,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = 0.16
    elif "Clearcoat" in bsdf.inputs:
        bsdf.inputs["Clearcoat"].default_value = coat
    if emission is not None:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = (*emission, 1.0)
    return mat


def make_textured_mat(
    name, tex_path, roughness=0.35, metallic=0.0, emission_strength=0.0
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex_node = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(str(tex_path))
    img.pack()
    tex_node.image = img
    bsdf.inputs["Specular IOR Level"].default_value = 0.09
    # The scanned enamel already includes light falloff. Expose the ink
    # through the emission channel to preserve the printed blue under a softbox.
    if name.startswith("TardisSign"):
        bsdf.inputs["Base Color"].default_value = (0.002, 0.004, 0.006, 1)
        bsdf.inputs["Specular IOR Level"].default_value = 0.025
    else:
        nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission_strength > 0 and "Emission Color" in bsdf.inputs:
        nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_beveled_box(
    name, size, location, mat, bevel_width=0.022, segments=3, parent=None
):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (size[0], size[1], size[2])
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel_width > 0:
        bev = obj.modifiers.new(name="Bevel", type="BEVEL")
        bev.width = bevel_width
        bev.segments = segments
        bev.limit_method = "ANGLE"
        bpy.ops.object.modifier_apply(modifier=bev.name)
    bpy.ops.object.shade_smooth()
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def add_plane_decal(name, size, location, rotation, mat, parent=None):
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (size[0], size[1], 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def build_tardis():
    # True linear RGB PBR materials matching tardis.png's rich royal blue, warm golden glow & brass hardware
    mat_blue = make_principled_mat(
        "TardisBlue", (0.044, 0.094, 0.249), roughness=0.39, metallic=0.06, coat=0.25
    )
    mat_blue_dark = make_principled_mat(
        "TardisBlueDark",
        (0.047, 0.09, 0.234),
        roughness=0.34,
        metallic=0.05,
        coat=0.38,
    )
    mat_panel = make_principled_mat(
        "Recessed enamel", (0.041, 0.081, 0.205), roughness=0.46, coat=0.18
    )
    mat_gold = make_principled_mat(
        "TardisGold", (0.78, 0.49, 0.122), roughness=0.22, metallic=0.88, coat=0.28
    )
    mat_window = make_principled_mat(
        "TardisWindowGlow",
        (1.0, 0.68, 0.14),
        roughness=0.14,
        emission=(1.0, 0.596, 0.009),
        emission_strength=3.18,
    )
    mat_beacon = make_principled_mat(
        "TardisBeaconGlow",
        (1.0, 0.74, 0.20),
        roughness=0.10,
        emission=(1.0, 0.603, 0.019),
        emission_strength=3.0,
    )
    mat_sign_front = make_textured_mat(
        "TardisSignFront",
        TEX_DIR / "tardis_sign_front.png",
        roughness=0.64,
        emission_strength=1.27,
    )
    mat_sign_side = make_textured_mat(
        "TardisSignSide",
        TEX_DIR / "tardis_sign_side.png",
        roughness=0.64,
        emission_strength=1.27,
    )
    mat_plaque = make_textured_mat(
        "TardisPlaque",
        TEX_DIR / "tardis_plaque.png",
        roughness=0.46,
        metallic=0.27,
        emission_strength=0.18,
    )

    root = bpy.data.objects.new("TardisRoot", None)
    bpy.context.scene.collection.objects.link(root)

    # 1. Chunky rounded base plinth (Z: 0.0 -> 0.12)
    add_beveled_box(
        "BasePlinth",
        (1.20, 1.20, 0.12),
        (0, 0, 0.06),
        mat_blue,
        bevel_width=0.036,
        segments=4,
        parent=root,
    )

    # 2. Inner recessed core body (Z: 0.12 -> 1.30)
    add_beveled_box(
        "InnerCore",
        (0.918, 0.918, 1.18),
        (0, 0, 0.71),
        mat_blue_dark,
        bevel_width=0.015,
        segments=2,
        parent=root,
    )

    # 3. Four rounded corner pillars
    pillar_offset = 0.484
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_beveled_box(
                f"CornerPost_{sx}_{sy}",
                (0.117, 0.117, 1.22),
                (sx * pillar_offset, sy * pillar_offset, 0.72),
                mat_blue,
                bevel_width=0.036,
                segments=4,
                parent=root,
            )

    # 4. Build all 4 sides with recessed panels, vertical center stile, and glowing four-pane windows
    # Face definitions: (name, rot_z) where local +Y faces outward (front = -Y in Blender so camera at -Y sees front!)
    faces = [
        ("Front", 0.0, mat_sign_front, True),
        ("Right", math.pi / 2, mat_sign_side, False),
        ("Back", math.pi, mat_sign_front, False),
        ("Left", -math.pi / 2, mat_sign_side, False),
    ]

    for fname, rot_z, sign_mat, is_front in faces:
        face_empty = bpy.data.objects.new(f"Face_{fname}", None)
        face_empty.rotation_euler = (0, 0, rot_z)
        face_empty.parent = root
        bpy.context.scene.collection.objects.link(face_empty)

        from craft import joint, loft, tube

        # A single continuous routed panel on each leaf. The reveal steps
        # back from the rounded lip to a slightly darker inset.
        for sx in (-1, 1):
            label = "DoorWest" if sx < 0 else "DoorEast"
            hinge = joint(
                label if is_front else fname + label,
                face_empty,
                (sx * 0.426, -0.525, 0),
            )
            cx = -sx * 0.212
            add_beveled_box(
                "Leaf",
                (0.421, 0.047, 1.145),
                (cx, 0.06, 0.696),
                mat_blue_dark,
                0.012,
                4,
                hinge,
            )
            cx += -0.013 if sx < 0 else 0.003
            for z, bottom, top, h in [
                (0.381, 0.124, 0.548, 0.255),
                (0.705, 0.548, 0.869, 0.256),
                (1.047, 0.869, 1.269, 0.28),
            ]:

                def contour(w, low, high, y, radius, cx=cx):
                    ring = []
                    for i, (dx, dz) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
                        for k in range(6):
                            angle = (i + k / 5) * math.pi / 2
                            ring.append(
                                (
                                    cx
                                    + dx * (w / 2 - radius)
                                    + radius * math.cos(angle),
                                    y,
                                    (high if dz > 0 else low)
                                    - dz * radius
                                    + radius * math.sin(angle),
                                )
                            )
                    return ring

                def lip(w, y, r, z=z, h=h):
                    return contour(
                        w,
                        z - h / 2 - (w - 0.304) / 2,
                        z + h / 2 + (w - 0.304) / 2,
                        y,
                        r,
                    )

                if z < 1:
                    # Interior samples let the exported contact shadow fade
                    # out as it moves away from the routed edge of the panel.
                    bpy.ops.mesh.primitive_grid_add(
                        x_subdivisions=20,
                        y_subdivisions=16,
                        size=1,
                        location=(cx, 0.033, z),
                        rotation=(math.pi / 2, 0, 0),
                    )
                    panel = bpy.context.object
                    panel.name = "Inset"
                    panel.scale = (0.309, h + 0.004, 1)
                    bpy.ops.object.transform_apply(
                        location=False, rotation=False, scale=True
                    )
                    panel.data.materials.append(mat_panel)
                    panel.parent = hinge

                loft(
                    "RoutedFrame",
                    hinge,
                    [
                        contour(0.421, bottom, top, 0.058, 0.004, -sx * 0.212),
                        contour(0.421, bottom, top, 0.008, 0.004, -sx * 0.212),
                        contour(0.418, bottom, top, 0.003, 0.004, -sx * 0.212),
                        contour(0.409, bottom, top, 0.001, 0.004, -sx * 0.212),
                        lip(0.334, 0.001, 0.029),
                        lip(0.32, 0.003, 0.023),
                        lip(0.309, 0.009, 0.019),
                        lip(0.304, 0.016, 0.02),
                        lip(0.304, 0.044, 0.02),
                    ],
                    mat_blue,
                    closed=True,
                )
            add_beveled_box(
                "TardisWindows",
                (0.314, 0.012, 0.29),
                (cx, 0.032, 1.047),
                mat_window,
                0.005,
                3,
                hinge,
            )
            # Warm glass sits behind a narrow enamel rebate.
            for side in (-1, 1):
                add_beveled_box(
                    "Window reveal",
                    (0.018, 0.023, 0.281),
                    (cx + side * 0.146, 0.018, 1.047),
                    mat_blue_dark,
                    0.005,
                    4,
                    hinge,
                )
                add_beveled_box(
                    "Window reveal",
                    (0.299, 0.023, 0.016),
                    (cx, 0.018, 1.047 + side * 0.138),
                    mat_blue_dark,
                    0.005,
                    4,
                    hinge,
                )
            for w, h in [(0.309, 0.016), (0.018, 0.29)]:
                add_beveled_box(
                    "Muntin",
                    (w, 0.021, h),
                    (cx, 0.01 if w > h else 0.012, 1.047),
                    mat_blue_dark,
                    0.006,
                    5,
                    hinge,
                )
            if sx > 0:
                add_beveled_box(
                    "Meeting stile",
                    (0.042, 0.04, 1.137),
                    (-0.41, 0.006, 0.694),
                    mat_blue,
                    0.016,
                    5,
                    hinge,
                )
            if is_front and sx < 0:
                add_beveled_box(
                    "Plaque",
                    (0.242, 0.03, 0.224),
                    (cx, 0.034, 0.705),
                    mat_gold,
                    0.01,
                    4,
                    hinge,
                )
                add_plane_decal(
                    "Lettering",
                    (0.227, 0.209),
                    (cx, 0.018, 0.705),
                    (math.pi / 2, 0, 0),
                    mat_plaque,
                    hinge,
                )
            if is_front and sx > 0:
                tube(
                    "Pull",
                    hinge,
                    [
                        (-0.402, -0.053 * math.sin(t), 0.703 + 0.069 * math.cos(t))
                        for t in [math.pi * i / 24 for i in range(25)]
                    ],
                    0.014,
                    mat_gold,
                )
                for name, x, y, z, r in [
                    ("Latch", cx - 0.011, 0.039, 0.705, 0.046),
                    ("Stud", -0.402, 0, 0.572, 0.019),
                ]:
                    tube(
                        name,
                        hinge,
                        [(x, y, z), (x, y - 0.03, z), (x, y - 0.033, z)],
                        [r, r, r * 0.87],
                        mat_gold,
                        32,
                    )
                # Raised R seal, concentric edge and carved brass stud.
                ring = [
                    (
                        cx - 0.011 + 0.036 * math.cos(t * math.pi / 24),
                        0.006,
                        0.705 + 0.036 * math.sin(t * math.pi / 24),
                    )
                    for t in range(49)
                ]
                tube("Seal edging", hinge, ring, 0.004, mat_gold)
                for stroke in [
                    [
                        (-0.012, -0.02),
                        (-0.012, 0.02),
                        (0.007, 0.02),
                        (0.014, 0.014),
                        (0.014, 0.006),
                        (0.005, 0),
                        (-0.012, 0),
                    ],
                    [(0, 0), (0.015, -0.02)],
                ]:
                    tube(
                        "Monogram",
                        hinge,
                        [(cx - 0.011 + x, 0.003, 0.705 + z) for x, z in stroke],
                        0.0038,
                        mat_gold,
                    )
        if is_front:
            light = make_principled_mat(
                "Threshold",
                (1, 0.81, 0.56),
                emission=(1, 0.81, 0.56),
                emission_strength=3,
            )
            add_plane_decal(
                "Portal",
                (0.847, 1.13),
                (0, -0.462, 0.696),
                (math.pi / 2, 0, 0),
                light,
                parent=face_empty,
            )

        # A recessed sign well, with a continuous rolled perimeter.
        def bezel(width, height, depth, r):
            vertices = []
            for k, (x, z) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
                for i in range(7):
                    a = (k + i / 6) * math.pi / 2
                    vertices.append(
                        (
                            x * (width / 2 - r) + r * math.cos(a),
                            -depth,
                            1.344 + z * (height / 2 - r) + r * math.sin(a),
                        )
                    )
            return vertices

        loft(
            "Sign surround",
            face_empty,
            [
                bezel(1.076, 0.175, 0.512, 0.025),
                bezel(1.086, 0.174, 0.554, 0.023),
                bezel(1.075, 0.168, 0.562, 0.022),
                bezel(1.048, 0.16, 0.566, 0.022),
                bezel(0.987, 0.132, 0.566, 0.017),
                bezel(0.972, 0.12, 0.563, 0.014),
                bezel(0.961, 0.119, 0.555, 0.012),
                bezel(0.96, 0.116, 0.517, 0.012),
            ],
            mat_blue,
            closed=True,
        )

        # Signboard frieze lettering plate
        add_plane_decal(
            f"{fname}_SignPlate",
            (0.976, 0.124),
            (0, -0.546, 1.344),
            (math.pi / 2, 0, 0),
            sign_mat,
            parent=face_empty,
        )

    # 5. Overhanging signboard frieze box (Z: 1.27 -> 1.44)
    add_beveled_box(
        "SignFrieze",
        (1.054, 1.054, 0.172),
        (0, 0, 1.344),
        mat_blue,
        bevel_width=0.028,
        segments=4,
        parent=root,
    )

    for sx in (-1, 1):
        for sy in (-1, 1):
            add_beveled_box(
                "Frieze return",
                (0.105, 0.105, 0.172),
                (sx * 0.516, sy * 0.516, 1.344),
                mat_blue,
                0.04,
                6,
                root,
            )
    # 6. Stepped beveled roof (2 sculpted tiers)
    add_beveled_box(
        "RoofTier1",
        (1.022, 1.022, 0.066),
        (0, 0, 1.445),
        mat_blue,
        bevel_width=0.03,
        segments=4,
        parent=root,
    )
    roof_finish = make_principled_mat(
        "Satin roof", (0.047, 0.129, 0.356), roughness=0.315, metallic=0.16, coat=0.22
    )
    add_beveled_box(
        "RoofTier2",
        (0.925, 0.925, 0.086),
        (0, 0, 1.519),
        roof_finish,
        bevel_width=0.03,
        segments=7,
        parent=root,
    )

    # 7. Glowing top beacon lantern
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=48, radius=0.113, depth=0.063, location=(0, 0, 1.594)
    )
    collar = bpy.context.active_object
    collar.name = "BeaconCollar"
    bpy.ops.object.shade_smooth()
    collar.data.materials.append(mat_blue)
    collar.parent = root

    bpy.ops.mesh.primitive_cylinder_add(
        vertices=24, radius=0.088, depth=0.12, location=(0, 0, 1.684)
    )
    beacon_glass = bpy.context.active_object
    beacon_glass.name = "TardisBeaconGlass"
    bpy.ops.object.shade_smooth()
    beacon_glass.data.materials.append(mat_beacon)
    beacon_glass.parent = root

    # Eight lantern cage bars
    for i in range(8):
        ang = i * (math.pi / 4) + math.pi / 4
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=10,
            radius=0.008,
            depth=0.135,
            location=(math.cos(ang) * 0.089, math.sin(ang) * 0.089, 1.686),
        )
        bar = bpy.context.active_object
        bar.name = f"BeaconBar_{i}"
        bpy.ops.object.shade_smooth()
        bar.data.materials.append(mat_gold)
        bar.parent = root

    # Rounded blue roof cap dome
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=24, radius=0.113, depth=0.035, location=(0, 0, 1.755)
    )
    cap_rim = bpy.context.active_object
    cap_rim.name = "BeaconCapRim"
    bpy.ops.object.shade_smooth()
    cap_rim.data.materials.append(mat_blue)
    cap_rim.parent = root

    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=24, ring_count=14, radius=0.102, location=(0, 0, 1.766)
    )
    cap_dome = bpy.context.active_object
    cap_dome.name = "BeaconCapDome"
    cap_dome.scale = (1.0, 1.0, 0.72)
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.shade_smooth()
    cap_dome.data.materials.append(mat_blue)
    cap_dome.parent = root

    for piece in (collar, cap_rim):
        bevel = piece.modifiers.new("Rounded porcelain", "BEVEL")
        bevel.width, bevel.segments = 0.011, 5
        bpy.context.view_layer.objects.active = piece
        bpy.ops.object.modifier_apply(modifier=bevel.name)
    root.scale = (0.87, 0.87, 1)
    return root


def export_glb():
    from studio import export_model

    export_model(OUT_GLB)


if __name__ == "__main__":
    import sys

    sys.path.insert(0, str(Path(__file__).parent))
    from studio import finish, render

    clear_scene()
    root = build_tardis()
    finish()
    export_glb()
    render(root, OUT_PREVIEW)
