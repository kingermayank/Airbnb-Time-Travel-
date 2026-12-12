#!/usr/bin/env python3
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


def make_principled_mat(name, base_color, roughness=0.32, metallic=0.0, coat=0.0, emission=None, emission_strength=0.0):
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


def make_textured_mat(name, tex_path, roughness=0.35, metallic=0.0, emission_strength=0.0):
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
    if emission_strength > 0 and "Emission Color" in bsdf.inputs:
        nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_beveled_box(name, size, location, mat, bevel_width=0.022, segments=3, parent=None):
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
    mat_blue = make_principled_mat("TardisBlue", (0.038, 0.106, 0.295), roughness=0.39, metallic=0.04, coat=0.19)
    mat_blue_dark = make_principled_mat("TardisBlueDark", (0.027, 0.075, 0.204), roughness=0.34, metallic=0.05, coat=0.38)
    mat_gold = make_principled_mat("TardisGold", (0.68, 0.44, 0.08), roughness=0.22, metallic=0.88, coat=0.28)
    mat_window = make_principled_mat(
        "TardisWindowGlow",
        (1.0, 0.78, 0.26),
        roughness=0.14,
        emission=(1.0, 0.62, 0.105),
        emission_strength=1.3,
    )
    mat_beacon = make_principled_mat(
        "TardisBeaconGlow",
        (1.0, 0.74, 0.20),
        roughness=0.10,
        emission=(1.0, 0.65, 0.14),
        emission_strength=3.0,
    )
    mat_sign_front = make_textured_mat("TardisSignFront", TEX_DIR / "tardis_sign_front.png", roughness=0.32, emission_strength=0.18)
    mat_sign_side = make_textured_mat("TardisSignSide", TEX_DIR / "tardis_sign_side.png", roughness=0.32, emission_strength=0.18)
    mat_plaque = make_textured_mat("TardisPlaque", TEX_DIR / "tardis_plaque.png", roughness=0.28, metallic=0.72)

    root = bpy.data.objects.new("TardisRoot", None)
    bpy.context.scene.collection.objects.link(root)

    # 1. Chunky rounded base plinth (Z: 0.0 -> 0.12)
    add_beveled_box("BasePlinth", (1.20, 1.20, 0.12), (0, 0, 0.06), mat_blue, bevel_width=0.036, segments=4, parent=root)

    # 2. Inner recessed core body (Z: 0.12 -> 1.30)
    add_beveled_box("InnerCore", (0.918, 0.918, 1.18), (0, 0, 0.71), mat_blue_dark, bevel_width=0.015, segments=2, parent=root)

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
            hinge = joint(label if is_front else fname+label, face_empty, (sx*0.426, -0.525, 0))
            cx = -sx * 0.212
            add_beveled_box("Leaf", (0.421,0.031,1.145), (cx,0.06,0.696),
                            mat_blue_dark,0.012,4,hinge)
            for z, bottom, top, h in [(0.331,0.124,0.493,0.262),
                                      (0.667,0.493,0.829,0.264),
                                      (1.027,0.829,1.269,0.305)]:
                def contour(w, low, high, y, radius):
                    ring = []
                    for i, (dx,dz) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
                        for k in range(6):
                            angle = (i+k/5)*math.pi/2
                            ring.append((cx+dx*(w/2-radius)+radius*math.cos(angle),
                                         y, (high if dz>0 else low)-dz*radius+radius*math.sin(angle)))
                    return ring
                def lip(w,y,r):
                    return contour(w,z-h/2-(w-0.304)/2,z+h/2+(w-0.304)/2,y,r)
                loft("RoutedFrame",hinge,[
                    contour(0.421,bottom,top,0.058,0.004),
                    contour(0.421,bottom,top,0.008,0.004),
                    contour(0.418,bottom,top,0.003,0.004),
                    contour(0.409,bottom,top,0.001,0.004),
                    lip(0.334,0.001,0.029),lip(0.32,0.003,0.023),
                    lip(0.309,0.009,0.019),lip(0.304,0.016,0.016),
                    lip(0.304,0.048,0.016)],mat_blue,closed=True)
            add_beveled_box("TardisWindows", (0.314,0.012,0.318), (cx,0.038,1.027),
                            mat_window,0.005,3,hinge)
            for w,h in [(0.31,0.019),(0.018,0.31)]:
                add_beveled_box("Muntin", (w,0.021,h), (cx,0.024,1.027),mat_blue,0.004,3,hinge)
            if is_front and sx < 0:
                add_beveled_box("Plaque", (0.262,0.024,0.254), (cx,0.034,0.667),mat_gold,0.01,4,hinge)
                add_plane_decal("Lettering", (0.246,0.242), (cx,0.021,0.667), (math.pi/2,0,0),mat_plaque,hinge)
            if is_front and sx > 0:
                tube("Pull",hinge,[(-0.402,-0.053*math.sin(t),0.677+0.069*math.cos(t))
                     for t in [math.pi*i/24 for i in range(25)]],0.013,mat_gold)
                for name,x,y,z,r in [("Latch",cx-0.032,0.039,0.667,0.049),("Stud",-0.402,0,0.515,0.019)]:
                    tube(name,hinge,[(x,y,z),(x,y-0.03,z),(x,y-0.033,z)], [r,r,r*0.87], mat_gold,32)
                tube("Lock",hinge,[(cx-0.032,0.006,0.67),(cx-0.032,0.002,0.67)],0.011,mat_blue_dark)
                add_beveled_box("KeySlot", (0.012,0.006,0.025), (cx-0.032,0.003,0.655),mat_blue_dark,0.002,2,hinge)
        if is_front:
            light = make_principled_mat("Threshold", (1,0.81,0.56), emission=(1,0.81,0.56), emission_strength=3)
            add_plane_decal("Portal", (0.847,1.13), (0,-0.462,0.696), (math.pi/2,0,0), light, parent=face_empty)
        add_beveled_box("Enamel surround",(1.013,0.02,0.145),(0,-0.573,1.355),mat_blue_dark,0.009,4,face_empty)

        # Signboard frieze lettering plate
        add_plane_decal(
            f"{fname}_SignPlate",
            (0.976, 0.124),
            (0, -0.584, 1.355),
            (math.pi / 2, 0, 0),
            sign_mat,
            parent=face_empty,
        )

    # 5. Overhanging signboard frieze box (Z: 1.27 -> 1.44)
    add_beveled_box("SignFrieze", (1.14, 1.14, 0.175), (0, 0, 1.355), mat_blue, bevel_width=0.028, segments=4, parent=root)

    # 6. Stepped beveled roof (2 sculpted tiers)
    add_beveled_box("RoofTier1", (1.022, 1.022, 0.066), (0, 0, 1.458), mat_blue, bevel_width=0.03, segments=4, parent=root)
    add_beveled_box("RoofTier2", (0.91, 0.91, 0.116), (0, 0, 1.539), mat_blue, bevel_width=0.028, segments=4, parent=root)

    # 7. Glowing top beacon lantern
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.105, depth=0.056, location=(0, 0, 1.621))
    collar = bpy.context.active_object
    collar.name = "BeaconCollar"
    bpy.ops.object.shade_smooth()
    collar.data.materials.append(mat_blue)
    collar.parent = root

    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.078, depth=0.15, location=(0, 0, 1.70))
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
            radius=0.006,
            depth=0.155,
            location=(math.cos(ang) * 0.08, math.sin(ang) * 0.08, 1.70),
        )
        bar = bpy.context.active_object
        bar.name = f"BeaconBar_{i}"
        bpy.ops.object.shade_smooth()
        bar.data.materials.append(mat_gold)
        bar.parent = root

    # Rounded blue roof cap dome
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.105, depth=0.035, location=(0, 0, 1.79))
    cap_rim = bpy.context.active_object
    cap_rim.name = "BeaconCapRim"
    bpy.ops.object.shade_smooth()
    cap_rim.data.materials.append(mat_blue)
    cap_rim.parent = root

    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=14, radius=0.083, location=(0, 0, 1.801))
    cap_dome = bpy.context.active_object
    cap_dome.name = "BeaconCapDome"
    cap_dome.scale = (1.0, 1.0, 0.72)
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.shade_smooth()
    cap_dome.data.materials.append(mat_blue)
    cap_dome.parent = root

    root.scale = (0.91, 0.91, 1)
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
    from studio import render, finish
    clear_scene()
    root = build_tardis()
    finish()
    export_glb()
    render(root, OUT_PREVIEW)
