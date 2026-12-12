"""Small-scale sculpting primitives. Coordinates are local to the rig joint."""
import bpy
import bmesh
from math import sin, cos, tau
from mathutils import Vector


def joint(name, parent=None, at=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = at
    return obj


def mesh(name, parent, verts, faces, material, bevel=0):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(data)
    bm.free()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    data.materials.append(material)
    for poly in data.polygons:
        poly.use_smooth = True
    if bevel:
        mod = obj.modifiers.new("Rolled edge", 'BEVEL')
        mod.width = bevel
        mod.segments = 4
        mod.limit_method = 'ANGLE'
        mod.angle_limit = 0.45
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return obj


def loft(name, parent, loops, mat, bevel=0, closed=False):
    n = len(loops[0])
    verts = sum(loops, [])
    faces = []
    for r in range(len(loops) if closed else len(loops)-1):
        a, b = n*r, n*((r+1) % len(loops))
        for i in range(n):
            j = (i+1) % n
            faces.append((a+i, a+j, b+j, b+i))
    if not closed:
        faces.extend([tuple(range(n)), tuple(range(len(verts)-n, len(verts)))])
    return mesh(name, parent, verts, faces, mat, bevel)


def spline(points, steps=12):
    pts = list(map(Vector, points))
    path = []
    for i in range(len(pts)-1):
        a, b = pts[max(0, i-1)], pts[i]
        c, d = pts[i+1], pts[min(i+2, len(pts)-1)]
        for k in range(steps):
            t = k/steps
            path.append(b + t/2*((c-a)+t*((2*a-5*b+4*c-d)+t*(-a+3*b-3*c+d))))
    return path + [pts[-1]]


def tube(name, parent, path, radius, mat, sides=12):
    points = list(map(Vector, path))
    rings = []
    normal = Vector((0, 1, 0))
    for i, p in enumerate(points):
        axis = (points[min(i+1,len(points)-1)]-points[max(0,i-1)]).normalized()
        if abs(axis.dot(normal)) > 0.99:
            normal = axis.orthogonal()
        u = axis.cross(normal).normalized()
        normal = u.cross(axis)
        r = radius if isinstance(radius, (int,float)) else radius[i]
        rings.append([p + r*(normal*cos(tau*j/sides)+u*sin(tau*j/sides)) for j in range(sides)])
    return loft(name, parent, rings, mat)
