"""Shared product photography rig. Add studio objects only after glTF export."""
import bpy
import os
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
    scene.cycles.samples = 8 if draft else 80
    scene.cycles.use_denoising = False
    scene.render.resolution_x = scene.render.resolution_y = 448 if draft else 1024
    scene.render.film_transparent = True
    scene.world = bpy.data.worlds.new("Soft grey")
    scene.world.color = (0.27,0.29,0.34) if box else (0.54, 0.50, 0.47)
    scene.view_settings.look = 'AgX - Medium High Contrast'
    target = Vector((0, 0, 0.598 if car else 0.862 if box else 0.845))
    for pos, energy, size, color in [
        ((-3,-4,5), 192 if box else 390, 5, (1,0.91,0.82)),
        ((2,-4,3), 350 if box else 165, 4, (1,0.89,0.83) if car else (0.85,0.92,1)),
        ((1,3,4), 380, 4, (1,1,1))
    ]:
        bpy.ops.object.light_add(type="AREA", location=pos)
        light = bpy.context.object
        light.data.energy, light.data.color = energy, color
        light.data.shape = "RECTANGLE"
        light.data.size, light.data.size_y = size, size*0.74
        light.rotation_euler = (target-light.location).to_track_quat("-Z","Y").to_euler()
    bpy.ops.object.camera_add(location=(4.43,-6,1.494) if car else (-4.9,-5.4,2.83) if box else (0,-7,1))
    cam = bpy.context.object
    cam.rotation_euler = (target-cam.location).to_track_quat("-Z","Y").to_euler()
    cam.data.lens = 106
    if car:
        cam.data.shift_x = -0.047
    if not car:
        cam.data.type = 'ORTHO'
        cam.data.ortho_scale = 2.215 if box else 2.70
    if box:
        # Soft contact on an otherwise transparent product sheet.
        bpy.ops.mesh.primitive_plane_add(size=1.74, location=(0,0,-0.002))
        shade = bpy.data.materials.new("Contact falloff")
        shade.use_nodes = True
        nodes, links = shade.node_tree.nodes, shade.node_tree.links
        coords = nodes.new('ShaderNodeTexCoord')
        sep = nodes.new('ShaderNodeSeparateXYZ')
        links.new(coords.outputs['Object'],sep.inputs[0])

        def op(kind, a, b):
            node = nodes.new('ShaderNodeMath')
            node.operation = kind
            links.new(a,node.inputs[0])
            if isinstance(b, (int,float)):
                node.inputs[1].default_value = b
            else:
                links.new(b,node.inputs[1])
            return node.outputs[0]

        dx,dy = [op('MAXIMUM',op('SUBTRACT',op('ABSOLUTE',v,0),0.488),0) for v in sep.outputs[:2]]
        distance = op('ADD',op('MULTIPLY',dx,dx),op('MULTIPLY',dy,dy))
        density = op('MULTIPLY',op('POWER',op('ADD',op('MULTIPLY',distance,105),1),-2.5),0.62)
        trans = nodes.new('ShaderNodeBsdfTransparent')
        links.new(op('SUBTRACT',op('MULTIPLY',density,-1),-1),trans.inputs[0])
        links.new(trans.outputs[0],nodes.get('Material Output').inputs[0])
        bpy.context.object.data.materials.append(shade)
    scene.camera = cam
    scene.render.filepath = str(path)
    if not draft:
        bpy.ops.wm.save_as_mainfile(filepath=str(path.with_suffix(".blend")), compress=True)
    bpy.ops.render.render(write_still=True)
