# The hall as a kit: one wall bay, one pillar, one guard, placed many times.
import math
from kit import B, TAU, STONE, GOLD, SKY, FLAME, PLAIN, EYE, GEM, DARK, smooth, octagon

DAIS_Y = 3.4
SCALE_X = -5.4
SCALE_Z = 46.5


def flames(b, r):
    b.lathe([(-0.1, r * 0.7), (0.5, r * 0.78), (1.2, r * 0.5), (2.0, r * 0.24), (2.8, 0.001)], 7, FLAME, 1)
    for i in range(4):
        a = i * 1.7 + 0.4
        with b.at(math.cos(a) * r * 0.45, 0, math.sin(a) * r * 0.45):
            b.lathe([(-0.1, r * 0.34), (0.5, r * 0.36), (1.0, r * 0.18), (1.5 + i * 0.12, 0.001)], 5, FLAME, 1)


def bowl(b, r):
    b.lathe([(-1.6, 0.05), (-1.35, r * 0.3), (-0.8, r * 0.75), (-0.2, r), (0.1, r * 1.08), (0.18, r * 1.0), (0.0, r * 0.88)], 16, GOLD, 1)
    b.torus(-0.02, r * 1.06, 0.07, GOLD, 16, 5)
    for i in range(8):
        a = i / 8 * TAU
        with b.at(math.cos(a) * r * 1.0, 0.1, math.sin(a) * r * 1.0, ry=-a + math.pi / 2):
            b.plate([(-0.2, -0.35), (0.2, -0.35), (0.16, 0.25), (0, 0.62), (-0.16, 0.25)], -0.05, 0.07, GOLD, bevel=0.02)
    b.gem(0, -1.75, 0, 0.18, 0.3, GEM, 6)


# Local origin on the floor; the bowl hangs towards +x.
def pillar():
    b = B()
    b.loft([(-0.5, 3.3, 3.3, 0.9), (3.6, 3.3, 3.3, 0.9), (4.3, 2.9, 2.9, 0.85)], STONE, 0, bevel=0.12)
    b.loft([(4.3, 3.0, 3.0, 0.88), (4.75, 3.0, 3.0, 0.88)], GOLD, bevel=0.08)
    b.loft([(4.7, 2.75, 2.75, 0.82), (5.3, 2.45, 2.45, 0.75)], PLAIN, 0)
    # Fluted shaft: eight ribs standing off a slimmer core.
    b.loft([(5.2, 2.1, 2.1, 0.7), (29.6, 2.0, 2.0, 0.66)], STONE, 0, sub=5)
    for i in range(8):
        a = i / 8 * TAU + TAU / 16
        d = 2.16
        with b.at(math.cos(a) * d, 0, math.sin(a) * d, ry=-a):
            b.loft([(5.3, 0.26, 0.42, 0.12), (16.4, 0.26, 0.42, 0.12)], PLAIN, 0)
            b.loft([(20.4, 0.26, 0.42, 0.12), (29.4, 0.26, 0.42, 0.12)], PLAIN, 0)
    # The carved band: stepped plates, a zigzag of gold, a row of jewels.
    for y, r, h, m in [(16.2, 2.75, 0.4, PLAIN), (16.6, 3.0, 0.26, GOLD), (16.86, 2.78, 3.1, STONE), (19.96, 3.0, 0.26, GOLD), (20.22, 2.75, 0.4, PLAIN)]:
        b.loft([(y, r, r, r * 0.29), (y + h, r, r, r * 0.29)], m, bevel=0.06)
    for q in range(4):
        with b.at(ry=q * math.pi / 2):
            for i in range(-1, 2):
                x = i * 1.24
                for s in (-1, 1):
                    p = [(x, 17.35), (x + s * 0.62, 18.45), (x, 19.55), (x, 19.12), (x + s * 0.38, 18.45), (x, 17.78)]
                    b.plate(p, 2.74, 2.94, GOLD, bevel=0.03)
                b.plate([(x, 18.02), (x + 0.23, 18.45), (x, 18.88), (x - 0.23, 18.45)], 2.74, 2.98, PLAIN, bevel=0.04)
    # Stepped head with brackets that carry the vault.
    for y, r, h, m in [(29.4, 2.6, 0.5, PLAIN), (29.9, 2.9, 0.3, GOLD), (30.2, 2.7, 1.2, STONE), (31.4, 3.4, 0.6, PLAIN), (32.0, 4.0, 0.4, GOLD), (32.4, 3.8, 1.4, STONE), (33.8, 4.7, 0.8, PLAIN), (34.6, 5.3, 0.4, GOLD), (35.0, 5.1, 2.2, STONE), (37.2, 6.2, 7.0, STONE)]:
        b.loft([(y, r, r, r * 0.28), (y + h, r, r, r * 0.28)], m, bevel=0.07)
    for q in range(4):
        with b.at(ry=q * math.pi / 2):
            b.plate([(2.1, 28.2), (2.7, 28.2), (3.2, 30.2), (4.5, 32.4), (5.0, 34.8), (2.1, 34.8)], -0.45, 0.45, PLAIN, bevel=0.08)
    # Arm, chains and fire bowl.
    b.plate([(2.3, 14.4), (2.9, 14.2), (4.9, 16.6), (5.1, 17.4), (4.6, 17.7), (4.2, 17.0), (2.3, 16.0)], -0.18, 0.18, GOLD, bevel=0.05)
    b.tube([(4.6, 17.7, 0), (4.6, 17.0, 0)], [0.07, 0.07], 5, GOLD)
    with b.at(4.6, 15, 0):
        bowl(b, 1.15)
        for i in range(3):
            a = i / 3 * TAU + 0.5
            b.tube([(math.cos(a) * 1.12, 0.1, math.sin(a) * 1.12), (0, 2.1, 0)], [0.045, 0.045], 4, GOLD)
        flames(b, 0.95)
    return b.build("pillar")


# A fire on a stone post, for the far end of the hall.
def post():
    b = B()
    b.loft([(-0.5, 1.2, 1.2, 0.35), (9.8, 1.0, 1.0, 0.3)], STONE, 0, bevel=0.08)
    for y in (9.6, 12.6):
        b.loft([(y, 1.25, 1.25, 0.36), (y + 0.4, 1.25, 1.25, 0.36)], GOLD, bevel=0.06)
    b.loft([(10, 1.0, 1.0, 0.3), (12.6, 0.9, 0.9, 0.27)], PLAIN, 0, bevel=0.06)
    b.loft([(13, 0.6, 0.6, 0.18), (13.8, 0.9, 0.9, 0.27)], PLAIN, bevel=0.06)
    with b.at(0, 15, 0):
        bowl(b, 1.2)
        flames(b, 1.0)
    return b.build("post")


# Sixteen metres of right-hand wall. Local x runs from the wall (32) inwards.
def bay():
    b = B()
    X = 32.5
    b.box(X + 0.6, -0.5, 0, 1.4, 44.5, 16, STONE, 0, sub=5)
    # Lower niche with a deep stepped frame for the guard.
    for k, (w, h, x) in enumerate([(4.6, 15.2, 31.7), (4.0, 14.3, 31.95)]):
        arch(b, w, h, x, 0.85, 0.5, PLAIN if k else STONE, 3.4)
    arch(b, 4.72, 15.35, 31.45, 0.16, 0.3, GOLD, 3.4)
    niche(b, 3.5, 13.4, 32.1, DARK, 3.4)
    b.box(30.7, -0.5, 0, 3.2, 4.4, 7.4, STONE, 0.12)
    b.box(30.7, 3.9, 0, 3.4, 0.24, 7.6, GOLD, 0.05)
    gallery(b)
    return b.build("bay")


# All of a bay that also stands over the arches of the side halls.
def gallery(b):
    # Half piers at both ends of the bay, one drawn per bay.
    b.loft([(-0.5, 1.7, 2.3, 0.6, 31, -8), (4.2, 1.7, 2.3, 0.6, 31, -8)], STONE, 0, bevel=0.1)
    b.loft([(4.2, 1.8, 2.4, 0.64, 31, -8), (4.6, 1.8, 2.4, 0.64, 31, -8)], GOLD, bevel=0.06)
    b.loft([(4.6, 1.3, 1.9, 0.5, 31, -8), (20.6, 1.3, 1.9, 0.5, 31, -8)], STONE, 0, sub=5)
    for s in (-1, 1):
        b.box(29.9, 5, -8 + s * 0.85, 0.5, 15.4, 0.5, PLAIN, 0.1)
    # Brackets under the gallery.
    b.plate([(30.2, 18.2), (30.6, 18.2), (31.5, 18.2), (31.5, 23.8), (25.9, 23.8), (26.1, 22.6), (28.4, 21.4)], -8.9, -7.1, STONE, bevel=0.12)
    b.plate([(26.3, 23.0), (28.5, 21.9), (30.0, 19.2), (30.3, 19.4), (28.9, 22.3), (26.5, 23.4)], -9.05, -6.95, GOLD, bevel=0.05)
    # Gallery floor, balustrade and rail.
    b.box(29, 23.8, 0, 6.6, 0.9, 16, STONE, 0.08, sub=5)
    b.box(25.8, 23.9, 0, 0.3, 0.55, 16, GOLD, 0.06)
    b.box(26.2, 26.5, 0, 0.62, 0.34, 16, PLAIN, 0.08)
    b.box(26.2, 24.7, 0, 0.55, 0.2, 16, PLAIN, 0.05)
    for i in range(8):
        z = -7 + i * 2
        with b.at(26.2, 24.9, z):
            b.lathe([(0, 0.2), (0.2, 0.22), (0.45, 0.3), (0.8, 0.13), (1.2, 0.13), (1.45, 0.22), (1.62, 0.22)], 7, PLAIN, 0)
        if i % 4 == 0:
            b.box(26.2, 24.7, z - 1, 0.8, 2.5, 0.8, STONE, 0.1)
            b.gem(26.2, 27.5, z - 1, 0.3, 0.5, GEM, 6)
    # Upper doorway off the gallery, lit from inside.
    arch(b, 2.5, 8.4, 31.7, 0.7, 0.5, PLAIN, 24.7)
    arch(b, 2.62, 8.55, 31.5, 0.12, 0.24, GOLD, 24.7)
    niche(b, 1.8, 7.7, 32.15, FLAME, 24.7)
    for z in (-0.9, 0, 0.9):
        b.box(31.95, 24.7, z, 0.12, 7.6, 0.14, DARK)
    for y in (26.6, 28.6, 30.6):
        b.box(31.95, y, 0, 0.12, 0.14, 3.5, DARK)
    # Wall panels between the piers.
    for s in (-1, 1):
        with b.at(32.0, 26.2, s * 4.9):
            b.box(0, 0, 0, 0.35, 7.8, 1.9, PLAIN, 0.1)
            for k in range(3):
                y = 1.2 + k * 2.4
                with b.at(-0.17, y, 0, ry=-math.pi / 2):
                    b.plate([(0, 0), (0.55, 1), (0, 2), (-0.55, 1)], 0, 0.14, GOLD, bevel=0.03)
    # Vault ribs: from the pier to the pillar line, then across the nave.
    rib(b, [(31.6, 24.7), (31.2, 30), (29.4, 35), (26, 39), (22, 41.4)], 1.0, -8)
    rib(b, [(10.2, 35.2), (9.6, 37.4), (7.6, 39.8), (4.2, 41.5), (0, 42.2)], 0.9, -8)
    b.box(16, 36.8, 0, 4.6, 6.4, 16, STONE, 0.15, sub=5)
    b.box(13.5, 37.6, 0, 0.35, 0.5, 16, GOLD, 0.06)
    b.box(16, 43, 0, 34, 1, 16, STONE, 0, sub=5)
    for k in range(4):
        x = 2.2 + k * 2.9
        b.box(x, 42.1, 0, 0.6, 0.9, 16, PLAIN, 0.1)



def outline(w, h, n=7):
    p = [(-w, 0)]
    r = w
    for i in range(n + 1):
        a = math.pi - math.pi * i / n
        p.append((math.cos(a) * r, h - r * 1.15 + math.sin(a) * r * 1.15))
    p.append((w, 0))
    return p


def arch(b, w, h, x, thick, deep, mat, y0):
    a = outline(w, h)
    c = outline(w + thick, h + thick)
    lv = []
    for (z0, y), (z1, yy) in zip(a, c):
        lv.append([(x, y + y0, z0), (x, yy + y0, z1), (x + deep, yy + y0, z1), (x + deep, y + y0, z0)])
    b.rings(lv, mat, 3, bevel=0.05)


def niche(b, w, h, x, mat, y0):
    p = [(x, y + y0, z) for z, y in outline(w, h)]
    q = [(x + 0.1, y + y0, z) for z, y in outline(w, h)]
    b.rings([p, q], mat, 3)


def rib(b, pts, w, z):
    p = smooth([(x, y, 0) for x, y in pts], 12)
    for r, d, m in [(w, 0.75, PLAIN), (w * 0.42, 1.05, GOLD)]:
        lv = []
        for i in range(12):
            a = p[max(0, i - 1)]
            c = p[min(11, i + 1)]
            tx = c[0] - a[0]
            ty = c[1] - a[1]
            l = math.hypot(tx, ty)
            nx = -ty / l
            ny = tx / l
            if ny > 0:
                nx = -nx
                ny = -ny
            x, y, _ = p[i]
            lv.append([(x + nx * d, y + ny * d, z - r), (x + nx * d, y + ny * d, z + r), (x - nx * 1.4, y - ny * 1.4, z + r), (x - nx * 1.4, y - ny * 1.4, z - r)])
        b.rings(lv, m, 3)


# The daylight end: gate, dais and steps, with one leaf hanging broken.
def gate():
    b = B()
    z = 64
    y = DAIS_Y
    for s in (-1, 1):
        b.box(s * 20, -0.5, z + 1, 26, 44.5, 3, STONE, 0, sub=5)
        b.add([(s * 7, y + 16.3, z - 0.5), (s * 7, y + 24, z - 0.5), (s * 3.5, y + 24, z - 0.5), (s * 7, y + 16.3, z + 1), (s * 7, y + 24, z + 1), (s * 3.5, y + 24, z + 1)], [(0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (0, 3, 4, 1), (1, 4, 5, 2)], PLAIN)
        b.box(s * 3.5, y, z, 0.7, 24, 0.7, GOLD, 0.1)
        for k, (dx, w, m) in enumerate([(7.7, 1.3, GOLD), (9.0, 1.5, PLAIN), (10.4, 1.4, STONE)]):
            h = 16.8 + k * 0.7
            b.box(s * dx, y - 0.5, z - 0.9 + k * 0.25, w, h, 1.8 - k * 0.3, m, 0.14)
            with b.at(s * dx, y + h - 0.6, z - 0.9 + k * 0.25, rz=s * 0.427):
                b.box(0, 0, 0, w, 9.2 + k * 0.6, 1.8 - k * 0.3, m, 0.14)
        # Leaves of the great door stand open against the wall.
        with b.at(s * 7.4, y, z - 1.6, ry=s * 1.05):
            b.box(s * 3.2, 0, 0, 6.2, 16.2, 0.5, PLAIN, 0.1)
            for f in (0.35, -0.35):
                for i in range(4):
                    yy = 1.2 + i * 3.8
                    b.box(s * 3.2, yy, f, 6.3, 0.5, 0.2, GOLD, 0.05)
                    for c in (-1, 1):
                        with b.at(s * 3.2 + c * 1.5, yy + 1.0, f):
                            b.plate([(0, 0), (1.1, 1.1), (0, 2.2), (-1.1, 1.1)], -0.1, 0.1, GOLD, bevel=0.03)
                            b.plate([(0, 0.55), (0.5, 1.1), (0, 1.65), (-0.5, 1.1)], -0.16, 0.16, PLAIN, bevel=0.03)
        b.box(s * 12.6, 0, 57, 1.0, 5.4, 1.0, PLAIN, 0.12)
        b.gem(s * 12.6, 5.6, 57, 0.4, 0.6, GEM, 6)
        b.box(s * 8.9, -0.5, 57, 0.8, y + 1.7, 14, STONE, 0.12, sub=4)
        b.box(s * 8.9, y + 1.2, 57, 1.05, 0.25, 14.2, GOLD, 0.05)
        with b.at(s * 8.9, y + 1.45, 49.9):
            lion(b)
    b.box(0, y + 24, z + 1, 14, 17, 3, STONE, 0, sub=5)
    b.box(0, y + 23.9, z - 0.9, 8.6, 1.3, 1.8, GOLD, 0.14)
    b.box(0, y + 25.6, z - 0.7, 12, 1.4, 1.4, PLAIN, 0.14)
    for i in range(-2, 3):
        with b.at(i * 2.3, y + 26.3, z - 1.35):
            b.plate([(0, -0.5), (0.5, 0), (0, 0.5), (-0.5, 0)], -0.12, 0.1, GOLD, bevel=0.03)
    b.box(0, y + 12.6, z, 14, 0.8, 0.7, GOLD, 0.1)
    b.box(0, y, z + 0.6, 14, 24.2, 0.1, SKY)
    b.box(0, -0.5, 57, 17, 0.5 + y, 14, PLAIN, 0.05, sub=4)
    b.box(0, y, 57, 7, 0.03, 13, GOLD)
    b.box(0, y, 57, 6.5, 0.05, 12.5, STONE)
    for i in range(9):
        h = max(0.05, y - (i + 0.5) * 0.385)
        b.box(0, -0.5, 50 - 0.35 - i * 0.7, 17, 0.5 + h, 0.7, PLAIN, 0.05)
        b.box(0, h - 0.06, 50 - 0.72 - i * 0.7, 6.5, 0.05, 0.06, GOLD)
    return b.build("gate")


# A squat stone beast for the end of each parapet.
def lion(b):
    with b.at(s=0.9):
        b.loft([(0, 0.6, 1.1, 0.2), (0.2, 0.6, 1.1, 0.2)], PLAIN, bevel=0.04)
        b.loft([(0.2, 0.5, 0.75, 0.2, 0, 0.2), (0.9, 0.45, 0.6, 0.18, 0, 0.1), (1.5, 0.36, 0.4, 0.14, 0, -0.25)], STONE, bevel=0.05)
        for s in (-1, 1):
            b.loft([(0.2, 0.17, 0.32, 0.06, s * 0.3, -0.75), (0.4, 0.15, 0.2, 0.06, s * 0.3, -0.7), (1.2, 0.17, 0.2, 0.06, s * 0.28, -0.4)], PLAIN, bevel=0.03)
        b.ball(0, 1.75, -0.5, 0.42, 0.42, 0.45, PLAIN, 10, 7)
        b.box(0, 1.45, -0.98, 0.4, 0.3, 0.34, PLAIN, 0.06)
        for i in range(9):
            a = math.pi * (i / 8)
            b.tube([(math.cos(a) * 0.36, 1.75 + math.sin(a) * 0.36, -0.42), (math.cos(a) * 0.72, 1.7 + math.sin(a) * 0.68, -0.2)], [0.16, 0.01], 5, GOLD)


# King's niche, end wall and plinth.
def throne():
    b = B()
    z = -65
    b.box(0, -0.5, z, 68, 44.5, 3, STONE, 0, sub=5)
    for k, (w, h, m) in enumerate([(13.4, 40.5, STONE), (12.0, 38.6, GOLD), (11.4, 38.0, PLAIN)]):
        t = [(-w, 0), (-w, h * 0.7), (-w * 0.55, h * 0.93), (0, h), (w * 0.55, h * 0.93), (w, h * 0.7), (w, 0)]
        b.plate(t, z + 1.5, z + 2.1 + k * 0.5, m, bevel=0.12)
    for i in range(11):
        a = math.pi * i / 10
        x = math.cos(a)
        y = math.sin(a)
        with b.at(x * 7.2, 28 + y * 5.2, z + 3.2, rz=a - math.pi / 2):
            b.plate([(-0.45, 0), (0.45, 0), (0.75, 4.2), (0, 5.8), (-0.75, 4.2)], 0, 0.35, GOLD, bevel=0.08)
    for s in (-1, 1):
        for x in (15.5, 21.5):
            b.loft([(-0.5, 1.5, 1.2, 0.4, s * x, z + 2.2), (36, 1.4, 1.1, 0.4, s * x, z + 2.2)], PLAIN, 0, sub=6)
            for y in (12, 24, 34):
                b.loft([(y, 1.75, 1.45, 0.45, s * x, z + 2.2), (y + 0.7, 1.75, 1.45, 0.45, s * x, z + 2.2)], GOLD, bevel=0.08)
        for y in (15, 25.5):
            with b.at(s * 18.5, y, z + 1.6):
                rune(b, int(y) + (0 if s < 0 else 1))
        for y in (15, 25.5):
            with b.at(s * 27, y, z + 1.6):
                rune(b, int(y) + (2 if s < 0 else 3))
    b.box(0, -0.5, -56, 16.6, 1.5, 16, STONE, 0.3)
    return b.build("throne")


# Straight-cut marks 6 m tall, made up for this hall.
def rune(b, n):
    marks = [
        [((0, 0), (0, 6)), ((0, 6), (1.6, 4.4)), ((0, 3.6), (1.6, 2))],
        [((-1, 0), (-1, 6)), ((1, 0), (1, 6)), ((-1, 4.4), (1, 2.4))],
        [((0, 0), (0, 6)), ((0, 3), (1.5, 5)), ((0, 3), (-1.5, 5))],
        [((-1, 0), (0, 6)), ((0, 6), (1, 0)), ((-0.6, 2.4), (0.6, 2.4))],
    ]
    for (x0, y0), (x1, y1) in marks[n % 4]:
        dx = x1 - x0
        dy = y1 - y0
        l = math.hypot(dx, dy)
        px = -dy / l * 0.22
        py = dx / l * 0.22
        b.plate([(x0 + px, y0 + py), (x1 + px, y1 + py), (x1 - px, y1 - py), (x0 - px, y0 - py)], 0, 0.2, GOLD, bevel=0.03)


# The bridge across the hall, with the noon bell under it.
def bridge():
    b = B()
    b.box(0, 30, 0, 52.4, 0.9, 5, STONE, 0.1, sub=6)
    for s in (-1, 1):
        b.box(0, 30.9, s * 2.35, 52.4, 0.25, 0.5, GOLD, 0.05)
        b.box(0, 32.6, s * 2.35, 52.4, 0.3, 0.62, PLAIN, 0.07)
        for i in range(-12, 13):
            with b.at(i * 2.1, 31.1, s * 2.35):
                b.lathe([(0, 0.18), (0.25, 0.2), (0.5, 0.27), (0.85, 0.11), (1.2, 0.12), (1.5, 0.2)], 7, PLAIN, 0)
        lv = []
        for i in range(13):
            x = -10.5 + i * 1.75
            y = 29.9 - 4.8 * (abs(x) / 10.5) ** 2.6
            lv.append([(x, y, s * 1.5 - 0.7), (x, y, s * 1.5 + 0.7), (x, 30.1, s * 1.5 + 0.7), (x, 30.1, s * 1.5 - 0.7)])
        b.rings(lv, STONE, 3)
        b.rings([[(p[0][0], p[0][1] - 0.25, s * 1.5 - 0.8), (p[0][0], p[0][1] - 0.25, s * 1.5 + 0.8), (p[0][0], p[0][1] + 0.1, s * 1.5 + 0.8), (p[0][0], p[0][1] + 0.1, s * 1.5 - 0.8)] for p in lv], GOLD, 3)
        b.plate([(s * 13.4, 26), (s * 14.2, 26), (s * 14.2, 30.2), (s * 10.4, 30.2)], -1.9, 1.9, PLAIN, bevel=0.1)
    for i in range(10):
        with b.at(8.5, 29.6 - i * 0.95, 0, ry=(i % 2) * math.pi / 2):
            ring_link(b, 0.52, 0.22, 0.075)
    return b.build("bridge")


def ring_link(b, h, w, r):
    p = [(math.cos(i / 10 * TAU) * w, math.sin(i / 10 * TAU) * h, 0) for i in range(11)]
    b.tube(p, [r] * 11, 5, GOLD, caps=0)


# Origin at the crown of the bell, so the shader can swing it.
def bell():
    b = B()
    b.limb = 4
    b.lathe([(0, 0.5), (-0.25, 0.9), (-0.7, 1.15), (-1.9, 1.35), (-2.9, 1.75), (-3.5, 2.25), (-3.75, 2.35), (-3.85, 2.2), (-3.6, 1.95), (-2.8, 1.5), (-1.0, 1.1), (-0.6, 0.4)], 24, GOLD, 1)
    for y, r in ((-0.95, 1.22), (-2.4, 1.56), (-3.3, 2.12)):
        b.torus(y, r, 0.07, GOLD, 24, 5)
    b.torus(0.25, 0.3, 0.12, GOLD, 10, 6)
    b.tube([(0, -0.4, 0), (0, -3.3, 0)], [0.09, 0.12], 6, DARK)
    b.ball(0, -3.5, 0, 0.42, 0.45, 0.42, DARK, 10, 7)
    for i in range(12):
        a = i / 12 * TAU
        with b.at(math.cos(a) * 1.41, -2.0, math.sin(a) * 1.41, ry=-a + math.pi / 2):
            b.plate([(0, -0.3), (0.18, 0), (0, 0.3), (-0.18, 0)], -0.08, 0.08, PLAIN, bevel=0.02)
    return b.build("bell")


# The scale where gold is sold. Limb 1 is the beam, 2 and 3 the pans.
def scale():
    b = B()
    # Its own landing, so no step or coin runs through the foot.
    b.box(0, -0.5, 0, 3.8, 2.7, 3.8, STONE, 0.08)
    b.box(0, 2.2, 0, 4.0, 0.24, 4.0, PLAIN, 0.06)
    b.box(0, 1.9, 0, 3.92, 0.16, 3.92, GOLD, 0.04)
    with b.at(0, 3.2, 0):
        b.loft([(-2.2, 1.35, 1.35, 0.4), (-0.4, 1.25, 1.25, 0.38), (0.1, 0.9, 0.9, 0.28)], STONE, 0, bevel=0.07)
        b.loft([(-0.35, 1.36, 1.36, 0.42), (-0.12, 1.36, 1.36, 0.42)], GOLD, bevel=0.05)
        b.lathe([(0.1, 0.62), (0.3, 0.66), (0.42, 0.4), (0.7, 0.24), (1.6, 0.2), (1.7, 0.32), (1.85, 0.32), (1.95, 0.2), (3.6, 0.17), (3.75, 0.3), (3.95, 0.3), (4.1, 0.16), (4.5, 0.15)], 12, GOLD)
        for i in range(4):
            a = i / 4 * TAU + 0.785
            b.tube(smooth([(math.cos(a) * 0.25, 1.3, math.sin(a) * 0.25), (math.cos(a) * 0.75, 0.9, math.sin(a) * 0.75), (math.cos(a) * 0.95, 0.15, math.sin(a) * 0.95), (math.cos(a) * 1.15, 0.1, math.sin(a) * 1.15)], 7), [0.06, 0.09, 0.1, 0.1, 0.1, 0.09, 0.05], 6, GOLD)
        b.gem(0, 5.35, 0, 0.26, 0.5, GEM, 8)
        b.lathe([(4.85, 0.2), (5.0, 0.3), (5.12, 0.18)], 8, GOLD)
        b.limb = 1
        arm = []
        for i in range(17):
            x = -2.7 + i * 0.3375
            arm.append((x, 4.62 + 0.24 * math.cos(x / 2.7 * math.pi) - 0.02 * abs(x), 0))
        b.tube(arm, [0.05, 0.09, 0.1, 0.1, 0.11, 0.12, 0.13, 0.16, 0.2, 0.16, 0.13, 0.12, 0.11, 0.1, 0.1, 0.09, 0.05], 8, GOLD)
        for s in (-1, 1):
            b.ball(s * 2.66, 4.42, 0, 0.13, 0.13, 0.13, GOLD, 8, 6)
            for k in range(3):
                b.tube(smooth([(s * (0.5 + k * 0.6), 4.8 - k * 0.1, 0), (s * (0.75 + k * 0.6), 5.12 - k * 0.12, 0), (s * (0.98 + k * 0.6), 4.98 - k * 0.12, 0), (s * (0.84 + k * 0.6), 4.86 - k * 0.12, 0)], 7), [0.05, 0.05, 0.045, 0.04, 0.035, 0.03, 0.02], 5, GOLD)
            b.limb = 2 if s < 0 else 3
            for i in range(3):
                a = i / 3 * TAU + 0.5
                x = s * 2.6 + math.cos(a) * 1.06
                q = math.sin(a) * 1.06
                b.tube([(x, 1.92, q), (s * 2.6, 4.4, 0)], [0.028, 0.028], 4, GOLD)
                b.ball(x, 1.92, q, 0.08, 0.08, 0.08, GOLD, 7, 5)
            with b.at(s * 2.6, 0, 0):
                b.lathe([(1.45, 0.001), (1.5, 0.45), (1.66, 0.88), (1.9, 1.1), (1.98, 1.14), (1.96, 1.04), (1.7, 0.8), (1.6, 0.4), (1.58, 0.001)], 18, GOLD, 0)
                b.lathe([(1.32, 0.001), (1.4, 0.13), (1.48, 0.06)], 8, GOLD)
            b.limb = 1
    return b.build("scale")


# The hidden door in the west wall. Limb 5 is the slab that sinks.
def door():
    b = B()
    b.limb = 5
    b.box(0, 0, 0, 0.5, 6.0, 3.2, STONE, 0.05)
    b.limb = 0
    for s in (-1, 1):
        b.box(-0.05, 0, s * 1.95, 0.7, 6.2, 0.6, STONE, 0.08)
    b.box(-0.03, 6.0, 0, 0.78, 0.75, 4.7, PLAIN, 0.08)
    b.box(-0.6, 0, 0, 0.3, 6.0, 3.3, DARK)
    b.box(0, -4.0, 0, 0.9, 4.0, 4.6, STONE, 0.08)
    # A thrush on a ledge over the door is the only sign.
    b.box(0.3, 7.6, 0, 0.7, 0.14, 0.8, PLAIN, 0.03)
    with b.at(0.45, 7.74, 0, ry=0.5, s=2.1):
        b.ball(0, 0.27, 0, 0.17, 0.18, 0.27, GOLD, 10, 7)
        b.ball(0, 0.5, 0.18, 0.12, 0.12, 0.13, GOLD, 9, 6)
        b.tube([(0, 0.49, 0.28), (0, 0.46, 0.42)], [0.045, 0.002], 5, GOLD)
        b.tube([(0, 0.26, -0.2), (0, 0.2, -0.52)], [0.1, 0.09], 6, GOLD, flat=0.3)
        for s in (-1, 1):
            b.tube([(s * 0.16, 0.34, 0.05), (s * 0.17, 0.27, -0.15), (s * 0.08, 0.2, -0.36)], [0.1, 0.12, 0.02], 6, GOLD, flat=0.35)
            b.tube([(s * 0.06, 0.12, 0.02), (s * 0.06, 0.0, 0.04)], [0.02, 0.02], 4, GOLD)
            b.ball(s * 0.09, 0.53, 0.25, 0.022, 0.022, 0.02, DARK, 6, 4)
    return b.build("door")


# The stone floor, with a gold star nobody sees until the gold is gone.
def floor():
    b = B()
    b.box(0, -0.9, 0, 66, 0.9, 131, STONE)
    for i in range(16):
        a = i / 16 * TAU
        r = 15 if i % 2 == 0 else 9
        c = math.cos(a)
        s = math.sin(a)
        with b.at(0, 0.0, -14, rx=-math.pi / 2):
            b.plate([(c * 2, s * 2), (c * r * 0.45 - s * 0.9, s * r * 0.45 + c * 0.9), (c * r, s * r), (c * r * 0.45 + s * 0.9, s * r * 0.45 - c * 0.9)], 0, 0.025, GOLD)
    return b.build("floor")
