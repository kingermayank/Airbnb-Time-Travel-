"""Shared product photography rig. Add studio objects only after glTF export."""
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
    scene.cycles.samples = 24
    scene.cycles.use_denoising = False
    scene.render.resolution_x = scene.render.resolution_y = 720
    scene.render.film_transparent = True
    scene.world = bpy.data.worlds.new("Soft grey")
    scene.world.color = (0.32, 0.31, 0.30)
    scene.view_settings.look = 'AgX - Medium High Contrast'
    target = Vector((0, 0, 0.64 if car else 0.90))
    for pos, energy, size, color in [
        ((-3,-4,5), 340, 4, (1,0.91,0.82)),
        ((4,-2,2), 100, 3, (0.78,0.88,1)),
        ((1,3,4), 440, 3, (1,1,1))
    ]:
        bpy.ops.object.light_add(type="AREA", location=pos)
        light = bpy.context.object
        light.data.energy, light.data.color = energy, color
        light.data.shape = "RECTANGLE"
        light.data.size, light.data.size_y = size, size*0.45
        light.rotation_euler = (target-light.location).to_track_quat("-Z","Y").to_euler()
    bpy.ops.object.camera_add(location=(3.8,-6,2.55) if car else (-4.5,-5.8,2.95) if box else (0,-7,1))
    cam = bpy.context.object
    cam.rotation_euler = (target-cam.location).to_track_quat("-Z","Y").to_euler()
    cam.data.lens = 89 if car else 94 if box else 88
    scene.camera = cam
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
