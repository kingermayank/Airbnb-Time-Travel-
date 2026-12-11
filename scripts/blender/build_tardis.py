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
    mat_blue = make_principled_mat("TardisBlue", (0.015, 0.058, 0.185), roughness=0.25, metallic=0.04, coat=0.55)
    mat_blue_dark = make_principled_mat("TardisBlueDark", (0.006, 0.022, 0.076), roughness=0.34, metallic=0.05, coat=0.38)
    mat_gold = make_principled_mat("TardisGold", (0.68, 0.44, 0.08), roughness=0.22, metallic=0.88, coat=0.28)
    mat_window = make_principled_mat(
        "TardisWindowGlow",
        (1.0, 0.78, 0.26),
        roughness=0.14,
        emission=(1.0, 0.70, 0.18),
        emission_strength=2.1,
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
    add_beveled_box("InnerCore", (0.94, 0.94, 1.18), (0, 0, 0.71), mat_blue_dark, bevel_width=0.015, segments=2, parent=root)

    # 3. Four rounded corner pillars
    pillar_offset = 0.485
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_beveled_box(
                f"CornerPost_{sx}_{sy}",
                (0.145, 0.145, 1.22),
                (sx * pillar_offset, sy * pillar_offset, 0.72),
                mat_blue,
                bevel_width=0.036,
                segments=4,
                parent=root,
            )

    # 4. Build all 4 sides with recessed panels, vertical center stile, and glowing 6-pane windows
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

        # Horizontal rails & vertical center divider molding on outer face (y = -0.495)
        y_frame = -0.495
        # Center vertical door stile
        add_beveled_box(f"{fname}_CenterStile", (0.068, 0.06, 1.16), (0, y_frame, 0.70), mat_blue, bevel_width=0.014, segments=3, parent=face_empty)
        # Bottom & top horizontal door rails + mid rails separating panels
        for rail_z, rail_h in [(0.155, 0.065), (0.48, 0.055), (0.82, 0.058), (1.22, 0.055)]:
            add_beveled_box(f"{fname}_Rail_{rail_z:.2f}", (0.86, 0.058, rail_h), (0, y_frame, rail_z), mat_blue, bevel_width=0.014, segments=3, parent=face_empty)

        # Left & right outer panel frames
        for sx in (-1, 1):
            add_beveled_box(f"{fname}_SideStile_{sx}", (0.052, 0.056, 1.14), (sx * 0.40, y_frame, 0.70), mat_blue, bevel_width=0.012, segments=2, parent=face_empty)

            # Lower 2 rows of recessed raised inner panels
            for pz, ph in [(0.315, 0.24), (0.65, 0.25)]:
                add_beveled_box(
                    f"{fname}_Panel_{sx}_{pz:.2f}",
                    (0.28, 0.025, ph),
                    (sx * 0.215, -0.476, pz),
                    mat_blue,
                    bevel_width=0.008,
                    segments=2,
                    parent=face_empty,
                )

            # Warm glowing top window pane (z = 1.02)
            win = add_beveled_box(
                f"TardisWindows_{fname}_{sx}",
                (0.295, 0.022, 0.305),
                (sx * 0.215, -0.478, 1.02),
                mat_window,
                bevel_width=0.004,
                segments=2,
                parent=face_empty,
            )
            # Crisp 3D mullion grid (1 horizontal + 2 vertical bars = 6 panes!)
            add_beveled_box(f"{fname}_MullionH_{sx}", (0.31, 0.028, 0.016), (sx * 0.215, -0.495, 1.02), mat_blue, bevel_width=0.006, segments=2, parent=face_empty)
            for mx in (-0.05, 0.05):
                add_beveled_box(f"{fname}_MullionV_{sx}_{mx:.2f}", (0.014, 0.028, 0.32), (sx * 0.215 + mx, -0.495, 1.02), mat_blue, bevel_width=0.005, segments=2, parent=face_empty)

        # Front door brass plaque, curved handle, and keyhole lock
        if is_front:
            # Left door gold plaque
            add_beveled_box("BrassPlaqueBase", (0.20, 0.026, 0.24), (-0.215, -0.495, 0.65), mat_gold, bevel_width=0.007, segments=2, parent=face_empty)
            add_plane_decal("BrassPlaqueFace", (0.185, 0.225), (-0.215, -0.509, 0.65), (math.pi / 2, 0, 0), mat_plaque, parent=face_empty)

            # Right door curved gold C-handle
            bpy.ops.mesh.primitive_torus_add(
                major_radius=0.055,
                minor_radius=0.013,
                major_segments=20,
                minor_segments=10,
                location=(0.068, -0.525, 0.64),
                rotation=(0, math.pi / 2, 0),
            )
            handle = bpy.context.active_object
            handle.name = "BrassHandle"
            bpy.ops.object.shade_smooth()
            handle.data.materials.append(mat_gold)
            handle.parent = face_empty

            # Right door round gold lock medallion
            bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.036, depth=0.022, location=(0.20, -0.505, 0.65), rotation=(math.pi / 2, 0, 0))
            lock = bpy.context.active_object
            lock.name = "BrassLock"
            bpy.ops.object.shade_smooth()
            lock.data.materials.append(mat_gold)
            lock.parent = face_empty

            # Split the front joinery into two independently hinged leaves.
            for piece in list(face_empty.children):
                if piece.name.startswith(("Front_Rail", "Front_CenterStile")):
                    bpy.data.objects.remove(piece, do_unlink=True)
            for side in (-1, 1):
                hinge = bpy.data.objects.new("DoorWest" if side < 0 else "DoorEast", None)
                bpy.context.scene.collection.objects.link(hinge)
                hinge.parent = face_empty
                hinge.location = (side*0.426, -0.525, 0)
                for piece in list(face_empty.children):
                    if piece.type == "MESH" and piece.location.x * side > 0:
                        piece.parent = hinge
                        piece.location -= hinge.location
                add_beveled_box("DoorBacking", (0.424,0.018,1.14), (-side*0.213,0.051,0.70),
                                mat_blue_dark, 0.005, parent=hinge)
                add_beveled_box("MeetingStile", (0.036,0.062,1.14), (-side*0.405,0.03,0.70),
                                mat_blue, 0.006, parent=hinge)
                for z in (0.16,0.48,0.82,1.225):
                    add_beveled_box("CrossRail", (0.344,0.058,0.06), (-side*0.218,0.03,z),
                                    mat_blue, 0.008, parent=hinge)
            light = make_principled_mat("Threshold", (1,0.81,0.56), emission=(1,0.81,0.56), emission_strength=3)
            add_plane_decal("Portal", (0.847,1.13), (0,-0.472,0.696), (math.pi/2,0,0), light, parent=face_empty)
            add_beveled_box("KeySlot", (0.011,0.006,0.03), (-0.226,0.007,0.65),
                            mat_blue_dark, 0.002, parent=hinge)

        # Signboard frieze lettering plate
        add_plane_decal(
            f"{fname}_SignPlate",
            (0.92, 0.135),
            (0, -0.578, 1.355),
            (math.pi / 2, 0, 0),
            sign_mat,
            parent=face_empty,
        )

    # 5. Overhanging signboard frieze box (Z: 1.27 -> 1.44)
    add_beveled_box("SignFrieze", (1.14, 1.14, 0.175), (0, 0, 1.355), mat_blue, bevel_width=0.028, segments=4, parent=root)

    # 6. Stepped beveled roof (2 sculpted tiers)
    add_beveled_box("RoofTier1", (0.98, 0.98, 0.10), (0, 0, 1.485), mat_blue, bevel_width=0.03, segments=4, parent=root)
    add_beveled_box("RoofTier2", (0.72, 0.72, 0.08), (0, 0, 1.56), mat_blue, bevel_width=0.028, segments=4, parent=root)

    # 7. Glowing top beacon lantern
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.115, depth=0.04, location=(0, 0, 1.615))
    collar = bpy.context.active_object
    collar.name = "BeaconCollar"
    bpy.ops.object.shade_smooth()
    collar.data.materials.append(mat_blue)
    collar.parent = root

    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.088, depth=0.15, location=(0, 0, 1.70))
    beacon_glass = bpy.context.active_object
    beacon_glass.name = "TardisBeaconGlass"
    bpy.ops.object.shade_smooth()
    beacon_glass.data.materials.append(mat_beacon)
    beacon_glass.parent = root

    # 4 tiny vertical lantern cage bars
    for i in range(4):
        ang = i * (math.pi / 2) + math.pi / 4
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=10,
            radius=0.011,
            depth=0.155,
            location=(math.cos(ang) * 0.09, math.sin(ang) * 0.09, 1.70),
        )
        bar = bpy.context.active_object
        bar.name = f"BeaconBar_{i}"
        bpy.ops.object.shade_smooth()
        bar.data.materials.append(mat_gold)
        bar.parent = root

    # Rounded blue roof cap dome
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.112, depth=0.042, location=(0, 0, 1.79))
    cap_rim = bpy.context.active_object
    cap_rim.name = "BeaconCapRim"
    bpy.ops.object.shade_smooth()
    cap_rim.data.materials.append(mat_blue)
    cap_rim.parent = root

    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=14, radius=0.095, location=(0, 0, 1.815))
    cap_dome = bpy.context.active_object
    cap_dome.name = "BeaconCapDome"
    cap_dome.scale = (1.0, 1.0, 0.72)
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.shade_smooth()
    cap_dome.data.materials.append(mat_blue)
    cap_dome.parent = root

    root.scale = (0.86, 0.86, 1)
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
