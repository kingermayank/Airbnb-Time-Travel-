"""Sculpt and render the emergency extraction bell jar.
blender -b -t 2 -P scripts/blender/build_butterfly.py -- /tmp/recall [size] [samples] [frames...]
Production bake (ImageMagick 6+):
blender -b -t 2 -P scripts/blender/build_butterfly.py -- /tmp/recall 256 56
montage /tmp/recall/{00..23}.png -tile 6x4 -background none -geometry 224x224+0+0 \
  -define webp:alpha-quality=70 -quality 84 public/images/extraction.webp
Frames 0..22 are the glide. Frame 23 has exactly the same resting pose as
frame 22, with the glass present. The UI dissolves between those two frames.
"""

import sys
import math
from pathlib import Path
import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1 :]
out = Path(args[0])
out.mkdir(parents=True, exist_ok=True)
size = int(args[1]) if len(args) > 1 else 240
samples = int(args[2]) if len(args) > 2 else 56
frames = list(map(int, args[3:])) or range(24)
sin, cos, pi = math.sin, math.cos, math.pi
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.render.resolution_x = scene.render.resolution_y = size
scene.render.resolution_percentage = 100
scene.cycles.samples = samples
scene.cycles.max_bounces = 3
scene.cycles.use_denoising = False
scene.render.film_transparent = True
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.world = bpy.data.worlds.new("Studio")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.62, 0.67, 0.8, 1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.48


def rgba(code):
    return tuple((int(code[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1,)


def clay(code, rough=0.45, metal=0, grain=0):
    m = bpy.data.materials.new(code)
    m.use_nodes = True
    nodes, link = m.node_tree.nodes, m.node_tree.links.new
    p = nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = rgba(code)
    p.inputs["Metallic"].default_value = metal
    p.inputs["Roughness"].default_value = rough
    if grain:
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 80
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = grain
        bump.inputs["Distance"].default_value = 0.018
        link(noise.outputs[0], bump.inputs["Height"])
        link(bump.outputs[0], p.inputs["Normal"])
    return m


def glass():
    m = clay("91dceb", 0.102, 0.32)
    nodes, link = m.node_tree.nodes, m.node_tree.links.new
    trans = nodes.new("ShaderNodeBsdfTransparent")
    mix = nodes.new("ShaderNodeMixShader")
    curve = nodes.new("ShaderNodeLayerWeight")
    ramp = nodes.new("ShaderNodeValToRGB")
    r = ramp.color_ramp
    r.elements[0].color = (0.035,) * 3 + (1,)
    r.elements[1].color = (0.97,) * 3 + (1,)
    for t, v in ((0.32, 0.044), (0.67, 0.19), (0.91, 0.68)):
        r.elements.new(t).color = (v, v, v, 1)
    link(curve.outputs["Facing"], ramp.inputs[0])
    link(ramp.outputs[0], mix.inputs[0])
    link(trans.outputs[0], mix.inputs[1])
    link(nodes["Principled BSDF"].outputs[0], mix.inputs[2])
    link(mix.outputs[0], nodes["Material Output"].inputs[0])
    return m


bronze = clay("ad602a", 0.32, 0.48)
gold = clay("f9b856", 0.26, 0.56)
rim = clay("66392b", 0.44)
cream = clay("fff0bc", 0.44)
black = clay("231926", 0.23)
cocoa = clay("532830", 0.48)
pollen = clay("ffad21", 0.35)
pink = clay("ff7c73")
moss = clay("82af50", 0.62, 0, 0.22)
green = clay("49894a")
lime = clay("adde5d")
jade = clay("4ba770")
white = clay("ffffff", 0.22)
shell = glass()
coral = clay("c63627", 0.46, 0, 0.07)
peach = clay("ff641f", 0.48, 0, 0.09)
butter = clay("ffb125")
turquoise = clay("408a91", 0.28, 0.4)


def finish(o, mat, parent=None):
    if parent:
        o.parent = parent
    if mat:
        o.data.materials.append(mat)
    if o.type == "MESH":
        for p in o.data.polygons:
            p.use_smooth = True
    return o


def group(label, parent=None):
    o = bpy.data.objects.new(label, None)
    scene.collection.objects.link(o)
    return finish(o, None, parent)


def ball(pos, r, mat, parent=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=40, ring_count=24, location=pos, rotation=rot
    )
    o = bpy.context.object
    o.scale = (r, r, r) if isinstance(r, (float, int)) else r
    return finish(o, mat, parent)


def lathe(profile, mat, parent=None):
    n = 120
    vertices = [
        (r * cos(i * 2 * pi / n), r * sin(i * 2 * pi / n), z)
        for r, z in profile
        for i in range(n)
    ]
    faces = [
        (i + j, (i + 1) % n + j, (i + 1) % n + n + j, i + n + j)
        for j in range(0, len(vertices) - n, n)
        for i in range(n)
    ]
    mesh = bpy.data.meshes.new("Turned")
    mesh.from_pydata(vertices, [], faces)
    o = bpy.data.objects.new(mat.name, mesh)
    scene.collection.objects.link(o)
    return finish(o, mat, parent)


def line(points, thickness, mat, parent=None):
    c = bpy.data.curves.new("Thread", "CURVE")
    c.dimensions = "3D"
    c.resolution_u = 10
    c.bevel_depth = thickness
    c.bevel_resolution = 4
    spl = c.splines.new("BEZIER")
    spl.bezier_points.add(len(points) - 1)
    for b, coord in zip(spl.bezier_points, points):
        b.co = coord
        b.handle_left_type = b.handle_right_type = "AUTO"
    o = bpy.data.objects.new("Detail", c)
    scene.collection.objects.link(o)
    return finish(o, mat, parent)


def ring(radius, width, z, mat, parent=None):
    bpy.ops.mesh.primitive_torus_add(
        major_segments=96,
        minor_segments=12,
        major_radius=radius,
        minor_radius=width,
        location=(0, 0, z),
    )
    return finish(bpy.context.object, mat, parent)


# A little landscaped island seated in a turned brass foot.
lathe(
    [
        (0, 0.025),
        (1.19, 0.025),
        (1.26, 0.04),
        (1.31, 0.085),
        (1.31, 0.12),
        (1.26, 0.16),
        (1.26, 0.24),
        (1.21, 0.29),
        (0, 0.29),
    ],
    bronze,
)
ring(1.26, 0.034, 0.135, rim)
ring(1.28, 0.048, 0.215, gold)
ring(1.26, 0.026, 0.055, gold)
ball((0, 0, 0.29), (1.196, 1.18, 0.245), moss)
for i, (x, y, z, s) in enumerate(
    [
        (-0.79, -0.12, 0.51, 0.32),
        (-0.59, 0.31, 0.5, 0.38),
        (0.82, 0.04, 0.5, 0.3),
        (0.58, -0.52, 0.42, 0.22),
        (-0.64, -0.55, 0.4, 0.18),
        (0.6, 0.48, 0.55, 0.42),
        (0.11, -0.72, 0.4, 0.19),
    ]
):
    for k in range(-1, 2):
        ball(
            (x + 0.34 * s * k, y, z),
            (0.34 * s, 0.23 * s, s * (1 if k == 0 else 0.85)),
            (green, jade, lime)[(i + k) % 3],
            None,
            (0.45 * k, 0.78 * k - 0.15, 0),
        )
for x, y, z, r in [
    (-0.75, -0.43, 0.59, 0.082),
    (0.70, -0.27, 0.6, 0.102),
    (0.31, -0.75, 0.475, 0.068),
    (-0.42, 0.47, 0.66, 0.07),
]:
    for i in range(5):
        ax, ay = sin(i * 2 * pi / 5) * r, cos(i * 2 * pi / 5) * r
        ball((x + ax, y + ay * 0.48, z + ay * 0.88), 0.75 * r, cream)
    ball((x, y - 0.48 * r, z + 0.25 * r), 0.8 * r, pollen)

# A little landing flower. Its petals take the weight of the butterfly.
flower = group("Landing flower")
for i in range(8):
    a = i * pi / 4
    ball(
        (0.147 * sin(a), 0.147 * cos(a), 0),
        (0.081, 0.132, 0.061),
        cream,
        flower,
        (0.08, 0, -a),
    )
ball((0, 0, 0.022), (0.135, 0.135, 0.072), pollen, flower)
ball((0, -0.04, 0.565), (0.06, 0.06, 0.135), green)
for sign in (-1, 1):
    ball(
        (0.147 * sign, -0.028, 0.559),
        (0.178, 0.079, 0.064),
        jade if sign == 1 else green,
        None,
        (0, -sign * 0.28, 0),
    )

body = group("Skipper")
body.scale = (0.7,) * 3
ball((0, 0, -0.14), (0.139, 0.143, 0.37), cocoa, body)
for i in range(2):
    ball(
        (0, 0, -0.32 + i * 0.155),
        (0.127 + 0.016 * i, 0.135 + 0.015 * i, 0.073),
        butter,
        body,
    )
ball((0, -0.084, 0.13), (0.23, 0.213, 0.219), cocoa, body)
wings = []
for side in (-1, 1):

    def at(x, y, z):
        return (side * x, y, z)

    ball(at(0.096, -0.27, 0.165), (0.039, 0.036, 0.054), black, body)
    ball((side * 0.098 - 0.009, -0.302, 0.183), 0.012, white, body)
    ball(
        at(0.147, -0.239, 0.082), (0.046, 0.017, 0.022), pink, body, (0, 0, side * 0.6)
    )
    line(
        [at(0.067, -0.07, 0.29), at(0.11, -0.065, 0.46), at(0.226, -0.1, 0.543)],
        0.019,
        cocoa,
        body,
    )
    ball(at(0.226, -0.1, 0.543), 0.045, cocoa, body)
    wing = group("Wing", body)
    wings.append((side, wing))
    # Elongated, turned lozenges with inset patches and tiny sugar dots.
    for lower in (True, False):
        lobe = group("Hindwing" if lower else "Forewing", wing)
        lobe.location = at(
            0.395 if lower else 0.47, 0.057 if lower else 0, -0.223 if lower else 0.24
        )
        lobe.rotation_euler[1] = side * (-0.92 if lower else 0.76)
        a, b = (0.304, 0.429) if lower else (0.34, 0.619)
        ball((0, 0, 0), (a, 0.117, b), coral, lobe)
        ball(at(-0.009, -0.034, -0.044), (0.9 * a, 0.112, 0.856 * b), peach, lobe)
        ball(at(0.015, -0.078, -0.099), (0.65 * a, 0.086, 0.58 * b), butter, lobe)
        ball(at(0.024, -0.115, -0.132), (0.38 * a, 0.064, 0.38 * b), cream, lobe)
        for i in range(-1, 2):
            ball(
                at(i * 0.136, -0.091, b * (0.73 - 0.15 * abs(i))),
                (0.046, 0.029, 0.067 if i == 0 else 0.048),
                cream,
                lobe,
            )
    ball(
        at(0.083, -0.139, -0.066),
        (0.043, 0.054, 0.094),
        cocoa,
        body,
        (0, -side * 0.42, 0),
    )

hood = group("Bell")
R = 1.237
profile = [(R, 0.265), (R, 1.38)] + [
    (R * cos(i * pi / 96), 1.38 + R * sin(i * pi / 96)) for i in range(1, 49)
]
bell = lathe([(r, z - 0.265) for r, z in profile], shell, hood)
ring(1.234, 0.024, 0.009, turquoise, hood)
ring(1.235, 0.013, 0.044, white, hood)
cap = group("Finial", hood)
cap.location.z = 2.365
ball((0, 0, 0), (0.208, 0.208, 0.073), bronze, cap)
ball((0, 0, 0.028), (0.172, 0.172, 0.06), gold, cap)
ball((0, 0, 0.145), 0.129, gold, cap)
# Two narrow reflected softboxes on the curved glass.
for theta, alt, span, width in [
    (-2.54, 0.37, 0.47, 0.043),
    (-2.54, 0.19, 0.016, 0.037),
    (-0.5, 0.19, 0.25, 0.022),
]:

    def point(ang):
        return (
            R * cos(ang) * cos(theta),
            R * cos(ang) * sin(theta),
            1.115 + R * sin(ang),
        )

    line([point(alt + span * i / 6) for i in range(7)], width, white, hood)
    for a in [alt, alt + span]:
        ball(point(a), width, white, hood)


def point_at(obj, p):
    obj.rotation_euler = (Vector(p) - obj.location).to_track_quat("-Z", "Y").to_euler()


bpy.ops.object.camera_add(location=(0, -10, 4.1))
cam = bpy.context.object
cam.data.type = "ORTHO"
cam.data.ortho_scale = 3.51
point_at(cam, (0, 0, 1.31))
scene.camera = cam
for pos, energy, size_l, col in [
    ((-4, -5, 7), 660, 4.5, (1, 0.87, 0.76)),
    ((4, -2, 4), 320, 3.5, (0.77, 0.89, 1)),
    ((1, 4, 6), 755, 3, (1, 0.91, 0.75)),
]:
    bpy.ops.object.light_add(type="AREA", location=pos)
    l = bpy.context.object
    l.data.energy = energy
    l.data.shape = "DISK"
    l.data.size = size_l
    l.data.color = col
    point_at(l, (0, 0, 1.24))


def ease(t):
    t = max(0, min(1, t))
    return t * t * (3 - 2 * t)


# The shelter appears only after the butterfly comes to rest. Its silhouette
# never sweeps through the wings, even if the visitor reverses mid-flight.
hood.location.z = 0.265
for f in frames:
    glide = ease(f / 17)
    settle = ease((f - 16) / 3) - ease((f - 19) / 3)
    flower.location = (0, -0.04, 0.66 - 0.028 * settle)
    body.location = (
        -0.29 * (1 - glide),
        -0.04 - 0.12 * (1 - glide),
        1.105 + 0.31 * (1 - glide) + 0.09 * sin(pi * glide) - 0.028 * settle,
    )
    body.rotation_euler = (-0.13, 0.16 * (1 - glide), 0.22 - 0.34 * glide)
    # One slow unfurl on approach, then tuck in. No cyclic flapping.
    fold = 0.54 - 0.37 * ease(f / 9) + 0.44 * ease((f - 9) / 12)
    for side, wing in wings:
        wing.rotation_euler[2] = side * fold
    for part in hood.children_recursive:
        part.hide_render = f != 23
    scene.render.filepath = str(out / ("%02d.png" % f))
    bpy.ops.render.render(write_still=True)
