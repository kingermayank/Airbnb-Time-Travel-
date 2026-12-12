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
    scene.cycles.filter_width = 3.25 if box else 2.4
    scene.world = bpy.data.worlds.new("Soft grey")
    scene.world.color = (0.36, 0.365, 0.42) if box else (0.54, 0.50, 0.47)
    scene.view_settings.look = "AgX - Medium High Contrast"
    target = Vector((0, 0, 0 if car else 0.83 if box else 0.9225))
    for pos, energy, size, color in [
        ((-3, -4, 5), 213 if box else 325 if car else 390, 5, (1, 0.91, 0.82)),
        ((2, -4, 3), 297 if box else 165, 4, (1, 0.89, 0.83) if car else (0.90, 0.95, 1)),
        ((1, 3, 4), 80 if box else 185 if car else 380, 4, (1, 1, 1)),
    ]:
        bpy.ops.object.light_add(type="AREA", location=pos)
        light = bpy.context.object
        light.data.energy, light.data.color = energy, color
        light.data.shape = "RECTANGLE"
        light.data.size, light.data.size_y = size, size * (0.38 if box else 0.74)
        light.rotation_euler = (target - light.location).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.camera_add(
        location=(5.73, -9.19, 1.771) if car else (-4.73, -5.56, 2.77) if box else (0, -7, 0.9225)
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

        dx, dy = [op("MAXIMUM", op("SUBTRACT", op("ABSOLUTE", v, 0), 0.51), 0) for v in sep.outputs[:2]]
        distance = op("ADD", op("MULTIPLY", dx, dx), op("MULTIPLY", dy, dy))
        density = op("MULTIPLY", op("POWER", op("ADD", op("MULTIPLY", distance, 48), 1), -2.5), 0.52)
        trans = nodes.new("ShaderNodeBsdfTransparent")
        links.new(op("SUBTRACT", op("MULTIPLY", density, -1), -1), trans.inputs[0])
        links.new(trans.outputs[0], nodes.get("Material Output").inputs[0])
        bpy.context.object.data.materials.append(shade)
    scene.camera = cam
    scene.render.filepath = str(path)
    if not draft:
        bpy.ops.wm.save_as_mainfile(filepath=str(path.with_suffix(".blend")), compress=True)
    bpy.ops.render.render(write_still=True)
