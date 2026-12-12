#!/usr/bin/env python3
"""
Blender Python script to sculpt a studio-grade 3D Doctor Strange Eye of Agamotto Time Stone
pendant matching public/images/vehicles/timestone.png and export public/models/timestone.glb
plus a studio preview render.

Named articulated sub-objects for Three.js Design Spell micro-interactions:
  - TimeStoneRoot (cord apex at Z=2.05)
  - MedallionGroup (centered on the golden Eye of Agamotto medallion)
  - IrisRingOuter, IrisRingInner (interlocking golden iris rings that smoothly rotate open!)
  - TimeStoneCore (luminous faceted emerald core with arcane energy veins)
"""
import math
from pathlib import Path
import bpy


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


def build_timestone():
    from craft import joint, loft, tube, spline
    from math import sin, cos, tau, pi

    root = joint("TimeStoneRoot")
    gold = make_mat("AgamottoGold", (0.59,0.283,0.082), 0.34, 0.73, 0.14)
    rim = make_mat("Burnished edges", (0.76,0.413,0.15), 0.29, 0.78)
    bronze = make_mat("Aged bronze", (0.225,0.077,0.021), 0.42, 0.67)
    ink = make_mat("Chased incisions", (0.076,0.018,0.006), 0.5, 0.4)
    cord = make_mat("CordBlack", (0.012,0.011,0.014), 0.72)
    red = make_mat("CordRed", (0.39,0.018,0.01), 0.61)

    # The two cords cross at the waist, with a short striped return loop.
    def strand(name, points, mat):
        path = spline(points,16)
        tube(name,root,path,0.029,mat,16)
        return path

    left = strand("Charcoal",[
        (-0.181,0,0.385),(-0.26,0,0.625),(-0.23,0.01,0.93),
        (-0.203,0.024,1.27),(-0.309,0.012,1.66),(-0.279,0,1.896),
        (-0.09,-0.008,2.02),(0.154,-0.006,1.967),(0.356,-0.018,1.755),
        (0.334,-0.02,1.563),(0.216,-0.032,1.293),(0.24,-0.04,1.03),
        (0.309,-0.042,0.754),(0.26,-0.045,0.65)],cord)
    right = strand("Vermilion",[
        (0.186,0,0.386),(0.341,0,0.641),(0.319,0.025,0.868),
        (0.247,0.037,1.236),(0.423,0.019,1.665),(0.382,0.01,1.872),
        (0.175,0.013,2.022),(-0.079,0.034,2.043),(-0.253,0.041,1.89),
        (-0.258,-0.036,1.67),(-0.153,-0.047,1.274),(-0.193,-0.056,0.983),
        (-0.164,-0.063,0.727),(-0.138,-0.062,0.666)],red)
    loop = strand("Return",[right[-1],(-0.065,-0.064,0.599),(0.08,-0.056,0.57),
                             (0.187,-0.05,0.594),left[-1]],cord)

    def wrap(path, start, end, material, radius=0.034):
        span = path[start:end+1]
        tube("Binding",root,span,[radius-0.002]+[radius]*(len(span)-2)+[radius-0.002],material)

    for path,start,end in [(left,1,7),(right,1,7),(right,192,203),(right,129,136)]:
        wrap(path,start,end,gold,0.037)
    for k in range(4,61,9):
        wrap(loop,k,k+5,red,0.03)
    for k in range(137,161,5):
        wrap(right,k,k+3,cord,0.03)
    for seg,k in [(left,48),(left,96),(left,156)]:
        wrap(seg,k-1,k+2,red,0.039)

    body = joint("MedallionGroup",root,(0,0,0.16))
    # A turned section with an almond outline and circular inner bore.
    def casing(name, parent, profile, material, almond=False):
        rings = []
        for radius,depth in profile:
            row = []
            for i in range(96):
                a = tau*i/96
                stretch = max(0,(radius-0.22)/0.065) if almond else 0
                row.append((cos(a)*(radius+0.072*stretch),depth,
                            sin(a)*radius*(1-0.17*stretch*abs(cos(a))**6)))
            rings.append(row)
        return loft(name,parent,rings,material,closed=True)

    casing("Case",body,[(0.215,0.054),(0.27,0.045),(0.285,0.024),(0.285,-0.038),
                        (0.279,-0.053),(0.264,-0.062),(0.239,-0.068),(0.220,-0.062),
                        (0.214,-0.048)],gold,True)
    casing("Rehaut",body,[(0.213,-0.064),(0.222,-0.073),(0.23,-0.06),(0.221,-0.044)],rim)
    casing("Shadow well",body,[(0.112,0.056),(0.217,0.056),(0.218,-0.052),(0.112,-0.05)],ink)
    for r in (0.146,0.182,0.203):
        casing("Stepped rim",body,[(r,-0.051),(r+0.004,-0.066),(r+0.013,-0.063),(r+0.014,-0.05)],bronze)
    for side in (-1,1):
        for degrees in (-63,-36,-8,23,51):
            a = math.radians(degrees)
            tube("Division",body,[(side*r*cos(a),y,h*sin(a)) for r,y,h in
                 [(0.234,-0.067,0.232),(0.298,-0.064,0.257),(0.351,-0.05,0.282)]],0.0038,bronze)
        for z in (-0.078,0.042):
            stroke = [(side*(0.272+x),-0.067,z+h) for x,h in
                      [(-0.024,0.01),(-0.01,0.015),(0.005,-0.009),(0.023,-0.004)]]
            tube("Inscription",body,spline(stroke,4),0.004,ink,8)
            tube("Inscription",body,[(side*0.266,-0.067,z-0.021),(side*0.283,-0.067,z+0.022)],0.0035,ink,8)

    outer = joint("IrisRingOuter",body,(0,-0.073,0))
    inner = joint("IrisRingInner",body,(0,-0.08,0))
    # Bow each of the pierced bridges forward over the stone.
    for parent,angle,offset in [(outer,0.97,0.058),(outer,0.97,-0.061),
                                (inner,-0.91,0.057),(inner,-0.91,-0.065)]:
        points = []
        for k in range(41):
            u = k/20-1
            x = 0.212*u
            z = offset*(1.1-u*u*1.74)
            y = -(0.112 if parent == inner else 0.095)*(1-u*u)
            points.append((x*cos(angle)-z*sin(angle),y,x*sin(angle)+z*cos(angle)))
        tube("Scroll",parent,points,[0.007+0.005*(k/20-1)**2 for k in range(41)],rim,10)

    # The gem is flat shaded to keep the tiny triangular crown facets visible.
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=0.133)
    core = bpy.context.object
    core.name = "TimeStoneCore"
    core.parent = body
    core.location.y = -0.061
    for v in core.data.vertices:
        v.co.y *= 0.63
    for i,(color,power) in enumerate([((0.009,0.41,0.061),1.1),((0.016,0.68,0.074),1.13),
                                       ((0.11,0.97,0.21),1.75),((0.006,0.21,0.033),0.7)]):
        name = "TimeStoneEmerald" if i==0 else f"Facet{i}"
        core.data.materials.append(make_mat(name,color,0.14,0.13,0.75,color,power))
    for f in core.data.polygons:
        f.material_index = (f.index*17+f.index//3)%4
    shine = make_mat("Caustic",(0.38,1,0.42),emission=(0.38,1,0.42),emission_strength=3)
    for a in (0.14,1.17,2.42):
        tube("Flare",body,[(x*cos(a)+0.01,-0.148+2*x*x,x*sin(a)) for x in
             (-0.094,-0.064,-0.032,0,0.032,0.064,0.094)],0.006,shine)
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
    root = build_timestone()
    finish()
    export_glb()
    render(root, OUT_PREVIEW)
