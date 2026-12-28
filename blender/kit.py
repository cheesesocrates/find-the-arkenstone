# Shared modelling helpers. Everything is written in game space (y up).
import bpy
import bmesh
import math
from contextlib import contextmanager
from mathutils import Vector, Matrix, Euler, noise

TAU = math.pi * 2
STONE = 0
GOLD = 1
SKY = 2
FLAME = 3
PLAIN = 4
EYE = 5
GEM = 6
DARK = 7


class B:
    def __init__(self):
        self.bm = bmesh.new()
        self.limbs = self.bm.faces.layers.int.new("limb")
        self.m = Matrix()
        self.limb = 0

    @contextmanager
    def at(self, x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1, sx=1):
        old = self.m
        turn = Matrix.Rotation(ry, 4, "Y") @ Matrix.Rotation(rx, 4, "X") @ Matrix.Rotation(rz, 4, "Z")
        size = Matrix.Diagonal((s * sx, s, s, 1))
        self.m = old @ Matrix.Translation((x, y, z)) @ turn @ size
        yield
        self.m = old

    # Adds one solid. Sharp edges are chamfered before it joins the rest.
    def add(self, verts, faces, mat, bevel=0, seg=1, sharp=0.5, sub=0, rim=False):
        t = bmesh.new()
        vs = [t.verts.new(p) for p in verts]
        for i, f in enumerate(faces):
            try:
                q = t.faces.new([vs[k] for k in f])
            except ValueError:
                continue
            q.material_index = mat[i] if isinstance(mat, list) else mat
        bmesh.ops.remove_doubles(t, verts=t.verts[:], dist=1e-5)
        bmesh.ops.dissolve_degenerate(t, edges=t.edges[:], dist=1e-5)
        bmesh.ops.recalc_face_normals(t, faces=t.faces[:])
        if bevel > 0:
            e = [q for q in t.edges if len(q.link_faces) == 2 and q.calc_face_angle(0) > sharp]
            if rim:
                e = [q for q in e if sum(abs(f.normal.z) > 0.9 for f in q.link_faces) == 1]
            bmesh.ops.bevel(t, geom=e, offset=bevel, offset_type="OFFSET", segments=seg, profile=0.6, affect="EDGES", clamp_overlap=True, material=-1)
        if sub > 0:
            split(t, sub)
        self.join(t)
        t.free()

    def join(self, t):
        flip = self.m.determinant() < 0
        new = {}
        for v in t.verts:
            new[v] = self.bm.verts.new(self.m @ v.co)
        for f in t.faces:
            vs = [new[v] for v in f.verts]
            if flip:
                vs.reverse()
            try:
                q = self.bm.faces.new(vs)
            except ValueError:
                continue
            q.material_index = f.material_index
            q[self.limbs] = self.limb

    # Skins a stack of rings of equal length.
    def rings(self, levels, mat, caps=3, bevel=0, seg=1, closed=True, sub=0, sharp=0.5, rim=False):
        n = len(levels[0])
        verts = [p for l in levels for p in l]
        faces = []
        mats = []
        for l in range(len(levels) - 1):
            m = mat[l] if isinstance(mat, list) else mat
            for i in range(n if closed else n - 1):
                j = (i + 1) % n
                a = l * n
                b = a + n
                faces.append((a + i, a + j, b + j, b + i))
                mats.append(m)
        first = mat[0] if isinstance(mat, list) else mat
        last = mat[-1] if isinstance(mat, list) else mat
        if caps & 1:
            faces.append(tuple(range(n)))
            mats.append(first)
        if caps & 2:
            a = (len(levels) - 1) * n
            faces.append(tuple(range(a, a + n)))
            mats.append(last)
        self.add(verts, faces, mats, bevel, seg, sharp, sub, rim)

    # Levels are (y, half width, half depth, chamfer, offset x, offset z).
    def loft(self, levels, mat, caps=3, bevel=0, seg=1, sub=0):
        self.rings([octagon(*l) for l in levels], mat, caps, bevel, seg, sub=sub)

    def lathe(self, levels, sides, mat, caps=3, bevel=0, seg=1, turn=0, sharp=0.5):
        self.rings([circle(y, r, sides, turn) for y, r in levels], mat, caps, bevel, seg, sharp=sharp)

    def box(self, x, y, z, w, h, d, mat, bevel=0, seg=1, sub=0):
        p = []
        for yy in (y, y + h):
            p.append([(x - w / 2, yy, z - d / 2), (x + w / 2, yy, z - d / 2), (x + w / 2, yy, z + d / 2), (x - w / 2, yy, z + d / 2)])
        self.rings(p, mat, 3, bevel, seg, sub=sub)

    # Extrudes a flat outline (x, y) between two depths.
    def plate(self, pts, z0, z1, mat, bevel=0, seg=1):
        self.rings([[(x, y, z0) for x, y in pts], [(x, y, z1) for x, y in pts]], mat, 3, bevel, seg, rim=True)

    # A tube along a path; flat squashes it, twist turns it.
    def tube(self, path, radii, sides, mat, flat=1.0, caps=3, twist=0, up=None):
        pts = [Vector(p) for p in path]
        n = len(pts)
        if not hasattr(radii, "__len__"):
            radii = [radii] * n
        levels = []
        side = None
        for i in range(n):
            d = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
            if side is None:
                ref = Vector(up) if up else (Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((0, 0, 1)))
                side = d.cross(ref).normalized()
            else:
                side = (side - d * side.dot(d)).normalized()
            top = d.cross(side)
            ring = []
            for k in range(sides):
                a = k / sides * TAU + twist * i / max(1, n - 1)
                ring.append(tuple(pts[i] + side * math.cos(a) * radii[i] + top * math.sin(a) * radii[i] * flat))
            levels.append(ring)
        self.rings(levels, mat, caps)

    # A plait: fat drops that lean left and right in turn.
    def braid(self, path, r0, r1, turns, mat, sides=7, clasp=None):
        path = smooth(path, 24)
        n = turns * 2
        for k in range(n):
            t = k / n
            p = Vector(along(path, t + 0.5 / n))
            q = Vector(along(path, min(1, t + 1.9 / n)))
            r = r0 + (r1 - r0) * t
            d = (q - p).normalized()
            s = d.cross(Vector((0, 0, 1))).normalized() * (1 if k % 2 else -1)
            f = s.cross(d) * (1 if k % 2 else -1)
            a = p + s * r * 0.75 + f * r * 0.1
            b = (p + q) / 2 + s * r * 0.1 + f * r * 0.34
            c = q - s * r * 0.55
            self.tube(smooth([a, b, c], 6), [r * 0.3, r * 0.68, r * 0.78, r * 0.7, r * 0.5, r * 0.24], sides, mat)
        e = Vector(path[-1])
        d = (e - Vector(path[-3])).normalized()
        if clasp is not None:
            self.tube([e - d * r1 * 0.5, e - d * r1 * 0.3, e + d * r1 * 0.6, e + d * r1 * 0.8], [r1 * 0.85, r1 * 1.05, r1 * 1.05, r1 * 0.8], 8, clasp)
            self.tube([e + d * r1 * 0.7, e + d * r1 * 1.8, e + d * r1 * 3], [r1 * 0.55, r1 * 0.75, 0.02 * r1], sides, mat)

    def torus(self, y, R, r, mat, sides=24, rows=6, squash=1.0):
        path = [(math.cos(i / sides * TAU) * R, y, math.sin(i / sides * TAU) * R * squash) for i in range(sides)]
        verts = []
        faces = []
        for i, p in enumerate(path):
            a = i / sides * TAU
            for k in range(rows):
                b = k / rows * TAU
                verts.append(((R + r * math.cos(b)) * math.cos(a), y + r * math.sin(b), (R + r * math.cos(b)) * math.sin(a) * squash))
        for i in range(sides):
            for k in range(rows):
                j = (i + 1) % sides
                m = (k + 1) % rows
                faces.append((i * rows + k, i * rows + m, j * rows + m, j * rows + k))
        self.add(verts, faces, mat)

    def ball(self, x, y, z, rx, ry, rz, mat, sides=12, rows=8):
        lv = []
        for i in range(rows + 1):
            a = math.pi * i / rows
            lv.append([(x + rx * math.sin(a) * math.cos(k / sides * TAU), y - ry * math.cos(a), z + rz * math.sin(a) * math.sin(k / sides * TAU)) for k in range(sides)])
        self.rings(lv, mat, 0)

    # A brilliant-cut jewel, flat faced.
    def gem(self, x, y, z, r, h, mat=GEM, sides=8, rx=0):
        with self.at(x, y, z, rx=rx):
            self.lathe([(-h * 0.62, 0.001), (0, r), (h * 0.12, r), (h * 0.38, r * 0.58)], sides, mat, 3)

    # Fuses rough volumes into one sculpted skin.
    def sculpt(self, shapes, voxel, mat, relax=4, tris=4000, push=None):
        t = B()
        for s in shapes:
            s(t)
        me = bpy.data.meshes.new("tmp")
        t.bm.to_mesh(me)
        o = bpy.data.objects.new("tmp", me)
        bpy.context.scene.collection.objects.link(o)
        m = o.modifiers.new("r", "REMESH")
        m.mode = "VOXEL"
        m.voxel_size = voxel
        k = o.modifiers.new("s", "SMOOTH")
        k.factor = 0.6
        k.iterations = relax
        dg = bpy.context.evaluated_depsgraph_get()
        done = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        o.modifiers.clear()
        o.data = done
        if push:
            for v in done.vertices:
                v.co = push(v.co.copy(), v.normal.copy())
        done.update()
        count = sum(len(p.vertices) - 2 for p in done.polygons)
        d = o.modifiers.new("d", "DECIMATE")
        d.ratio = min(1, tris / max(1, count))
        dg = bpy.context.evaluated_depsgraph_get()
        out = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        q = bmesh.new()
        q.from_mesh(out)
        for f in q.faces:
            f.material_index = mat
        self.join(q)
        q.free()
        bpy.data.objects.remove(o)

    # Turns the parts into a Blender object, back in z-up space.
    def build(self, name, angle=38, weighted=True):
        me = bpy.data.meshes.new(name)
        turn = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
        self.bm.transform(turn)
        bmesh.ops.triangulate(self.bm, faces=self.bm.faces[:])
        for f in self.bm.faces:
            f.smooth = True
        self.bm.to_mesh(me)
        self.bm.free()
        me.set_sharp_from_angle(angle=math.radians(angle))
        o = bpy.data.objects.new(name, me)
        for i in range(8):
            me.materials.append(paint(i))
        bpy.context.scene.collection.objects.link(o)
        if weighted:
            w = o.modifiers.new("Weighted", "WEIGHTED_NORMAL")
            w.keep_sharp = True
            w.weight = 60
        return o


COLORS = [(0.3, 0.3, 0.42), (1, 0.6, 0.15), (0.7, 0.8, 0.95), (1, 0.4, 0.05), (0.36, 0.35, 0.46), (0.9, 0.95, 1), (0.8, 0.05, 0.08), (0.08, 0.06, 0.08)]


def paint(i):
    name = "mat%d" % i
    m = bpy.data.materials.get(name)
    if m is None:
        m = bpy.data.materials.new(name)
        m.diffuse_color = (*COLORS[i], 1)
    return m


def split(t, longest):
    for _ in range(5):
        e = [q for q in t.edges if q.calc_length() > longest]
        if not e:
            return
        bmesh.ops.subdivide_edges(t, edges=e, cuts=1, use_grid_fill=True)
        bmesh.ops.triangulate(t, faces=[f for f in t.faces if len(f.verts) > 4])


def octagon(y, w, d, c=0, x=0, z=0):
    if c <= 0:
        c = min(w, d) * 0.001
    return [
        (x + w, y, z - d + c), (x + w, y, z + d - c), (x + w - c, y, z + d), (x - w + c, y, z + d),
        (x - w, y, z + d - c), (x - w, y, z - d + c), (x - w + c, y, z - d), (x + w - c, y, z - d),
    ]


def circle(y, r, n, turn=0):
    r = max(r, 1e-4)
    return [(math.cos(i / n * TAU + turn) * r, y, math.sin(i / n * TAU + turn) * r) for i in range(n)]


def along(path, t):
    f = max(0, min(1, t)) * (len(path) - 1)
    i = min(len(path) - 2, int(f))
    a = Vector(path[i])
    b = Vector(path[i + 1])
    return a.lerp(b, f - i)


# Catmull-Rom through the given points.
def smooth(pts, n):
    p = [Vector(q) for q in pts]
    p = [p[0] * 2 - p[1]] + p + [p[-1] * 2 - p[-2]]
    out = []
    for k in range(n):
        f = k / (n - 1) * (len(pts) - 1)
        i = min(len(pts) - 2, int(f))
        t = f - i
        a, b, c, d = p[i], p[i + 1], p[i + 2], p[i + 3]
        out.append(tuple(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return out


def ramp(a, b, n):
    return [a + (b - a) * i / (n - 1) for i in range(n)]


# A closed fist round an upright bar of radius r at the origin.
def fist(b, r, s, mat, thumb=1, sides=6, cuff=None):
    R = r + 0.26 * s
    for k in range(4):
        y = (k - 1.5) * 0.44 * s
        path = []
        for i in range(6):
            a = -0.9 + i / 5 * 3.6
            path.append((math.cos(a) * R * thumb, y - i * 0.01 * s, math.sin(a) * R))
        w = 0.235 * s * (1 - abs(k - 1.4) * 0.05)
        b.tube(path, [w, w * 1.08, w, w * 1.05, w, w * 0.7], sides, mat)
    b.loft([(-0.95 * s, 0.2 * s, 0.5 * s, 0.1 * s, R * 1.02 * thumb, -0.3 * s), (0.85 * s, 0.2 * s, 0.55 * s, 0.1 * s, R * 1.02 * thumb, -0.3 * s)], mat, bevel=0.07 * s)
    b.tube([(R * thumb, 0.7 * s, -R * 0.4), (R * 0.4 * thumb, 0.98 * s, -R * 1.02), (-R * 0.6 * thumb, 0.86 * s, -R * 0.9)], [0.24 * s, 0.25 * s, 0.15 * s], sides, mat)
