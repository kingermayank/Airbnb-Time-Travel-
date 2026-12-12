#!/usr/bin/env python3
"""
Blender Python script to sculpt a sleek, studio-grade stylized miniature 3D DeLorean DMC-12
matching public/images/vehicles/delorean.png and export public/models/delorean.glb.

Key visual fidelity features:
  - True linear RGB satin brushed stainless steel, dark charcoal bumpers/tires, glossy tinted glass
  - Sleek tapered wedge nose, flush sloped windshield with slender A-pillars, fastback louvers
  - Articulated LeftDoorPivot & RightDoorPivot swinging UPWARD like genuine gull-wings (77 deg open!)
  - Multi-spoke turbine alloy wheels & cozy visible leather bucket seats + steering wheel inside
"""
import math
from pathlib import Path
import bpy
import bmesh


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
    from craft import loft
    loops = []
    for y,w,t,base,top in slices:
        # Rounded fender shoulders and a continuous crown over the bonnet.
        half = [(w-0.054,base),(w-0.019,base+0.027),(w-0.006,base+0.062),
                (w,base+0.122),(t+0.027,top-0.064),(t+0.018,top-0.031),
                (t,top-0.009),(t-0.038,top),(t-0.095,top+0.003)]
        loops.append([(x,y,z) for x,z in half]+[(-x,y,z) for x,z in reversed(half)])
    return loft(name,parent,loops,mat,bevel_width)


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

    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.225, depth=0.17, location=(0, 0, 0), rotation=(0, math.pi / 2, 0))
    tire = bpy.context.active_object
    tire.name = f"{name}_Tire"
    bev = tire.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.046
    bev.segments = 6
    bpy.ops.object.modifier_apply(modifier=bev.name)
    bpy.ops.object.shade_smooth()
    tire.data.materials.append(mat_tire)
    tire.parent = wheel

    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.142, depth=0.178, location=(0, 0, 0), rotation=(0, math.pi / 2, 0))
    rim = bpy.context.active_object
    rim.name = f"{name}_Rim"
    bpy.ops.object.shade_smooth()
    rim.data.materials.append(mat_tire)
    rim.parent = wheel

    outer_x = side_sign * 0.089
    for i in range(28):
        ang = (i / 28.0) * math.pi * 2
        sy = math.cos(ang) * 0.082
        sz = math.sin(ang) * 0.082
        add_box(
            f"{name}_Spoke_{i}",
            (0.012, 0.095, 0.009),
            (outer_x, sy, sz),
            mat_rim,
            bevel=0.003,
            segments=2,
            rot=(ang, 0, 0),
            parent=wheel,
        )

    bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.051, depth=0.024, location=(outer_x + side_sign * 0.004, 0, 0), rotation=(0, math.pi / 2, 0))
    cap = bpy.context.active_object
    cap.name = f"{name}_Cap"
    bpy.ops.object.shade_smooth()
    cap.data.materials.append(mat_hub)
    cap.parent = wheel

    for radius, thickness, material in [(0.137, 0.012, mat_rim), (0.162, 0.003, mat_tire), (0.052, 0.004, mat_rim)]:
        bpy.ops.mesh.primitive_torus_add(major_radius=radius, minor_radius=thickness,
            minor_segments=8, location=(outer_x, 0, 0), rotation=(0, math.pi/2, 0))
        ring = bpy.context.object
        ring.parent = wheel
        ring.data.materials.append(material)
        bpy.ops.object.shade_smooth()
    # Keep the turbine vanes as a single rotating submesh.
    bpy.ops.object.select_all(action='DESELECT')
    for spoke in wheel.children:
        if spoke.name.startswith(name+"_Spoke"):
            spoke.select_set(True)
            bpy.context.view_layer.objects.active = spoke
    bpy.ops.object.join()
    bpy.context.object.name = name+"_Turbine"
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
        (s * 0.155, 0.019, s * 0.14, -0.022),
        (s * 0.223, -0.004, s * 0.205, -0.038),
        (s * 0.268, -0.034, s * 0.229, -0.061),
        (s * 0.35, -0.245, s * 0.30, -0.255),
        (s * 0.379, -0.308, s * 0.336, -0.324),
        (s * 0.397, -0.362, s * 0.349, -0.370),
        (s * 0.403, -0.413, s * 0.355, -0.413),
        (s * 0.393, -0.505, s * 0.335, -0.500),
        (s * 0.35, -0.545, s * 0.320, -0.530),
    ]

    # Front and rear door profiles.
    # We build the continuous outer shell first, then place flush window frame & recessed glass on the sloped upper slope.
    y_slices = [
        (-0.376, 0.98),  # front edge slightly tapered
        (-0.05, 1.00),
        (0.24, 1.00),
        (0.318, 1.0),   # rear edge
    ]

    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)

    bm = bmesh.new()
    # Closed loop around profile (outer path forward, inner path backward)
    loops = []
    for (y_pos, x_scale) in y_slices:
        # The leading edge follows the windshield rake down to the beltline.
        def edge(z):
            return y_pos + (0.27 * max(0, min(1, (z+0.26)/0.26)) if y_pos < -0.3 else 0)
        loop_verts = []
        for (ox, oz, _ix, _iz) in profile:
            loop_verts.append(bm.verts.new((ox * x_scale, edge(oz), oz)))
        for (_ox, _oz, ix, iz) in reversed(profile):
            loop_verts.append(bm.verts.new((ix * x_scale, edge(iz), iz)))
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
      - open_angle = -side_sign * radians(77) lifts BOTH wings cleanly UPWARD!
      - closed_angle = 0 seals flush with the roof, windshield pillar, hood, and side sill!
    """
    s = side_sign
    pivot = bpy.data.objects.new(name, None)
    pivot.location = (s * 0.13, 0.04, 0.835)
    pivot.parent = parent
    bpy.context.scene.collection.objects.link(pivot)

    # 1. Continuous sculpted curved door body shell (roof -> window pillar -> lower skin)
    build_curved_door_shell(f"{name}_Shell", s, mat_body, pivot)

    # Inset glazing follows the shoulder slope and the A-pillar.
    for inset, offset, material in [(0,0.008,mat_trim),(0.018,0.011,mat_glass)]:
        pane = bpy.data.meshes.new("Side glass")
        outline = [(-0.105+inset,-0.038-inset),(0.28-inset,-0.038-inset),
                   (0.28-inset,-0.225+inset),(-0.293+2*inset,-0.225+inset)]
        pane.from_pydata([(s*(0.25+offset-(z+0.015)*0.10/0.23),y,z) for y,z in outline],
                         [], [(0,3,2,1) if s>0 else (0,1,2,3)])
        glass = bpy.data.objects.new(name+"_Pane", pane)
        bpy.context.scene.collection.objects.link(glass)
        pane.materials.append(material)
        glass.parent = pivot

    # 3. Cozy matte dark interior door card on the underside of the gull-wing (visible when open!)
    add_box(
        f"{name}_InnerCard",
        (0.067, 0.495, 0.192),
        (s * 0.334, 0.0, -0.384),
        mat_dark,
        bevel=0.037,
        segments=5,
        parent=pivot,
    )

    add_box(name+"_Liner",(0.19,0.39,0.036),(s*0.119,0.086,-0.022),mat_dark,
            bevel=0.015,segments=4,parent=pivot)
    add_box(name+"_Armrest",(0.072,0.342,0.057),(s*0.291,0.02,-0.374),mat_trim,
            bevel=0.026,segments=5,parent=pivot)
    # 4. Iconic matte black mid-door rub strip
    add_box(
        f"{name}_RubStrip",
        (0.012, 0.59, 0.019),
        (s * 0.397, 0.0, -0.467),
        mat_trim,
        bevel=0.006,
        segments=2,
        parent=pivot,
    )

    # 5. Sculpted black aero side mirror perched on the front shoulder of the door (matching delorean.png!)
    add_box(
        f"{name}_MirrorStalk",
        (0.06, 0.06, 0.05),
        (s * 0.382, -0.23, -0.255),
        mat_trim,
        bevel=0.008,
        segments=2,
        parent=pivot,
    )
    add_box(
        f"{name}_MirrorHousing",
        (0.127, 0.096, 0.075),
        (s * 0.427, -0.23, -0.245),
        mat_trim,
        bevel=0.029,
        segments=5,
        parent=pivot,
    )

    # Export in iconic OPEN gull-wing pose matching delorean.png!
    pivot.rotation_euler = (0, -s * math.radians(77), 0)
    return pivot


def build_delorean():
    # True linear RGB PBR materials matching delorean.png's warm satin brushed stainless steel!
    mat_body = make_mat("DeloreanSteel", (0.304, 0.26, 0.234), roughness=0.46, metallic=0.38, coat=0.16)
    mat_bumper = make_mat("DeloreanBumper", (0.031, 0.025, 0.021), roughness=0.50, metallic=0.10)
    mat_dark = make_mat("DeloreanInterior", (0.032, 0.032, 0.036), roughness=0.68, metallic=0.04)
    mat_seat = make_mat("DeloreanLeather", (0.083, 0.069, 0.067), roughness=0.54, metallic=0.06)
    mat_tire = make_mat("DeloreanTire", (0.022, 0.016, 0.013), roughness=0.80, metallic=0.02)
    mat_rim = make_mat("DeloreanRim", (0.306, 0.251, 0.21), roughness=0.45, metallic=0.41)
    mat_hub = make_mat("DeloreanHub", (0.27, 0.227, 0.199), roughness=0.30, metallic=0.70)
    mat_glass = make_mat("DeloreanGlass", (0.057, 0.044, 0.04), roughness=0.26, metallic=0.18, coat=0.38)
    mat_headlight = make_mat("DeloreanHeadlight", (0.61, 0.574, 0.51), roughness=0.12, emission=(1.0, 0.94, 0.78), emission_strength=0.12)
    mat_amber = make_mat("DeloreanAmber", (0.489, 0.106, 0.022), roughness=0.22, emission=(1.0, 0.32, 0.02), emission_strength=0.06)
    mat_tail = make_mat("DeloreanTaillight", (0.72, 0.035, 0.02), roughness=0.20, emission=(0.95, 0.06, 0.02), emission_strength=1.1)
    mat_grille = make_textured_mat("DeloreanGrille", TEX_DIR / "delorean_grille.png", roughness=0.44, metallic=0.22)

    root = bpy.data.objects.new("DeloreanRoot", None)
    bpy.context.scene.collection.objects.link(root)

    # 1. Lower dark underbody floorpan
    add_box("ChassisFloor", (0.94, 2.08, 0.11), (0, 0.02, 0.20), mat_bumper, bevel=0.022, segments=3, parent=root)

    # 2. Sleek tapered lofted Front Hood & Fenders (Y: -1.16 -> -0.34)
    hood_slices = [
        (-1.205,0.498,0.455,0.254,0.468),
        (-1.172,0.524,0.477,0.239,0.478),
        (-1.07,0.54,0.492,0.232,0.496),
        (-0.82,0.547,0.497,0.225,0.533),
        (-0.57,0.548,0.488,0.224,0.566),
        (-0.34,0.538,0.457,0.221,0.584),
    ]
    add_lofted_section("FrontHood",hood_slices,mat_body,bevel_width=0.012,parent=root)
    add_box("FrontBumper", (1.044,0.129,0.098),(0,-1.16,0.292),mat_bumper,0.027,5,parent=root)
    add_box("Lip", (1.007,0.12,0.028),(0,-1.157,0.244),mat_body,0.012,4,parent=root)
    add_box("FrontSplitter", (0.868,0.183,0.061),(0,-1.065,0.212),mat_dark,0.024,4,parent=root)

    # Center DMC grille plate + Quad rectangular headlights + Amber signals
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0, -1.218, 0.391), rotation=(math.pi / 2, 0, 0))
    grille = bpy.context.active_object
    grille.name = "DMCGrille"
    grille.scale = (0.405, 0.086, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    grille.data.materials.append(mat_grille)
    grille.parent = root

    for idx, hx in enumerate([-0.378, -0.264, 0.264, 0.378]):
        add_box(f"Headlight_{idx}", (0.101, 0.021, 0.069), (hx, -1.213, 0.391), mat_headlight, bevel=0.008, segments=2, parent=root)
    for sx in (-1, 1):
        add_box(f"TurnSignal_{sx}", (0.093, 0.028, 0.036), (sx * 0.324, -1.214, 0.295), mat_amber, bevel=0.006, segments=2, parent=root)
        add_box(f"SideMarkerFront_{sx}", (0.016, 0.142, 0.03), (sx * 0.537, -1.044, 0.339), mat_amber, bevel=0.005, segments=2, parent=root)

    # 3. Sleek tapered Fastback Rear Quarter Body (Y: +0.36 -> +1.14)
    rear_slices = [
        (0.36,0.535,0.365,0.224,0.85),
        (0.50,0.548,0.392,0.224,0.833),
        (0.66,0.551,0.422,0.227,0.782),
        (0.89,0.54,0.448,0.235,0.694),
        (1.054,0.515,0.451,0.245,0.594),
        (1.13,0.489,0.446,0.26,0.495),
    ]
    add_lofted_section("RearFastback",rear_slices,mat_body,bevel_width=0.012,parent=root)
    from craft import loft, tube, spline
    for side in (-1,1):
        # Tapered rear quarter light and rolled door seals.
        glass = [(0.426,0.422,0.787),(0.461,0.556,0.758),(0.486,0.85,0.65),
                 (0.484,0.84,0.611),(0.478,0.525,0.593)]
        loft("QuarterLight",root,[[(side*(x+d),y,z) for x,y,z in glass]
                                   for d in (-0.026,0.005)],mat_glass,0.008)
        jamb = spline([(side*x,y,z) for x,y,z in [(0.11,0.355,0.827),(0.335,0.355,0.806),
                      (0.391,0.356,0.76),(0.471,0.356,0.587),(0.459,0.347,0.45),
                      (0.41,0.316,0.31),(0.398,0.22,0.282),(0.398,-0.31,0.282)]],8)
        tube("Door seal",root,jamb,0.029,mat_dark)
        add_box("Rear marker",(0.026,0.086,0.029),(side*0.515,1.03,0.361),mat_amber,0.008,parent=root)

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
    add_box("RoofSpine", (0.26, 0.49, 0.048), (0, 0.156, 0.842), mat_body, bevel=0.014, segments=3, parent=root)
    # Open frame with a separate smoke-tinted single pane.
    def screen(inset, offset):
        points = []
        for i,(sx,sz) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
            for k in range(7):
                a = (i+k/6)*math.pi/2
                z = 0.711 + sz*(0.142-inset-0.047) + 0.047*math.sin(a)
                x = sx*(0.419-0.434*(z-0.711)-inset-0.048)+0.048*math.cos(a)
                points.append((x,-0.243+1.32*(z-0.711)+offset,z))
        return points
    loft("Windshield surround",root,[screen(0,0.018),screen(0,0),screen(0.009,-0.008),
         screen(0.026,-0.008),screen(0.032,0),screen(0.032,0.018)],mat_body,closed=True)
    loft("Gasket",root,[screen(0.03,0.015),screen(0.03,0),screen(0.049,0),screen(0.049,0.015)],mat_dark,closed=True)
    pane = make_mat("Smoked glass",(0.093,0.091,0.088),roughness=0.23,coat=0.22)
    pane.node_tree.nodes.get("Principled BSDF").inputs["Alpha"].default_value = 0.195
    pane.surface_render_method = 'BLENDED'
    from craft import mesh
    boundary = screen(0.038,0.009)
    mesh("Windshield",root,boundary,[tuple(range(len(boundary)))],pane)
    add_box("Wiper",(0.43,0.018,0.009),(0.104,-0.369,0.615),mat_dark,0.004,parent=root)

    # Side sill rocker skirts under doors
    for sx in (-1, 1):
        add_box(f"SideSill_{sx}", (0.11, 0.78, 0.11), (sx * 0.45, 0.02, 0.245), mat_bumper, bevel=0.02, segments=3, parent=root)

    # 5. Cozy Detailed Interior Cabin
    add_box("Dashboard", (0.84, 0.22, 0.15), (0, -0.24, 0.49), mat_dark, bevel=0.022, segments=3, parent=root)
    add_box("CenterConsole", (0.16, 0.70, 0.14), (0, 0.04, 0.32), mat_dark, bevel=0.018, segments=3, parent=root)

    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.094,
        minor_radius=0.014,
        major_segments=22,
        minor_segments=10,
        location=(0.225, -0.165, 0.569),
        rotation=(math.radians(68), 0, 0),
    )
    sw = bpy.context.active_object
    sw.name = "SteeringWheel"
    bpy.ops.object.shade_smooth()
    sw.data.materials.append(mat_dark)
    sw.parent = root
    add_box("Wheel hub",(0.105,0.038,0.062),(0.22,-0.14,0.556),mat_seat,0.018,parent=root)
    add_box("Instrument binnacle",(0.313,0.165,0.096),(0.19,-0.244,0.556),mat_dark,0.042,5,parent=root)

    for sx in (-1, 1):
        add_box(f"SeatBase_{sx}", (0.28, 0.32, 0.09), (sx * 0.22, 0.04, 0.30), mat_seat, bevel=0.024, segments=3, parent=root)
        add_box(f"SeatBack_{sx}", (0.292, 0.135, 0.341), (sx * 0.22, 0.18, 0.48), mat_seat, bevel=0.058, segments=6, rot=(math.radians(-14), 0, 0), parent=root)
        add_box(f"Headrest_{sx}", (0.205, 0.126, 0.134), (sx * 0.22, 0.225, 0.697), mat_seat, bevel=0.048, segments=6, parent=root)

        for edge in (-1,1):
            add_box("Seat bolster",(0.073,0.164,0.308),(sx*0.22+edge*0.112,0.095,0.489),
                    mat_seat,0.032,5,rot=(-0.24,0,0),parent=root)
        for z in (0.435,0.49,0.545):
            add_box("Seat pleat",(0.167,0.02,0.051),(sx*0.22,0.11+(z-0.49)*0.24,z),
                    mat_seat,0.009,3,rot=(-0.24,0,0),parent=root)

    # 6. Articulated Gull-Wing Doors (OPEN UPWARD like delorean.png!)
    build_gullwing_door("LeftDoorPivot", -1, mat_body, mat_bumper, mat_glass, mat_dark, root)
    build_gullwing_door("RightDoorPivot", 1, mat_body, mat_bumper, mat_glass, mat_dark, root)

    # Machine the wheel wells through the fenders and floor pan.
    for y, part in [(-0.68, "FrontHood"), (0.68, "RearFastback")]:
        for side in (-1, 1):
            bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.252, depth=0.4,
                location=(0.54*side, y, 0.225), rotation=(0, math.pi/2, 0))
            tool = bpy.context.object
            for name in (part, "ChassisFloor"):
                panel = bpy.data.objects[name]
                bpy.context.view_layer.objects.active = panel
                cut = panel.modifiers.new("Wheel well", "BOOLEAN")
                cut.operation = "DIFFERENCE"
                cut.object = tool
                bpy.ops.object.modifier_apply(modifier=cut.name)
            bpy.data.objects.remove(tool, do_unlink=True)
            for sign in (-1,1):
                add_box("Moulding",(0.016,0.113,0.023),(side*0.535,y+sign*0.275,0.347),
                        mat_bumper,0.006,parent=root)
    add_box("Light recess",(0.905,0.023,0.098),(0,-1.203,0.391),mat_dark,0.01,parent=root)
    for x in (-0.413,0.413):
        tube("Bonnet seam",root,[(x,y,z+0.0035) for y,_,_,_,z in hood_slices],0.0017,mat_bumper,8)

    # 7. Four Articulated Multi-Spoke Turbine Wheels
    build_turbine_wheel("WheelFL", (-0.454, -0.68, 0.225), -1, mat_tire, mat_rim, mat_hub, root)
    build_turbine_wheel("WheelFR", (0.454, -0.68, 0.225), 1, mat_tire, mat_rim, mat_hub, root)
    build_turbine_wheel("WheelRL", (-0.454, 0.68, 0.225), -1, mat_tire, mat_rim, mat_hub, root)
    build_turbine_wheel("WheelRR", (0.454, 0.68, 0.225), 1, mat_tire, mat_rim, mat_hub, root)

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
    root = build_delorean()
    finish()
    export_glb()
    render(root, OUT_PREVIEW)
