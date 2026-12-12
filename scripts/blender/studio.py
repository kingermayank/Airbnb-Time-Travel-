"""Shared product photography rig. Add studio objects only after glTF export."""

import os

import bpy
from mathutils import Vector


def finish():
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH" and len(obj.data.polygons) > 1:
            bpy.context.view_layer.objects.active = obj
            modifier = obj.modifiers.new("Panel normals", "WEIGHTED_NORMAL")
            modifier.keep_sharp = True
            bpy.ops.object.modifier_apply(modifier=modifier.name)


def render(root, path):
    car = root.name == "DeloreanRoot"
    box = root.name == "TardisRoot"
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    draft = os.getenv("DRAFT")
    scene.cycles.samples = 8 if draft else 40 if box else 96
    scene.cycles.use_denoising = False
    scene.render.resolution_x = scene.render.resolution_y = 512 if draft else 1024
    if box:
        scene.render.resolution_x = 496 if draft else 1984
        scene.render.resolution_y = 536 if draft else 2144
    scene.render.film_transparent = True
    # Slightly wider reconstruction filter for the studio illustration.
    scene.cycles.pixel_filter_type = "BLACKMAN_HARRIS"
    scene.cycles.filter_width = 3.52 if box else 2.4
    scene.world = bpy.data.worlds.new("Soft grey")
    scene.world.color = (0.395, 0.388, 0.487) if box else (0.54, 0.50, 0.47)
    scene.view_settings.look = "AgX - Medium High Contrast"
    target = Vector((0, 0, 0 if car else 0.839 if box else 0.9225))
    for pos, energy, size, color in [
        ((-3, -4, 5), 213 if box else 325 if car else 390, 5, (1, 0.91, 0.82)),
        (
            (2, -4, 3),
            297 if box else 165,
            4,
            (1, 0.89, 0.83) if car else (0.90, 0.95, 1),
        ),
        ((1, 3, 4), 114 if box else 185 if car else 380, 4, (1, 1, 1)),
    ]:
        bpy.ops.object.light_add(type="AREA", location=pos)
        light = bpy.context.object
        light.data.energy, light.data.color = energy, color
        light.data.shape = "RECTANGLE"
        light.data.size, light.data.size_y = size, size * (0.38 if box else 0.74)
        light.rotation_euler = (
            (target - light.location).to_track_quat("-Z", "Y").to_euler()
        )
    bpy.ops.object.camera_add(
        location=(
            (5.73, -9.19, 1.771)
            if car
            else (-4.73, -5.56, 2.594) if box else (0, -7, 0.9225)
        )
    )
    cam = bpy.context.object
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 155
    if car:
        cam.data.shift_x = -0.049
        cam.data.shift_y = 0.25
    if not car:
        cam.data.type = "ORTHO"
        cam.data.ortho_scale = 2.224 if box else 2.666
        cam.data.shift_x = 0.0186 if box else 0.0127
    if box:
        # Soft contact on an otherwise transparent product sheet.
        bpy.ops.mesh.primitive_plane_add(size=1.74, location=(0, 0, -0.002))
        shade = bpy.data.materials.new("Contact falloff")
        shade.use_nodes = True
        nodes, links = shade.node_tree.nodes, shade.node_tree.links
        coords = nodes.new("ShaderNodeTexCoord")
        sep = nodes.new("ShaderNodeSeparateXYZ")
        links.new(coords.outputs["Object"], sep.inputs[0])

        def op(kind, a, b):
            node = nodes.new("ShaderNodeMath")
            node.operation = kind
            links.new(a, node.inputs[0])
            if isinstance(b, (int, float)):
                node.inputs[1].default_value = b
            else:
                links.new(b, node.inputs[1])
            return node.outputs[0]

        dx, dy = [
            op("MAXIMUM", op("SUBTRACT", op("ABSOLUTE", v, 0), 0.51), 0)
            for v in sep.outputs[:2]
        ]
        distance = op("ADD", op("MULTIPLY", dx, dx), op("MULTIPLY", dy, dy))
        density = op(
            "MULTIPLY",
            op("POWER", op("ADD", op("MULTIPLY", distance, 48), 1), -2.5),
            0.52,
        )
        trans = nodes.new("ShaderNodeBsdfTransparent")
        links.new(op("SUBTRACT", op("MULTIPLY", density, -1), -1), trans.inputs[0])
        links.new(trans.outputs[0], nodes.get("Material Output").inputs[0])
        bpy.context.object.data.materials.append(shade)
    scene.camera = cam
    scene.render.filepath = str(path)
    if not draft:
        bpy.ops.wm.save_as_mainfile(
            filepath=str(path.with_suffix(".blend")), compress=True
        )
    bpy.ops.render.render(write_still=True)


def shade_recesses(objects, root_name):
    """Store short-range ambient occlusion as a linear vertex tint on the
    exported parts. Skip moving hinges, glazing and light sources."""
    from math import cos, sin, sqrt
    from mathutils.bvhtree import BVHTree

    verts, faces = [], []
    parts = []
    car = root_name == "DeloreanRoot"
    box = root_name == "TardisRoot"
    reach = 0.12 if car else 0.061 if box else 0.031
    for obj in objects:
        if obj.type != "MESH" or not obj.active_material:
            continue
        if obj.name.startswith(
            ("IrisLeaf", "SpeedHand", "TachHand", "DoorPivot", "Wheel")
        ):
            continue
        mat = obj.active_material.name
        if mat.startswith(
            (
                "Circuit",
                "Speed_",
                "TardisSign",
                "TardisPlaque",
                "TimeStoneEmerald",
                "TardisBeaconGlow",
                "TardisWindowGlow",
            )
        ):
            continue
        first = len(verts)
        verts.extend(obj.matrix_world @ v.co for v in obj.data.vertices)
        faces.extend([first + i for i in f.vertices] for f in obj.data.polygons)
        parts.append((obj, first))
    tree = BVHTree.FromPolygons(verts, faces)
    directions = []
    for j in range(20):
        r = sqrt((j + 0.5) / 20)
        directions.append(
            Vector((cos(j * 2.399963) * r, sin(j * 2.399963) * r, sqrt(1 - r * r)))
        )
    for obj, first in parts:
        mesh = obj.data
        normals = obj.matrix_world.to_3x3().inverted().transposed()
        colors = mesh.color_attributes.new(
            name="Contact", type="BYTE_COLOR", domain="POINT"
        )
        mesh.color_attributes.active_color = colors
        for v in mesh.vertices:
            n = (normals @ v.normal).normalized()
            p = verts[first + v.index] + n * (reach * 0.009)
            rot = n.to_track_quat("Z", "Y")
            shade = 0
            for ray in directions:
                distance = tree.ray_cast(p, rot @ ray, reach)[3]
                if distance is not None:
                    shade += 1 - distance / reach
            a = max(
                0.22 if box else 0.27,
                1 - shade * (0.047 if car else 0.052 if box else 0.036),
            )
            colors.data[v.index].color = (a, a**1.025, a**1.06, 1)


def export_model(path):
    """Batch stationary details in joint space for WebGL, keeping the .blend
    editable. Only temporary copies participate in joins and export."""
    from collections import defaultdict

    scene = bpy.context.scene
    groups = defaultdict(list)
    original = list(scene.objects)
    copied = set()
    for obj in original:
        if (
            obj.type == "MESH"
            and len(obj.material_slots) == 1
            and not obj.children
            and obj.name not in {"SpeedHand", "TachHand", "TimeStoneCore"}
        ):
            groups[obj.parent, obj.active_material].append(obj)
    bpy.ops.object.select_all(action="DESELECT")
    for (parent, mat), objs in groups.items():
        if len(objs) < 2:
            continue
        batch = []
        for obj in objs:
            dup = obj.copy()
            dup.data = obj.data.copy()
            scene.collection.objects.link(dup)
            batch.append(dup)
            copied.add(obj)
        bpy.context.view_layer.update()
        with bpy.context.temp_override(
            active_object=batch[0], selected_editable_objects=batch
        ):
            bpy.ops.object.join()
        batch[0].name = (parent.name if parent else "Body") + " - " + mat.name
        batch[0].select_set(True)
    for obj in original:
        if obj not in copied:
            obj.select_set(True)
    bpy.context.view_layer.update()
    selected = bpy.context.selected_objects
    shade_recesses(selected, next(o.name for o in selected if o.parent is None))
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(path),
        export_format="GLB",
        use_selection=True,
        export_vertex_color="ACTIVE",
        export_materials="EXPORT",
        export_yup=True,
    )
    for obj in selected:
        if obj.type == "MESH" and "Contact" in obj.data.color_attributes:
            obj.data.color_attributes.remove(obj.data.color_attributes["Contact"])
    for obj in list(scene.objects):
        if obj not in original:
            bpy.data.objects.remove(obj, do_unlink=True)
    print(f"Exported {path} ({path.stat().st_size // 1024} KB)")
