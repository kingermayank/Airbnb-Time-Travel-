#!/usr/bin/env python3
"""
Blender Python script to sculpt a sleek, studio-grade stylized miniature 3D DeLorean DMC-12
matching public/images/vehicles/delorean.png and export public/models/delorean.glb.

Key visual fidelity features:
  - True linear RGB satin brushed stainless steel, dark charcoal bumpers/tires, glossy tinted glass
  - Sleek tapered wedge nose, flush sloped windshield with slender A-pillars, fastback louvers
  - Articulated LeftDoorPivot & RightDoorPivot swinging UPWARD like genuine gull-wings (~62 deg open!)
  - Multi-spoke turbine alloy wheels & cozy visible leather bucket seats + steering wheel inside
"""
import math
from pathlib import Path
import bpy
import bmesh
from mathutils import Vector

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
TEX_DIR = Path(__file__).resolve().parent / "textures"
OUT_GLB = ROOT_DIR / "public" / "models" / "delorean.glb"
OUT_PREVIEW = Path("/tmp/preview_delorean.png")


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.35, metallic=0.0, coat=0.0, emission=None, emission_strength=0.0):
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
    """
    Loft a smooth 3D car body section from ordered (y, half_width_bottom, half_width_top, z_bottom, z_top) slices.
    Creates genuine tapered automotive geometry instead of flat extruded blocks!
    """
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)

    bm = bmesh.new()
    rings = []
    for (y, w_bot, w_top, z_bot, z_top) in slices:
        v0 = bm.verts.new((-w_bot, y, z_bot))
        v1 = bm.verts.new((w_bot, y, z_bot))
        v2 = bm.verts.new((w_top, y, z_top))
        v3 = bm.verts.new((-w_top, y, z_top))
        rings.append([v0, v1, v2, v3])

    # Cap front and back
    bm.faces.new(rings[0])
    bm.faces.new(list(reversed(rings[-1])))

    # Connect rings
    for r in range(len(rings) - 1):
        a = rings[r]
        b = rings[r + 1]
        for i in range(4):
            j = (i + 1) % 4
            bm.faces.new([a[i], a[j], b[j], b[i]])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    if bevel_width > 0:
        bev = obj.modifiers.new("Bevel", "BEVEL")
        bev.width = bevel_width
        bev.segments = segments
        bev.limit_method = "ANGLE"
        bpy.ops.object.modifier_apply(modifier=bev.name)
    bpy.ops.object.shade_smooth()
    obj.select_set(False)
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def add_box(name, size, location, mat, bevel=0.014, segments=3, rot=(0, 0, 0), parent=None):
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

    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.215, depth=0.17, location=(0, 0, 0), rotation=(0, math.pi / 2, 0))
    tire = bpy.context.active_object
    tire.name = f"{name}_Tire"
    bev = tire.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.032
    bev.segments = 4
    bpy.ops.object.modifier_apply(modifier=bev.name)
    bpy.ops.object.shade_smooth()
    tire.data.materials.append(mat_tire)
    tire.parent = wheel

    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.142, depth=0.178, location=(0, 0, 0), rotation=(0, math.pi / 2, 0))
    rim = bpy.context.active_object
    rim.name = f"{name}_Rim"
    bpy.ops.object.shade_smooth()
    rim.data.materials.append(mat_rim)
    rim.parent = wheel

    outer_x = side_sign * 0.089
    for i in range(12):
        ang = (i / 12.0) * math.pi * 2
        sy = math.cos(ang) * 0.082
        sz = math.sin(ang) * 0.082
        add_box(
            f"{name}_Spoke_{i}",
            (0.015, 0.085, 0.014),
            (outer_x, sy, sz),
            mat_hub,
            bevel=0.003,
            segments=2,
            rot=(ang, 0, 0),
            parent=wheel,
        )

    bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.042, depth=0.024, location=(outer_x + side_sign * 0.004, 0, 0), rotation=(0, math.pi / 2, 0))
    cap = bpy.context.active_object
    cap.name = f"{name}_Cap"
    bpy.ops.object.shade_smooth()
    cap.data.materials.append(mat_hub)
    cap.parent = wheel

    return wheel


def build_curved_door_shell(name, side_sign, mat_body, parent):
    """
    Build ONE continuous, sculpted curved gull-wing door shell from the roof hinge
    down over the window arch and into the lower brushed-steel door skin.
    Defined in closed-door coordinates relative to the roof spine pivot (X = side_sign * 0.13, Z = 0.835).
    """
    s = side_sign
    # Cross-section profile points from roof hinge -> roof shoulder -> window pillar -> beltline -> door body -> sill
    # Each tuple: (outer_x, outer_z, inner_x, inner_z)
    profile = [
        (0.00, 0.022, 0.00, -0.022),
        (s * 0.17, 0.018, s * 0.15, -0.026),
        (s * 0.25, -0.015, s * 0.21, -0.052),
        (s * 0.35, -0.245, s * 0.30, -0.255),
        (s * 0.40, -0.370, s * 0.335, -0.370),
        (s * 0.39, -0.505, s * 0.335, -0.500),
        (s * 0.35, -0.545, s * 0.320, -0.530),
    ]

    # Build as extruded Y-length with clean window cutout framing:
    # We build the continuous outer shell first, then place flush window frame & recessed glass on the sloped upper slope.
    y_slices = [
        (-0.34, 0.88),  # front edge slightly tapered
        (-0.22, 1.00),
        (0.24, 1.00),
        (0.35, 0.94),   # rear edge
    ]

    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)

    bm = bmesh.new()
    # Closed loop around profile (outer path forward, inner path backward)
    loops = []
    for (y_pos, x_scale) in y_slices:
        loop_verts = []
        for (ox, oz, _ix, _iz) in profile:
            loop_verts.append(bm.verts.new((ox * x_scale, y_pos, oz)))
        for (_ox, _oz, ix, iz) in reversed(profile):
            loop_verts.append(bm.verts.new((ix * x_scale, y_pos, iz)))
        loops.append(loop_verts)

    n = len(loops[0])
    # Cap front & back
    bm.faces.new(loops[0] if s > 0 else list(reversed(loops[0])))
    bm.faces.new(list(reversed(loops[-1])) if s > 0 else loops[-1])

    # Connect adjacent Y slices
    for r in range(len(loops) - 1):
        a = loops[r]
        b = loops[r + 1]
        for i in range(n):
            j = (i + 1) % n
            face_verts = [a[i], a[j], b[j], b[i]] if s > 0 else [a[j], a[i], b[i], b[j]]
            bm.faces.new(face_verts)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bev = obj.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.015
    bev.segments = 3
    bev.limit_method = "ANGLE"
    bpy.ops.object.modifier_apply(modifier=bev.name)
    bpy.ops.object.shade_smooth()
    obj.select_set(False)
    obj.data.materials.append(mat_body)
    obj.parent = parent
    return obj


def build_gullwing_door(name, side_sign, mat_body, mat_trim, mat_glass, mat_dark, parent):
    """
    Build ONE cohesive, smoothly curved gull-wing door pivoted cleanly at the roof spine hinge
    (X = side_sign * 0.13, Z = 0.835).
    Rotation around Y axis:
      - open_angle = -side_sign * radians(66) lifts BOTH wings cleanly UPWARD!
      - closed_angle = 0 seals flush with the roof, windshield pillar, hood, and side sill!
    """
    s = side_sign
    pivot = bpy.data.objects.new(name, None)
    pivot.location = (s * 0.13, 0.04, 0.835)
    pivot.parent = parent
    bpy.context.scene.collection.objects.link(pivot)

    # 1. Continuous sculpted curved door body shell (roof -> window pillar -> lower skin)
    build_curved_door_shell(f"{name}_Shell", s, mat_body, pivot)

    # 2. Flush dark window trim + glossy tinted glass embedded cleanly along the sloped upper face
    # Slope vector from (s*0.25, -0.015) to (s*0.35, -0.245): dx = s*0.10, dz = -0.23
    # Angle from vertical: atan2(0.10, 0.23) = ~23.5 deg, leaning INWARD at top -> rot_y = -s * 23.5 deg!
    win_tilt = -s * math.atan2(0.10, 0.23)
    add_box(
        f"{name}_WindowBezel",
        (0.056, 0.50, 0.20),
        (s * 0.292, 0.0, -0.135),
        mat_trim,
        bevel=0.010,
        segments=2,
        rot=(0, win_tilt, 0),
        parent=pivot,
    )
    add_box(
        f"{name}_WindowGlass",
        (0.064, 0.43, 0.155),
        (s * 0.294, 0.0, -0.135),
        mat_glass,
        bevel=0.004,
        segments=1,
        rot=(0, win_tilt, 0),
        parent=pivot,
    )

    # 3. Cozy matte dark interior door card on the underside of the gull-wing (visible when open!)
    add_box(
        f"{name}_InnerCard",
        (0.036, 0.56, 0.22),
        (s * 0.322, 0.0, -0.39),
        mat_dark,
        bevel=0.012,
        segments=2,
        parent=pivot,
    )

    # 4. Iconic matte black mid-door rub strip
    add_box(
        f"{name}_RubStrip",
        (0.022, 0.65, 0.028),
        (s * 0.398, 0.0, -0.415),
        mat_trim,
        bevel=0.006,
        segments=2,
        parent=pivot,
    )

    # 5. Sculpted black aero side mirror perched on the front shoulder of the door (matching delorean.png!)
    add_box(
        f"{name}_MirrorStalk",
        (0.055, 0.042, 0.045),
        (s * 0.395, -0.23, -0.255),
        mat_trim,
        bevel=0.008,
        segments=2,
        parent=pivot,
    )
    add_box(
        f"{name}_MirrorHousing",
        (0.088, 0.058, 0.052),
        (s * 0.445, -0.23, -0.245),
        mat_trim,
        bevel=0.014,
        segments=3,
        parent=pivot,
    )

    # Export in iconic OPEN gull-wing pose matching delorean.png!
    pivot.rotation_euler = (0, -s * math.radians(66), 0)
    return pivot


def build_delorean():
    # True linear RGB PBR materials matching delorean.png's warm satin brushed stainless steel!
    mat_body = make_mat("DeloreanSteel", (0.34, 0.33, 0.31), roughness=0.30, metallic=0.52, coat=0.25)
    mat_bumper = make_mat("DeloreanBumper", (0.065, 0.068, 0.072), roughness=0.50, metallic=0.10)
    mat_dark = make_mat("DeloreanInterior", (0.032, 0.032, 0.036), roughness=0.68, metallic=0.04)
    mat_seat = make_mat("DeloreanLeather", (0.075, 0.074, 0.078), roughness=0.54, metallic=0.06)
    mat_tire = make_mat("DeloreanTire", (0.024, 0.023, 0.022), roughness=0.80, metallic=0.02)
    mat_rim = make_mat("DeloreanRim", (0.48, 0.49, 0.50), roughness=0.24, metallic=0.78)
    mat_hub = make_mat("DeloreanHub", (0.28, 0.29, 0.30), roughness=0.30, metallic=0.70)
    mat_glass = make_mat("DeloreanGlass", (0.016, 0.020, 0.028), roughness=0.06, metallic=0.25, coat=0.90)
    mat_headlight = make_mat("DeloreanHeadlight", (0.86, 0.85, 0.80), roughness=0.12, emission=(1.0, 0.94, 0.78), emission_strength=0.45)
    mat_amber = make_mat("DeloreanAmber", (0.85, 0.22, 0.015), roughness=0.22, emission=(1.0, 0.32, 0.02), emission_strength=0.55)
    mat_tail = make_mat("DeloreanTaillight", (0.72, 0.035, 0.02), roughness=0.20, emission=(0.95, 0.06, 0.02), emission_strength=1.1)
    mat_grille = make_textured_mat("DeloreanGrille", TEX_DIR / "delorean_grille.png", roughness=0.44, metallic=0.22)

    root = bpy.data.objects.new("DeloreanRoot", None)
    bpy.context.scene.collection.objects.link(root)

    # 1. Lower dark underbody floorpan
    add_box("ChassisFloor", (0.94, 2.08, 0.11), (0, 0.02, 0.20), mat_bumper, bevel=0.022, segments=3, parent=root)

    # 2. Sleek tapered lofted Front Hood & Fenders (Y: -1.16 -> -0.34)
    hood_slices = [
        (-1.16, 0.47, 0.45, 0.26, 0.41),
        (-1.02, 0.52, 0.49, 0.24, 0.48),
        (-0.62, 0.53, 0.50, 0.24, 0.54),
        (-0.34, 0.53, 0.48, 0.24, 0.58),
    ]
    add_lofted_section("FrontHood", hood_slices, mat_body, bevel_width=0.026, segments=4, parent=root)

    # Front matte charcoal bumper + lower air-dam lip
    add_box("FrontBumper", (1.02, 0.12, 0.145), (0, -1.15, 0.33), mat_bumper, bevel=0.026, segments=3, parent=root)
    add_box("FrontSplitter", (0.96, 0.14, 0.055), (0, -1.13, 0.205), mat_dark, bevel=0.014, segments=2, parent=root)

    # Center DMC grille plate + Quad rectangular headlights + Amber signals
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0, -1.215, 0.39), rotation=(math.pi / 2, 0, 0))
    grille = bpy.context.active_object
    grille.name = "DMCGrille"
    grille.scale = (0.34, 0.095, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    grille.data.materials.append(mat_grille)
    grille.parent = root

    for idx, hx in enumerate([-0.36, -0.245, 0.245, 0.36]):
        add_box(f"Headlight_{idx}", (0.098, 0.036, 0.082), (hx, -1.20, 0.39), mat_headlight, bevel=0.008, segments=2, parent=root)
    for sx in (-1, 1):
        add_box(f"TurnSignal_{sx}", (0.105, 0.035, 0.034), (sx * 0.34, -1.205, 0.295), mat_amber, bevel=0.006, segments=2, parent=root)
        add_box(f"SideMarkerFront_{sx}", (0.025, 0.095, 0.028), (sx * 0.515, -0.94, 0.35), mat_amber, bevel=0.005, segments=2, parent=root)

    # 3. Sleek tapered Fastback Rear Quarter Body (Y: +0.36 -> +1.14)
    rear_slices = [
        (0.36, 0.53, 0.38, 0.24, 0.84),
        (0.56, 0.53, 0.40, 0.24, 0.78),
        (0.92, 0.52, 0.43, 0.25, 0.62),
        (1.13, 0.48, 0.45, 0.27, 0.50),
    ]
    add_lofted_section("RearFastback", rear_slices, mat_body, bevel_width=0.026, segments=4, parent=root)

    # Recessed dark rear quarter windows
    for sx in (-1, 1):
        add_box(
            f"QuarterGlass_{sx}",
            (0.03, 0.36, 0.16),
            (sx * 0.45, 0.60, 0.66),
            mat_glass,
            bevel=0.008,
            segments=2,
            rot=(math.radians(-22), side_tilt := -sx * math.radians(16), 0),
            parent=root,
        )

    # 5 angled matte-black fastback rear louvers
    for i in range(5):
        ly = 0.48 + i * 0.115
        lz = 0.81 - i * 0.048
        add_box(f"RearLouver_{i}", (0.68, 0.095, 0.020), (0, ly, lz), mat_dark, bevel=0.005, segments=2, rot=(math.radians(-16), 0, 0), parent=root)

    # Rear matte bumper + glowing taillight bar
    add_box("RearBumper", (1.00, 0.12, 0.145), (0, 1.12, 0.34), mat_bumper, bevel=0.024, segments=3, parent=root)
    add_box("RearFascia", (0.94, 0.06, 0.13), (0, 1.13, 0.48), mat_dark, bevel=0.012, segments=2, parent=root)
    for sx in (-1, 1):
        add_box(f"Taillight_{sx}", (0.32, 0.04, 0.088), (sx * 0.28, 1.155, 0.48), mat_tail, bevel=0.008, segments=2, parent=root)

    # 4. Sleek Flush Sloped Windshield & Central Roof Spine
    # Connects hood top (-0.36, 0.57) cleanly up to roof front (-0.06, 0.84) with zero protruding blocks!
    add_box("RoofSpine", (0.26, 0.68, 0.048), (0, 0.14, 0.842), mat_body, bevel=0.014, segments=3, parent=root)
    add_box("WindshieldFrame", (0.86, 0.44, 0.038), (0, -0.24, 0.70), mat_bumper, bevel=0.010, segments=2, rot=(math.radians(38), 0, 0), parent=root)
    add_box("WindshieldGlass", (0.76, 0.37, 0.044), (0, -0.24, 0.704), mat_glass, bevel=0.005, segments=1, rot=(math.radians(38), 0, 0), parent=root)
    for wx in (-0.18, 0.16):
        add_box(f"Wiper_{wx:.2f}", (0.24, 0.016, 0.012), (wx, -0.39, 0.60), mat_dark, bevel=0.003, segments=1, rot=(0, 0, math.radians(-8)), parent=root)

    # Side sill rocker skirts under doors
    for sx in (-1, 1):
        add_box(f"SideSill_{sx}", (0.11, 0.78, 0.11), (sx * 0.45, 0.02, 0.245), mat_bumper, bevel=0.02, segments=3, parent=root)

    # 5. Cozy Detailed Interior Cabin
    add_box("Dashboard", (0.84, 0.22, 0.15), (0, -0.24, 0.49), mat_dark, bevel=0.022, segments=3, parent=root)
    add_box("CenterConsole", (0.16, 0.70, 0.14), (0, 0.04, 0.32), mat_dark, bevel=0.018, segments=3, parent=root)

    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.082,
        minor_radius=0.014,
        major_segments=22,
        minor_segments=10,
        location=(-0.22, -0.12, 0.52),
        rotation=(math.radians(68), 0, 0),
    )
    sw = bpy.context.active_object
    sw.name = "SteeringWheel"
    bpy.ops.object.shade_smooth()
    sw.data.materials.append(mat_dark)
    sw.parent = root

    for sx in (-1, 1):
        add_box(f"SeatBase_{sx}", (0.28, 0.32, 0.09), (sx * 0.22, 0.04, 0.30), mat_seat, bevel=0.024, segments=3, parent=root)
        add_box(f"SeatBack_{sx}", (0.27, 0.095, 0.32), (sx * 0.22, 0.18, 0.48), mat_seat, bevel=0.026, segments=3, rot=(math.radians(-14), 0, 0), parent=root)
        add_box(f"Headrest_{sx}", (0.17, 0.08, 0.12), (sx * 0.22, 0.23, 0.68), mat_seat, bevel=0.024, segments=3, parent=root)

    # 6. Articulated Gull-Wing Doors (OPEN UPWARD like delorean.png!)
    build_gullwing_door("LeftDoorPivot", -1, mat_body, mat_bumper, mat_glass, mat_dark, root)
    build_gullwing_door("RightDoorPivot", 1, mat_body, mat_bumper, mat_glass, mat_dark, root)

    # 7. Four Articulated Multi-Spoke Turbine Wheels
    build_turbine_wheel("WheelFL", (-0.49, -0.68, 0.215), -1, mat_tire, mat_rim, mat_hub, root)
    build_turbine_wheel("WheelFR", (0.49, -0.68, 0.215), 1, mat_tire, mat_rim, mat_hub, root)
    build_turbine_wheel("WheelRL", (-0.49, 0.68, 0.215), -1, mat_tire, mat_rim, mat_hub, root)
    build_turbine_wheel("WheelRR", (0.49, 0.68, 0.215), 1, mat_tire, mat_rim, mat_hub, root)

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


def render_studio_preview():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 512
    scene.render.resolution_y = 512

    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.96, 0.96, 0.96, 1.0)
    bg.inputs["Strength"].default_value = 1.0

    bpy.ops.mesh.primitive_plane_add(size=14, location=(0, 0, 0))
    floor = bpy.context.active_object
    floor.data.materials.append(make_mat("StudioFloor", (0.97, 0.97, 0.97), roughness=0.85))

    bpy.ops.object.light_add(type="AREA", location=(-2.6, -3.0, 3.2))
    key = bpy.context.active_object
    key.data.energy = 280
    key.data.size = 3.0
    key.rotation_euler = (math.radians(52), 0, math.radians(-38))

    bpy.ops.object.light_add(type="AREA", location=(2.8, -1.6, 2.4))
    fill = bpy.context.active_object
    fill.data.energy = 140
    fill.data.size = 3.4
    fill.rotation_euler = (math.radians(60), 0, math.radians(48))

    bpy.ops.object.camera_add(location=(2.2, -2.75, 1.35))
    cam = bpy.context.active_object
    target = Vector((0.0, 0.0, 0.55))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 48
    scene.camera = cam

    scene.render.filepath = str(OUT_PREVIEW)
    bpy.ops.render.render(write_still=True)
    print(f"Rendered studio preview: {OUT_PREVIEW}")


if __name__ == "__main__":
    clear_scene()
    build_delorean()
    export_glb()
    render_studio_preview()
