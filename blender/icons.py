# Small props for the shop, rendered to one picture sheet.
import bpy
import os
import sys
import math
import bmesh
from mathutils import Euler, Matrix, Vector

here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.dont_write_bytecode = True
import people
import hall
import things
import drake
import sides
from kit import B, TAU, smooth, fist, circle

WOOD, STEEL, GOLD, RED, FIRE, HIDE, GEM, DARK = range(8)


def bag():
    b = B()
    b.rings([people.folds(y, w, d, 28, k, 7) for y, w, d, k in [(0, 0.6, 0.5, 0.05), (0.2, 0.85, 0.72, 0.03), (0.6, 0.88, 0.76, 0.03), (1.0, 0.55, 0.48, 0.08), (1.15, 0.3, 0.28, 0.14), (1.4, 0.5, 0.45, 0.16)]], HIDE, 1)
    b.torus(1.16, 0.33, 0.06, GOLD, 16, 6)
    for i in range(9):
        a = i * 2.4
        with b.at(math.cos(a) * 0.26, 1.34 + (i % 3) * 0.07, math.sin(a) * 0.24, rx=0.5 * math.cos(a), rz=0.6 * math.sin(a)):
            b.lathe([(0, 0.17), (0.05, 0.17)], 12, GOLD, bevel=0.012)
    return b.build("bag")


def grip():
    b = B()
    b.tube([(0, -1.3, 0), (0, 1.3, 0)], [0.17, 0.17], 12, WOOD)
    fist(b, 0.17, 0.75, HIDE, 1, 9)
    b.torus(-0.95, 0.2, 0.05, GOLD, 14, 6)
    b.torus(0.95, 0.2, 0.05, GOLD, 14, 6)
    return b.build("grip")


def luck():
    b = B()
    for q in range(4):
        with b.at(0, 0.9, 0, rz=q * math.pi / 2 + math.pi / 4):
            p = [(0, 0.04), (0.34, 0.34), (0.42, 0.66), (0.24, 0.86), (0, 0.72), (-0.24, 0.86), (-0.42, 0.66), (-0.34, 0.34)]
            b.plate(p, -0.09, 0.09, GOLD)
    b.tube(smooth([(0, 0.9, 0), (0.08, 0.2, 0), (0.35, -0.35, 0)], 7), [0.06, 0.07, 0.07, 0.07, 0.08, 0.09, 0.09], 7, GOLD)
    b.gem(0, 0.9, 0.09, 0.15, 0.2, GEM, 8, rx=math.pi / 2)
    return b.build("luck")


def boot(b, x, z):
    b.loft([(0, 0.3, 0.62, 0.12, x, z + 0.2), (0.14, 0.3, 0.63, 0.12, x, z + 0.2)], DARK, bevel=0.03)
    b.loft([(0.14, 0.28, 0.6, 0.14, x, z + 0.2), (0.4, 0.26, 0.42, 0.12, x, z + 0.04), (0.62, 0.25, 0.27, 0.1, x, z - 0.08), (1.25, 0.32, 0.33, 0.12, x, z - 0.1)], HIDE, bevel=0.05)
    b.loft([(1.2, 0.37, 0.38, 0.14, x, z - 0.1), (1.45, 0.39, 0.4, 0.14, x, z - 0.1)], RED, bevel=0.05)
    b.box(x, 0.62, z + 0.22, 0.24, 0.16, 0.1, GOLD, 0.03)


def boots():
    b = B()
    boot(b, -0.42, 0)
    boot(b, 0.42, 0.25)
    return b.build("boots")


def cloak():
    b = B()
    b.rings([people.folds(y, w, d, 36, k, 8) for y, w, d, k in [(0, 0.95, 0.55, 0.13), (0.7, 0.8, 0.48, 0.1), (1.4, 0.6, 0.38, 0.05), (1.75, 0.34, 0.28, 0.02)]], DARK, 1)
    for i in range(16):
        a = i / 16 * TAU
        with b.at(math.cos(a) * 0.5, 1.55, math.sin(a) * 0.34, ry=-a + math.pi / 2, rx=0.7):
            b.plate([(-0.13, 0.1), (0.13, 0.1), (0.15, -0.3), (0, -0.62), (-0.15, -0.3)], 0, 0.05, DARK, bevel=0.02)
    b.tube(smooth([(-0.32, 1.7, 0), (0, 2.25, -0.12), (0.32, 1.7, 0)], 9), [0.12, 0.17, 0.2, 0.22, 0.23, 0.22, 0.2, 0.17, 0.12], 9, DARK)
    b.ball(0, 1.62, 0.4, 0.14, 0.14, 0.07, GOLD, 12, 8)
    b.gem(0, 1.62, 0.45, 0.08, 0.1, GEM, 8, rx=math.pi / 2)
    return b.build("cloak")


def ring():
    b = B()
    with b.at(0, 0.7, 0, rx=math.pi / 2):
        b.torus(0, 0.62, 0.12, GOLD, 32, 10, 1)
    b.lathe([(1.22, 0.12), (1.38, 0.26), (1.46, 0.28)], 8, GOLD, bevel=0.02)
    b.gem(0, 1.5, 0, 0.32, 0.5, GEM, 8)
    return b.build("ring")


def raven():
    b = B()
    b.ball(0, 0.62, 0, 0.34, 0.36, 0.56, DARK, 14, 10)
    b.ball(0, 1.1, 0.4, 0.23, 0.23, 0.25, DARK, 12, 9)
    b.tube([(0, 1.1, 0.58), (0, 1.07, 0.78), (0, 0.98, 0.98)], [0.1, 0.075, 0.004], 7, STEEL)
    b.tube([(0, 0.6, -0.4), (0, 0.42, -0.8), (0, 0.3, -1.15)], [0.2, 0.2, 0.17], 7, DARK, flat=0.3)
    for s in (-1, 1):
        b.tube([(s * 0.3, 0.8, 0.2), (s * 0.4, 0.66, -0.2), (s * 0.2, 0.46, -0.85)], [0.2, 0.26, 0.03], 7, DARK, flat=0.35)
        b.ball(s * 0.19, 1.16, 0.5, 0.045, 0.045, 0.045, FIRE, 8, 6)
        b.tube([(s * 0.13, 0.3, 0.05), (s * 0.13, 0.0, 0.1)], [0.05, 0.04], 6, STEEL)
    with b.at(0.0, 0.93, 1.02, rx=1.2):
        b.lathe([(0, 0.2), (0.05, 0.2)], 14, GOLD, bevel=0.012)
    return b.build("raven")


def anvil():
    b = B()
    b.loft([(0, 0.62, 0.42, 0.1), (0.2, 0.56, 0.36, 0.1), (0.42, 0.3, 0.24, 0.08), (0.68, 0.34, 0.27, 0.08)], STEEL, bevel=0.03)
    b.loft([(0.66, 0.62, 0.3, 0.06), (1.0, 0.66, 0.31, 0.06)], STEEL, bevel=0.04)
    b.tube([(0.6, 0.84, 0), (0.95, 0.88, 0), (1.35, 0.98, 0)], [0.17, 0.14, 0.01], 9, STEEL)
    b.loft([(0.7, 0.67, 0.33, 0.07), (0.78, 0.67, 0.33, 0.07)], GOLD, bevel=0.02)
    for i in range(6):
        a = i / 6 * TAU + 0.3
        with b.at(math.cos(a) * 0.95, -0.05, math.sin(a) * 0.8, ry=-a - math.pi / 2, rx=0.5):
            b.plate([(-0.12, 0), (0.12, 0), (0, 0.55)], -0.04, 0.04, FIRE, bevel=0.01)
    return b.build("anvil")


def glass():
    b = B()
    for y in (0, 1.75):
        b.lathe([(y, 0.6), (y + 0.16, 0.6)], 12, GOLD, bevel=0.04)
    for i in range(4):
        a = i / 4 * TAU + 0.6
        b.tube([(math.cos(a) * 0.48, 0.1, math.sin(a) * 0.48), (math.cos(a) * 0.48, 1.8, math.sin(a) * 0.48)], [0.055, 0.055], 7, WOOD)
    b.lathe([(0.16, 0.38), (0.45, 0.36), (0.93, 0.06), (0.98, 0.06), (1.42, 0.36), (1.75, 0.38)], 16, STEEL)
    b.lathe([(0.17, 0.4), (0.4, 0.39), (0.62, 0.2), (0.7, 0.01)], 16, FIRE)
    return b.build("glass")


def horn():
    b = B()
    p = smooth([(-1.1, 1.25, 0), (-0.75, 0.55, 0), (0.0, 0.2, 0), (0.75, 0.5, 0), (1.1, 1.2, 0)], 16)
    r = [0.05 + 0.4 * (i / 15) ** 1.4 for i in range(16)]
    b.tube(p, r, 14, WOOD)
    for a, c in ((0, 2), (6, 8), (13, 16)):
        b.tube(p[a:c], [q * 1.12 + 0.02 for q in r[a:c]], 14, GOLD)
    b.tube([p[-1], tuple(Vector(p[-1]) + Vector((0.01, 0.03, 0)))], [r[-1] * 0.8, r[-1] * 0.8], 14, DARK)
    b.tube(smooth([p[7], (-0.1, 1.5, 0.1), p[13]], 9), [0.035] * 9, 6, RED)
    return b.build("horn")


def feather():
    b = B()
    spine = smooth([(-0.55, -0.9, 0), (-0.2, 0, 0), (0.15, 0.9, 0), (0.7, 1.7, 0)], 14)
    b.tube(spine, [0.05 - i * 0.003 for i in range(14)], 6, GOLD)
    for i in range(3, 13):
        p = Vector(spine[i])
        d = (Vector(spine[min(13, i + 1)]) - Vector(spine[i - 1])).normalized()
        s = Vector((-d.y, d.x, 0))
        w = 0.42 * math.sin((i - 1.6) / 12.4 * math.pi) + 0.06
        for q in (-1, 1):
            a = p + s * q * 0.02
            pts = [a - d * 0.1, a + d * 0.12, a + s * q * w + d * 0.36, a + s * q * w * 0.92 + d * 0.16]
            lo = [tuple(v + Vector((0, 0, -0.02))) for v in pts]
            hi = [tuple(v + Vector((0, 0, 0.03))) for v in pts]
            b.rings([lo, hi], STEEL if i > 5 else WOOD, 3)
    return b.build("feather")


def pick(b):
    b.tube([(0, -1.0, 0), (0, 0.95, 0)], [0.07, 0.085], 9, WOOD)
    p = smooth([(-0.95, 0.42, 0), (-0.5, 0.76, 0), (0, 0.86, 0), (0.5, 0.76, 0), (0.95, 0.42, 0)], 13)
    b.tube(p, [0.004, 0.06, 0.09, 0.11, 0.125, 0.14, 0.145, 0.14, 0.125, 0.11, 0.09, 0.06, 0.004], 7, STEEL, flat=0.75)
    b.box(0, 0.68, 0, 0.27, 0.34, 0.27, GOLD, 0.05)


def one_pick():
    b = B()
    with b.at(rz=-0.5):
        pick(b)
    return b.build("pick")


def two_picks():
    b = B()
    with b.at(0, 0, -0.14, rz=-0.62):
        pick(b)
    with b.at(0, 0, 0.14, rz=0.62):
        pick(b)
    return b.build("picks")


def ale():
    b = B()
    b.lathe([(0, 0.56), (0.1, 0.6), (1.25, 0.52)], 12, WOOD, 3, bevel=0.03)
    for y in (0.12, 1.02):
        b.lathe([(y, 0.63 - y * 0.05), (y + 0.15, 0.62 - y * 0.05)], 12, GOLD, bevel=0.02)
    b.tube(smooth([(0.5, 1.05, 0), (0.98, 1.0, 0), (1.0, 0.4, 0), (0.54, 0.26, 0)], 10), [0.09] * 10, 8, STEEL)
    for i in range(9):
        a = i * 2.4
        r = 0.32 if i else 0
        b.ball(math.cos(a) * r, 1.3 + (i % 2) * 0.08, math.sin(a) * r, 0.24, 0.2, 0.24, 8, 10, 7)
    b.ball(-0.42, 1.14, 0.32, 0.13, 0.22, 0.12, 8, 9, 7)
    return b.build("ale")


def lantern():
    b = B()
    b.loft([(0, 0.55, 0.55, 0.16), (0.16, 0.5, 0.5, 0.15)], STEEL, bevel=0.03)
    b.loft([(1.15, 0.52, 0.52, 0.15), (1.28, 0.55, 0.55, 0.16), (1.6, 0.16, 0.16, 0.05)], STEEL, bevel=0.03)
    for i in range(4):
        a = i / 4 * TAU + math.pi / 4
        b.box(math.cos(a) * 0.55, 0.12, math.sin(a) * 0.55, 0.1, 1.08, 0.1, GOLD, 0.02)
    b.lathe([(0.2, 0.2), (0.4, 0.3), (0.7, 0.2), (1.08, 0.002)], 9, FIRE, 1)
    b.tube(smooth([(-0.2, 1.55, 0), (-0.2, 1.95, 0), (0.2, 1.95, 0), (0.2, 1.55, 0)], 9), [0.045] * 9, 6, GOLD)
    return b.build("lantern")


def coins():
    b = B()
    for x, z, n in ((-0.42, 0.1, 9), (0.42, 0.16, 5), (0.05, -0.5, 12)):
        for i in range(n):
            with b.at(x + 0.04 * math.sin(i * 2.1), i * 0.115, z + 0.04 * math.cos(i * 1.7)):
                b.lathe([(0, 0.36), (0.1, 0.36)], 14, GOLD, bevel=0.025)
    return b.build("coins")


def loupe():
    b = B()
    with b.at(0, 1.0, 0, rx=math.pi / 2):
        b.torus(0, 0.55, 0.09, GOLD, 28, 8)
        b.lathe([(-0.03, 0.5), (0.03, 0.5)], 20, STEEL)
        b.gem(0, 0.04, 0, 0.26, 0.24, GEM, 8)
    b.tube([(0, 0.45, 0), (0, 0.28, 0)], [0.07, 0.1], 9, GOLD)
    b.tube([(0, 0.28, 0), (0, -0.6, 0)], [0.09, 0.13], 9, WOOD)
    return b.build("loupe")


def ingots():
    b = B()
    for x, y, z, r in ((-0.5, 0, 0, 0.1), (0.5, 0, 0.05, -0.06), (0, 0.42, 0.02, 0.25)):
        with b.at(x, y, z, ry=r):
            b.loft([(0, 0.44, 0.85, 0.02), (0.4, 0.32, 0.72, 0.02)], GOLD, bevel=0.045)
            b.plate([(-0.12, 0.395), (0.12, 0.395), (0.12, 0.42), (-0.12, 0.42)], -0.3, 0.3, DARK)
    return b.build("ingots")


def wedge():
    b = B()
    b.loft([(-0.55, 0.03, 0.34, 0.01), (0.35, 0.22, 0.34, 0.03), (0.75, 0.24, 0.35, 0.05)], STEEL, bevel=0.02)
    b.loft([(0.45, 0.25, 0.37, 0.04), (0.56, 0.25, 0.37, 0.04)], GOLD, bevel=0.02)
    for s in (-1, 1):
        p = [(s * 0.06, -0.12), (s * 0.95, -0.12), (s * 1.05, -0.75), (s * 0.42, -0.95), (s * 0.02, -0.66)]
        b.plate(p, -0.5, 0.5, GOLD, bevel=0.05)
    return b.build("wedge")


def chain():
    b = B()
    n = 5
    for i in range(n):
        a = i / n * TAU + 0.3
        c = (i + 0.9) / n * TAU + 0.3
        m = (a + c) / 2
        ox = math.cos(m) * 0.14
        oy = math.sin(m) * 0.14
        r = 0.95 + 0.12 * math.sin(i * 2)
        with b.at(ox, oy, (i % 2) * 0.12):
            b.plate([(0.05 * math.cos(m), 0.05 * math.sin(m)), (r * math.cos(a), r * math.sin(a)), (r * 1.08 * math.cos(m), r * 1.08 * math.sin(m)), (r * math.cos(c), r * math.sin(c))], -0.16, 0.16, GOLD, bevel=0.04)
    b.gem(0, 0, 0.1, 0.17, 0.3, FIRE, 6, rx=math.pi / 2)
    return b.build("chain")


def copies(o, spots):
    # Joins moved and turned copies of one prop into a single mesh.
    bm = bmesh.new()
    for x, y, z, turn, size in spots:
        m = o.data.copy()
        m.transform(Matrix.Translation((x, y, z)) @ Euler(turn).to_matrix().to_4x4() @ Matrix.Scale(size, 4))
        bm.from_mesh(m)
    out = o.data.copy()
    bm.to_mesh(out)
    o.data = out
    return o


def split():
    o = things.keg()
    return copies(o, [(0, 0, 0, (0, 0, 0), 1), (-0.5, -0.12, -0.17, (0.2, 0.9, 0), 0.55), (0.48, -0.16, -0.19, (0, -0.35, 0.4), 0.55), (0.16, -0.5, -0.2, (1.5, 0, 0.5), 0.5)])


def rain():
    b = B()
    for i in range(13):
        a = i * 2.4
        r = 0.18 * math.sqrt(i) * 1.5
        with b.at(math.cos(a) * r, -1.2 + ((i * 7) % 13) * 0.2, math.sin(a) * r * 0.6, rx=0.9 * math.sin(i * 1.7), rz=1.1 * math.cos(i * 2.3)):
            b.lathe([(0, 0.27), (0.08, 0.27)], 14, GOLD, bevel=0.02)
    return b.build("rain")


def black():
    b = B()
    b.tube([(0, -1.3, 0), (0, 1.1, 0)], [0.06, 0.06], 9, DARK)
    b.plate([(-0.24, 1.0), (0, 1.12), (0.24, 1.0), (0, 1.75)], -0.07, 0.07, STEEL, bevel=0.03)
    for q in (0, math.pi / 2):
        with b.at(ry=q):
            for s in (-1, 1):
                b.plate([(s * 0.05, -0.65), (s * 0.34, -0.95), (s * 0.34, -1.4), (s * 0.05, -1.2)], -0.02, 0.02, RED)
    b.torus(-0.5, 0.08, 0.03, GOLD, 12, 6)
    return b.build("black")


def hammers():
    b = B()
    for s in (-1, 1):
        with b.at(0, 0, 0.16 * s, rz=0.62 * s):
            b.tube([(0, -1.2, 0), (0, 0.8, 0)], [0.07, 0.09], 9, WOOD)
            b.box(0, 0.62, 0, 0.98, 0.46, 0.44, STEEL, 0.07)
            b.box(0, 0.58, 0, 0.24, 0.54, 0.52, GOLD, 0.04)
    return b.build("hammers")


def head():
    b = B()
    neck = [(0, 2.35, 0.6), (0, 2.1, -1.4), (0, 1.5, -3.0)]

    def body(t):
        drake.skull(t)
        t.tube(smooth(neck, 6), [1.4, 1.5, 1.5, 1.45, 1.4, 1.3], 16, 0)
    b.sculpt([body], 0.12, 0, 4, 7000)
    drake.face(b)
    return b.build("head", 40)


TOOL = [(0.36, 0.17, 0.07), (0.55, 0.58, 0.66), (1, 0.6, 0.16), (0.5, 0.05, 0.07), (1, 0.42, 0.06), (0.3, 0.15, 0.08), (0.85, 0.03, 0.09), (0.045, 0.045, 0.07), (0.95, 0.9, 0.78)]
MAN = [(0.55, 0.07, 0.05), (0.55, 0.58, 0.66), (0.75, 0.4, 0.26), (0.6, 0.2, 0.05), (0.17, 0.09, 0.05), (1, 0.6, 0.16)]
LOOT = [(0.4, 0.04, 0.035), (1, 0.62, 0.18), (0.85, 0.02, 0.07), (0.6, 0.63, 0.7), (0.36, 0.18, 0.08), (1, 0.8, 0.2), (0.2, 0.2, 0.2), (0.03, 0.03, 0.04)]
HALL = [(0.3, 0.3, 0.42), (1, 0.6, 0.16), (0.6, 0.7, 0.9), (1, 0.45, 0.08), (0.36, 0.35, 0.48), (0.9, 0.95, 1), (0.85, 0.03, 0.07), (0.03, 0.03, 0.05)]


def loot(i):
    r = things.treasure()
    for k, o in enumerate(r):
        if k != i:
            bpy.data.objects.remove(o)
    return r[i]


# Name, maker, paints, camera turn and height, roll of the prop.
LIST = [
    ("tool0", things.shovel, TOOL, 0.3, 0.1, -0.7), ("tool1", things.mattock, TOOL, 0.5, 0.1, -0.7), ("tool2", things.spade, TOOL, 0.3, 0.1, -0.7),
    ("tool3", things.breaker, TOOL, 0.5, 0.1, -0.7), ("tool4", things.ram, TOOL, 0.4, 0.1, -0.8), ("tool5", things.thunder, TOOL, 0.4, 0.1, -0.8),
    ("tool6", things.dragondrill, TOOL, 0.4, 0.1, -0.8), ("tool7", things.megacook, TOOL, 0.4, 0.1, -0.8), ("tool8", things.gigacook, TOOL, 0.4, 0.1, -0.8),
    ("bag", bag, TOOL, 0.4, 0.4, 0), ("grip", grip, TOOL, 0.9, 0.15, -0.5), ("luck", luck, TOOL, 0.3, 0.1, 0.1),
    ("boots", boots, TOOL, 0.9, 0.3, 0), ("cloak", cloak, TOOL, 0.3, 0.2, 0), 
    ("ravens", raven, TOOL, 1.0, 0.25, 0), ("keg", things.keg, TOOL, 0.5, 0.35, -0.3), ("slam", anvil, TOOL, 0.4, 0.3, 0),
    ("rush", glass, TOOL, 0.4, 0.15, -0.25), ("horn", horn, TOOL, 0.35, 0.2, 0), ("throw", people.dwarf, MAN, 1.25, 0.05, 1.05),
    ("dragon", head, LOOT, 0.85, 0.2, 0), 
    ("picks", two_picks, TOOL, 0.2, 0.1, 0), ("ale", ale, TOOL, 0.5, 0.35, 0), 
    ("crew", people.dwarf, MAN, 0.45, 0.1, 0), ("haggle", hall.scale, HALL, 0.35, 0.15, 0),
    ("hunter", lambda: loot(1), LOOT, 0.4, 0.35, 0), 
    ("wedge", wedge, TOOL, 0.45, 0.15, 0), ("chain", chain, TOOL, 0.35, 0.15, 0),
    ("split", split, TOOL, 0.5, 0.4, 0), ("bounce", people.dwarf, MAN, 0.7, 0.1, 2.7), ("hammers", hammers, TOOL, 0.25, 0.1, 0),
    ("arrow", black, TOOL, 0.35, 0.1, -0.75), ("rain", rain, TOOL, 0.35, 0.25, 0), ("party", sides.party, TOOL, 0.35, 0.15, 0),
]

# Tools are shown without the hands that hold them.
things.hands = lambda *a, **k: None
out = sys.argv[-1]
part = sys.argv[sys.argv.index("--") + 1]
os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.render.engine = "CYCLES"
s.cycles.samples = 40
s.cycles.use_denoising = True
s.render.resolution_x = 176
s.render.resolution_y = 176
s.render.film_transparent = True
s.view_settings.view_transform = "Standard"
w = bpy.data.worlds.new("w")
s.world = w
w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.5, 0.52, 1)
for e, p, c in [((0.7, 0.15, 0.7), 4.2, (1, 0.9, 0.76)), ((1.1, 0, -2.3), 3.2, (1, 0.62, 0.3)), ((1.2, 0, 2.6), 2.0, (0.6, 0.7, 1))]:
    l = bpy.data.lights.new("l", "SUN")
    l.energy = p
    l.color = c
    l.angle = 0.3
    q = bpy.data.objects.new("l", l)
    q.rotation_euler = e
    s.collection.objects.link(q)
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c"))
cam.data.type = "ORTHO"
cam.data.clip_end = 900
s.collection.objects.link(cam)
s.camera = cam
half = len(LIST) // 2
for name, fn, cols, turn, up, roll in LIST[:half] if part == "a" else LIST[half:] if part == "b" else [q for q in LIST if q[0] in part.split(",")]:
    o = fn()
    while len(o.data.materials) < len(cols):
        o.data.materials.append(None)
    for i in range(len(o.data.materials)):
        m = bpy.data.materials.new("p")
        m.use_nodes = True
        b = m.node_tree.nodes["Principled BSDF"]
        c = cols[min(i, len(cols) - 1)]
        metal = c[0] > 0.5 and (c[:2] in ((1, 0.6), (1, 0.62)) or abs(c[0] - c[2]) < 0.12)
        b.inputs["Base Color"].default_value = (*c, 1)
        b.inputs["Metallic"].default_value = 0.85 if metal else 0
        b.inputs["Roughness"].default_value = 0.34 if metal else 0.55
        if c[:2] in ((1, 0.42), (1, 0.8)):
            b.inputs["Emission Color"].default_value = (*c, 1)
            b.inputs["Emission Strength"].default_value = 0.8
        o.data.materials[i] = m
    a = turn
    d = Vector((math.sin(a) * math.cos(up), -math.cos(a) * math.cos(up), math.sin(up)))
    face = (-d).to_track_quat("-Z", "Y")
    cam.rotation_euler = face.to_euler()
    cam.rotation_euler.rotate_axis("Z", roll)
    inv = cam.rotation_euler.to_matrix().inverted()
    dg = bpy.context.evaluated_depsgraph_get()
    me = o.evaluated_get(dg).data
    pts = [inv @ v.co for v in me.vertices]
    lo = [min(p[i] for p in pts) for i in range(3)]
    hi = [max(p[i] for p in pts) for i in range(3)]
    mid = Vector([(lo[i] + hi[i]) / 2 for i in range(3)])
    size = max(hi[0] - lo[0], hi[1] - lo[1])
    cam.data.ortho_scale = size * 1.06
    mid.z = hi[2] + size
    cam.location = cam.rotation_euler.to_matrix() @ mid
    s.render.filepath = os.path.join(out, name + ".png")
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(o)
print("ICONS", ",".join(q[0] for q in LIST))
