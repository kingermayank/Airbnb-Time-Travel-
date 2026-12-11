#!/usr/bin/env python3
"""
Blender Python script to sculpt a studio-grade 3D Doctor Strange Eye of Agamotto Time Stone
pendant matching public/images/vehicles/timestone.png and export public/models/timestone.glb
plus a studio preview render.

Named articulated sub-objects for Three.js Design Spell micro-interactions:
  - TimeStoneRoot (pivoted cleanly at top cord apex for natural pendulum swing!)
  - MedallionGroup (centered on the golden Eye of Agamotto medallion)
  - IrisRingOuter, IrisRingInner (interlocking golden iris rings that smoothly rotate open!)
  - TimeStoneCore (luminous faceted emerald core with arcane energy veins)
"""
import math
from pathlib import Path
import bpy
from mathutils import Vector

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
TEX_DIR = Path(__file__).resolve().parent / "textures"
OUT_GLB = ROOT_DIR / "public" / "models" / "timestone.glb"
OUT_PREVIEW = Path("/tmp/preview_timestone.png")


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.32, metallic=0.0, coat=0.0, emission=None, emission_strength=0.0):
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


def make_emerald_mat(name, tex_path):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex_node = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(str(tex_path))
    img.pack()
    tex_node.image = img
    nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
    if "Emission Color" in bsdf.inputs:
        nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = 1.95
    bsdf.inputs["Roughness"].default_value = 0.08
    bsdf.inputs["Metallic"].default_value = 0.06
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.92
    return mat


def make_cord_tube(name, points, radius, mat, parent):
    curve_data = bpy.data.curves.new(name=f"{name}_Curve", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = radius
    curve_data.bevel_resolution = 8
    curve_data.resolution_u = 18

    spline = curve_data.splines.new("NURBS")
    spline.points.add(len(points) - 1)
    for i, (x, y, z) in enumerate(points):
        spline.points[i].co = (x, y, z, 1.0)
    spline.use_endpoint_u = True

    obj = bpy.data.objects.new(name, curve_data)
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    mesh_obj = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    mesh_obj.data.materials.append(mat)
    mesh_obj.parent = parent
    mesh_obj.select_set(False)
    return mesh_obj


def build_timestone():
    # True linear RGB PBR materials matching timestone.png (rich crimson, charcoal, antique gold)
    mat_gold = make_mat("AgamottoGold", (0.48, 0.25, 0.042), roughness=0.25, metallic=0.88, coat=0.28)
    mat_gold_dark = make_mat("AgamottoBronze", (0.18, 0.085, 0.015), roughness=0.38, metallic=0.84)
    mat_cord_black = make_mat("CordBlack", (0.015, 0.015, 0.017), roughness=0.60, metallic=0.03)
    mat_cord_red = make_mat("CordRed", (0.30, 0.014, 0.010), roughness=0.50, metallic=0.04)
    mat_emerald = make_emerald_mat("TimeStoneEmerald", TEX_DIR / "timestone_core.png")

    root = bpy.data.objects.new("TimeStoneRoot", None)
    bpy.context.scene.collection.objects.link(root)

    # ── 1. Sculpted Twin Braided Red & Black Figure-8 Cord (Z: 0.42 -> 2.05) ──
    left_black_pts = [
        (-0.22, 0.00, 0.44),
        (-0.36, 0.025, 0.80),
        (-0.22, -0.018, 1.22),
        (-0.34, 0.02, 1.66),
        (-0.18, 0.01, 1.98),
        (0.02, 0.00, 2.04),
        (0.24, -0.02, 1.94),
        (0.34, 0.02, 1.58),
        (0.22, -0.018, 1.20),
        (0.35, 0.025, 0.78),
        (0.22, 0.00, 0.44),
    ]
    right_red_pts = [
        (-0.24, -0.022, 0.46),
        (-0.40, -0.018, 0.84),
        (-0.26, 0.022, 1.24),
        (-0.38, -0.022, 1.68),
        (-0.14, -0.02, 2.01),
        (0.08, 0.02, 2.05),
        (0.28, 0.022, 1.90),
        (0.38, -0.018, 1.52),
        (0.26, 0.022, 1.18),
        (0.39, -0.018, 0.76),
        (0.24, -0.022, 0.46),
    ]
    make_cord_tube("CordBlackMain", left_black_pts, 0.036, mat_cord_black, root)
    make_cord_tube("CordRedMain", right_red_pts, 0.031, mat_cord_red, root)

    # Decorative red/gold cord wrap collars hugging both cords cleanly
    collar_positions = [
        (-0.285, 0.0, 1.24, 0.05, 0.068, mat_cord_red),
        (0.285, 0.0, 1.22, -0.05, 0.068, mat_cord_red),
        (-0.235, 0.0, 0.48, -0.24, 0.058, mat_gold),
        (0.235, 0.0, 0.48, 0.24, 0.058, mat_gold),
    ]
    for i, (cx, cy, cz, tilt, rad, cmat) in enumerate(collar_positions):
        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=rad, depth=0.082, location=(cx, cy, cz), rotation=(0, tilt, 0))
        col = bpy.context.active_object
        col.name = f"CordCollar_{i}"
        bev = col.modifiers.new("Bevel", "BEVEL")
        bev.width = 0.012
        bev.segments = 2
        bpy.ops.object.modifier_apply(modifier=bev.name)
        bpy.ops.object.shade_smooth()
        col.data.materials.append(cmat)
        col.parent = root

    # ── 2. Golden Eye of Agamotto Medallion (centered at Z = 0.16, facing -Y) ──
    medallion = bpy.data.objects.new("MedallionGroup", None)
    medallion.location = (0, 0, 0.16)
    medallion.parent = root
    bpy.context.scene.collection.objects.link(medallion)

    # Almond / Eye-shaped outer antique-gold body
    bpy.ops.mesh.primitive_cylinder_add(vertices=56, radius=0.39, depth=0.14, location=(0, 0, 0), rotation=(math.pi / 2, 0, 0))
    body = bpy.context.active_object
    body.name = "EyeOuterBody"
    body.scale = (1.18, 1.0, 0.88)
    bpy.ops.object.transform_apply(scale=True)
    bev = body.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.038
    bev.segments = 4
    bpy.ops.object.modifier_apply(modifier=bev.name)
    bpy.ops.object.shade_smooth()
    body.data.materials.append(mat_gold)
    body.parent = medallion

    # Front stepped circular bezel framing the emerald chamber
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.265,
        minor_radius=0.044,
        major_segments=48,
        minor_segments=16,
        location=(0, -0.064, 0),
        rotation=(math.pi / 2, 0, 0),
    )
    bezel = bpy.context.active_object
    bezel.name = "EyeBezelRing"
    bpy.ops.object.shade_smooth()
    bezel.data.materials.append(mat_gold)
    bezel.parent = medallion

    # Deep bronze recessed inner chamber backing
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=0.24, depth=0.05, location=(0, -0.052, 0), rotation=(math.pi / 2, 0, 0))
    chamber = bpy.context.active_object
    chamber.name = "EyeChamberBack"
    bpy.ops.object.shade_smooth()
    chamber.data.materials.append(mat_gold_dark)
    chamber.parent = medallion

    # Sculpted radial ornamental ridges around the outer antique-gold rim
    for i in range(16):
        ang = (i / 16.0) * math.pi * 2
        rx = math.cos(ang) * 0.365
        rz = math.sin(ang) * 0.285
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(rx, -0.062, rz), rotation=(0, -ang, 0))
        notch = bpy.context.active_object
        notch.name = f"RuneNotch_{i}"
        notch.scale = (0.046, 0.028, 0.016)
        bpy.ops.object.transform_apply(scale=True)
        bpy.ops.object.shade_smooth()
        notch.data.materials.append(mat_gold_dark)
        notch.parent = medallion

    # ── 3. Clean Concentric Articulated Golden Iris Rings (IrisRingOuter & IrisRingInner) ──
    iris_outer = bpy.data.objects.new("IrisRingOuter", None)
    iris_outer.location = (0, -0.092, 0)
    iris_outer.parent = medallion
    bpy.context.scene.collection.objects.link(iris_outer)

    # Outer ornate golden frame ring with 4 symmetrical inner filigree ribs
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.225,
        minor_radius=0.016,
        major_segments=44,
        minor_segments=12,
        location=(0, 0, 0),
        rotation=(math.pi / 2, 0, 0),
    )
    outer_rim = bpy.context.active_object
    outer_rim.name = "IrisOuterRim"
    bpy.ops.object.shade_smooth()
    outer_rim.data.materials.append(mat_gold)
    outer_rim.parent = iris_outer

    for i in range(6):
        ang = (i / 6.0) * math.pi * 2
        bx = math.cos(ang) * 0.175
        bz = math.sin(ang) * 0.175
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(bx, -0.004, bz), rotation=(0, -ang + 0.42, 0))
        blade = bpy.context.active_object
        blade.name = f"IrisBlade_{i}"
        blade.scale = (0.11, 0.018, 0.022)
        bpy.ops.object.transform_apply(scale=True)
        bev = blade.modifiers.new("Bevel", "BEVEL")
        bev.width = 0.005
        bev.segments = 2
        bpy.ops.object.modifier_apply(modifier=bev.name)
        bpy.ops.object.shade_smooth()
        blade.data.materials.append(mat_gold)
        blade.parent = iris_outer

    iris_inner = bpy.data.objects.new("IrisRingInner", None)
    iris_inner.location = (0, -0.106, 0)
    iris_inner.parent = medallion
    bpy.context.scene.collection.objects.link(iris_inner)

    # Twin symmetrical crossing golden eye-arcs hugging the emerald stone
    for i, rot_y in enumerate([math.radians(32), math.radians(-32)]):
        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.175,
            minor_radius=0.013,
            major_segments=36,
            minor_segments=10,
            location=(0, 0, 0),
            rotation=(math.pi / 2, rot_y, 0),
        )
        arc = bpy.context.active_object
        arc.name = f"IrisInnerArc_{i}"
        arc.scale = (1.0, 0.25, 0.72)
        bpy.ops.object.transform_apply(scale=True)
        bpy.ops.object.shade_smooth()
        arc.data.materials.append(mat_gold)
        arc.parent = iris_inner

    # ── 4. Luminous Faceted Emerald Time Stone Core ──
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=0.165, location=(0, -0.072, 0))
    core = bpy.context.active_object
    core.name = "TimeStoneCore"
    core.scale = (1.0, 0.52, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.shade_smooth()
    core.data.materials.append(mat_emerald)
    core.parent = medallion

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

    bpy.ops.object.light_add(type="AREA", location=(-2.0, -2.8, 2.5))
    key = bpy.context.active_object
    key.data.energy = 240
    key.data.size = 2.8
    key.rotation_euler = (math.radians(55), 0, math.radians(-30))

    bpy.ops.object.light_add(type="AREA", location=(2.2, -2.0, 1.8))
    fill = bpy.context.active_object
    fill.data.energy = 120
    fill.data.size = 3.0
    fill.rotation_euler = (math.radians(65), 0, math.radians(40))

    bpy.ops.object.camera_add(location=(0.25, -3.4, 1.05))
    cam = bpy.context.active_object
    target = Vector((0.0, 0.0, 0.95))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 50
    scene.camera = cam

    scene.render.filepath = str(OUT_PREVIEW)
    bpy.ops.render.render(write_still=True)
    print(f"Rendered studio preview: {OUT_PREVIEW}")


if __name__ == "__main__":
    clear_scene()
    build_timestone()
    export_glb()
    render_studio_preview()
