# The two side halls: arches, room shell, forge, well, gongs and small things.
import math
from kit import B, TAU, STONE, GOLD, FLAME, PLAIN, GEM, DARK, smooth
import hall

ARCH_W = 5.5
ARCH_H = 17.0
ROOF = 33.0
# Paints of the treasure shader.
T_GOLD = 1
T_JEWEL = 2
T_STEEL = 3
T_WOOD = 4
T_BREAD = 5


# One wall bay with a great open arch instead of the guard's niche.
def arcade():
    b = B()
    hole = hall.outline(ARCH_W, ARCH_H, 11)
    pts = [(-8, -0.5)] + [(-ARCH_W, -0.5)] + hole[1:-1] + [(ARCH_W, -0.5), (8, -0.5), (8, 44), (-8, 44)]
    rows = [[(32.4, y, z) for z, y in pts], [(35.1, y, z) for z, y in pts]]
    b.rings(rows, STONE, 3, sub=5)
    for x, d in ((31.7, 0.7), (34.95, 0.55)):
        hall.arch(b, ARCH_W, ARCH_H, x, 0.85, d, PLAIN, 0)
    hall.arch(b, ARCH_W + 0.12, ARCH_H + 0.12, 31.45, 0.18, 0.3, GOLD, 0)
    hall.arch(b, ARCH_W + 0.12, ARCH_H + 0.12, 35.45, 0.18, 0.3, GOLD, 0)
    # A keystone with a jewel, on both faces.
    for x in (31.3, 35.6):
        b.loft([(ARCH_H - 0.5, 0.4, 0.75, 0.1, x, 0), (ARCH_H + 1.5, 0.45, 1.0, 0.1, x, 0)], GOLD, bevel=0.06)
        b.gem(x + (0.42 if x > 33 else -0.42), ARCH_H + 0.5, 0, 0.34, 0.6, GEM, 6)
    # Half piers towards the side hall.
    b.loft([(-0.5, 1.0, 2.3, 0.5, 35.4, -8), (4.2, 1.0, 2.3, 0.5, 35.4, -8)], STONE, 0, bevel=0.1)
    b.loft([(4.2, 1.1, 2.4, 0.54, 35.4, -8), (4.6, 1.1, 2.4, 0.54, 35.4, -8)], GOLD, bevel=0.06)
    b.loft([(4.6, 0.7, 1.6, 0.4, 35.4, -8), (ROOF, 0.7, 1.6, 0.4, 35.4, -8)], STONE, 0, sub=5)
    for y in (20, 28):
        b.box(35.3, y, 0, 0.7, 0.5, 16, GOLD if y == 20 else PLAIN, 0.06)
    hall.gallery(b)
    return b.build("arcade")


# Floor, three walls and roof of a side hall. The arches close the fourth.
def wing():
    b = B()
    b.box(48.5, -0.9, 0, 30, 0.9, 49, STONE)
    b.box(62.6, -0.5, 0, 2.2, ROOF + 1, 50, STONE, 0, sub=5)
    for s in (-1, 1):
        b.box(48.3, -0.5, s * 24.1, 27, ROOF + 1, 2.0, STONE, 0, sub=5)
        # Tall blind arches with a gold mark in each.
        for x in (42.2, 54.8):
            with b.at(x, 0, s * 22.95, ry=math.pi / 2):
                hall.arch(b, 3.6, 16.5, -0.25, 0.6, 0.5, PLAIN, 5)
                hall.arch(b, 3.75, 16.65, -0.38, 0.14, 0.74, GOLD, 5)
            with b.at(x, 10, s * 23.05, ry=0 if s < 0 else math.pi):
                hall.rune(b, int(x) + (0 if s < 0 else 1))
        b.box(48.3, 28, s * 22.9, 27, 0.5, 0.6, PLAIN, 0.06)
        b.box(48.3, 20.6 + 3, s * 22.9, 27, 0.4, 0.5, GOLD, 0.05)
    # Ribs of the far wall, then the beams they carry.
    for z in (-23, -16, -8, 8, 16, 23):
        b.loft([(-0.5, 0.8, 1.2, 0.3, 61.4, z), (4.4, 0.8, 1.2, 0.3, 61.4, z)], STONE, 0, bevel=0.08)
        b.loft([(4.4, 0.9, 1.3, 0.34, 61.4, z), (4.8, 0.9, 1.3, 0.34, 61.4, z)], GOLD, bevel=0.05)
        b.loft([(4.8, 0.5, 0.8, 0.2, 61.4, z), (ROOF, 0.5, 0.8, 0.2, 61.4, z)], PLAIN, 0, sub=6)
    b.box(48.3, ROOF, 0, 28.5, 1, 49, STONE, 0, sub=5)
    for z in (-16, -8, 0, 8, 16):
        b.box(48.3, ROOF - 1.5, z, 27.5, 1.6, 1.4, PLAIN, 0.14, sub=6)
        b.box(48.3, ROOF - 1.75, z, 27.5, 0.28, 0.7, GOLD, 0.05)
    for x in (41, 48.3, 55.6):
        b.box(x, ROOF - 0.9, 0, 0.8, 0.95, 47, PLAIN, 0.1, sub=6)
    return b.build("wing")


# A furnace with a face, and the anvil. Limb 6 is the fire.
def forge():
    b = B()
    b.loft([(-0.5, 3.2, 6.6, 0.9, 58.8, 0), (3.6, 3.2, 6.6, 0.9, 58.8, 0)], STONE, 0, bevel=0.14, sub=4)
    b.loft([(3.6, 3.4, 6.8, 0.95, 58.8, 0), (4.2, 3.4, 6.8, 0.95, 58.8, 0)], GOLD, bevel=0.1)
    b.loft([(4.2, 2.7, 6.0, 0.8, 58.9, 0), (15.5, 2.5, 5.6, 0.8, 59.1, 0)], STONE, 0, sub=4)
    b.loft([(15.5, 2.9, 6.0, 0.9, 59.0, 0), (16.1, 2.9, 6.0, 0.9, 59.0, 0)], GOLD, bevel=0.1)
    b.loft([(16.1, 2.5, 5.4, 0.8, 59.2, 0), (19.5, 1.8, 3.4, 0.6, 59.8, 0), (ROOF, 1.7, 3.0, 0.55, 59.9, 0)], STONE, 0, sub=5)
    for y in (22, 27):
        b.loft([(y, 2.0, 3.6, 0.6, 59.8, 0), (y + 0.6, 2.0, 3.6, 0.6, 59.8, 0)], GOLD, bevel=0.08)
    # The mouth: stepped arches round a dark hole, with iron teeth.
    for k, (w, h, x, m) in enumerate([(3.0, 6.6, 55.6, PLAIN), (3.5, 7.2, 55.85, GOLD)]):
        hall.arch(b, w, h, x, 0.55, 0.9, m, 4.2)
    hall.niche(b, 3.05, 6.7, 56.1, DARK, 4.2)
    for z in (-2.1, -0.7, 0.7, 2.1):
        with b.at(55.75, 4.2, z, ry=math.pi / 2):
            b.plate([(-0.42, 0), (0.42, 0), (0, 1.25)], -0.12, 0.12, PLAIN, bevel=0.03)
    # Two eyes under heavy brows.
    for s in (-1, 1):
        with b.at(56.25, 13.2, s * 2.5, ry=-math.pi / 2):
            eye = [(-1.0, 0), (0, 0.75), (1.0, 0), (0, -0.55)]
            b.plate([(x * 1.35, y * 1.4) for x, y in eye], -0.12, 0.2, GOLD, bevel=0.05)
            b.plate(eye, 0.12, 0.26, DARK, bevel=0.02)
            b.limb = 6
            b.plate([(x * 0.9, y * 0.86) for x, y in eye], 0.2, 0.34, FLAME)
            b.limb = 0
            b.plate([(-1.8, 1.0), (1.8, 1.0), (1.8, 1.75), (-1.8, 1.75)], -0.1, 0.55, PLAIN, bevel=0.1)
    b.limb = 6
    for i in range(7):
        z = -2.4 + i * 0.8
        h = 3.6 + (i % 3) * 0.9 - abs(z) * 0.35
        with b.at(55.55 - (i % 2) * 0.35, 4.3, z):
            b.lathe([(0, 0.5), (h * 0.22, 0.62), (h * 0.5, 0.42), (h * 0.78, 0.18), (h, 0.001)], 6, FLAME, 1)
    b.limb = 0
    # Bellows on both sides.
    for s in (-1, 1):
        with b.at(57.2, 6.6, s * 6.9):
            b.loft([(-1.6, 1.0, 0.5, 0.2), (0.4, 1.3, 0.75, 0.25), (1.6, 0.7, 0.45, 0.15)], PLAIN, bevel=0.06)
            for y in (-0.9, -0.1, 0.7):
                b.loft([(y, 1.35, 0.85, 0.25), (y + 0.16, 1.35, 0.85, 0.25)], GOLD, bevel=0.03)
    anvil(b)
    return b.build("forge")


# Anvil for a giant, with his hammer left on it.
def anvil(b):
    with b.at(45.5, 0, 0):
        b.loft([(-0.5, 2.5, 3.5, 0.5), (3.0, 2.4, 3.4, 0.5)], STONE, 0, bevel=0.1, sub=3)
        b.loft([(3.0, 2.55, 3.55, 0.5), (3.35, 2.55, 3.55, 0.5)], GOLD, bevel=0.06)
        b.loft([(3.35, 1.8, 2.8, 0.4), (4.0, 1.5, 2.3, 0.4), (4.7, 0.95, 1.5, 0.3), (5.3, 1.05, 1.9, 0.3), (5.9, 1.4, 3.0, 0.3), (7.3, 1.45, 3.1, 0.2)], PLAIN, bevel=0.1)
        b.tube([(0, 6.75, -2.8), (0, 6.8, -4.2), (0, 6.95, -5.6), (0, 7.1, -6.6)], [1.05, 0.8, 0.45, 0.02], 10, PLAIN, flat=0.6)
        b.loft([(7.3, 1.5, 3.15, 0.2), (7.42, 1.5, 3.15, 0.2)], GOLD, bevel=0.03)
        with b.at(0.2, 8.15, 0.7, ry=0.5):
            b.box(0, -0.72, 0, 1.5, 1.45, 2.6, PLAIN, 0.16)
            b.box(0, -0.8, 0, 1.6, 1.6, 0.4, GOLD, 0.06)
            b.tube([(0.7, 0, 0), (5.4, -0.6, 0.2)], [0.2, 0.24], 8, DARK)
            b.tube([(4.6, -0.5, 0.17), (5.5, -0.62, 0.2)], [0.29, 0.31], 8, GOLD)


# A deep well under a frame with a bucket. Origin on the floor.
def well():
    b = B()
    b.lathe([(-0.5, 3.45), (5.5, 3.3), (5.6, 3.65), (6.4, 3.65), (6.45, 3.55), (6.45, 2.75), (6.3, 2.65), (2.2, 2.6)], 20, STONE, 0)
    b.lathe([(2.3, 2.62), (2.31, 0.01)], 20, DARK, 0)
    b.lathe([(3.4, 2.58), (2.3, 2.58)], 20, DARK, 0)
    b.torus(5.55, 3.5, 0.13, GOLD, 24, 5)
    b.torus(6.42, 3.15, 0.1, GOLD, 24, 5)
    for i in range(10):
        a = i / 10 * TAU
        with b.at(math.cos(a) * 3.42, 3.2, math.sin(a) * 3.42, ry=-a + math.pi / 2):
            b.plate([(0, -1.2), (0.55, 0), (0, 1.2), (-0.55, 0)], -0.1, 0.12, GOLD if i % 2 else PLAIN, bevel=0.03)
    for s in (-1, 1):
        b.loft([(5.2, 0.42, 0.42, 0.12, 0, s * 3.2), (12.4, 0.36, 0.36, 0.1, 0, s * 3.2)], PLAIN, 0, bevel=0.05)
        b.loft([(12.2, 0.55, 0.55, 0.16, 0, s * 3.2), (12.9, 0.55, 0.55, 0.16, 0, s * 3.2)], GOLD, bevel=0.05)
    b.tube([(0, 11.4, -3.9), (0, 11.4, 3.9)], [0.3, 0.3], 9, DARK)
    b.tube([(0, 11.4, -0.8), (0, 11.4, 0.8)], [0.5, 0.5], 12, PLAIN)
    b.tube([(0.45, 11.4, 0), (0.45, 9.0, 0)], [0.06, 0.06], 5, GOLD)
    with b.at(0.45, 8.1, 0):
        b.lathe([(-0.5, 0.42), (0.45, 0.58), (0.5, 0.62), (0.5, 0.5), (-0.35, 0.36)], 12, GOLD, 1)
        b.tube(smooth([(-0.55, 0.45, 0), (0, 1.0, 0), (0.55, 0.45, 0)], 8), [0.04] * 8, 5, GOLD)
    return b.build("well")


# Three gongs on the far wall. Limb 7 swings; each hangs in its own frame.
def gongs():
    b = B()
    for zw, r in ((-38, 2.2), (-24, 3.0), (-10, 1.5)):
        z = -(zw + 24)
        y = 9.6
        for s in (-1, 1):
            b.loft([(-0.5, 0.4, 0.4, 0.1, 60.7, z + s * (r + 0.8)), (y + r + 1.4, 0.34, 0.34, 0.1, 60.7, z + s * (r + 0.8))], PLAIN, 0, bevel=0.05)
            b.gem(60.7, y + r + 2.2, z + s * (r + 0.8), 0.3, 0.6, GEM, 6)
        b.box(60.7, y + r + 0.9, z, 0.7, 0.7, r * 2 + 2.8, GOLD, 0.08)
        b.limb = 7
        for s in (-1, 1):
            b.tube([(60.5, y + r + 1, z + s * r * 0.4), (60.5, y + r * 0.86, z + s * r * 0.4)], [0.05, 0.05], 4, GOLD)
        with b.at(60.5, y, z, rz=math.pi / 2):
            b.lathe([(-0.2, r * 0.96), (-0.2, r), (0.16, r), (0.16, r * 0.9), (0.06, r * 0.82), (0.1, r * 0.4), (0.2, r * 0.32), (0.42, r * 0.24), (0.46, 0.001)], 28, GOLD, 1)
            b.torus(0.12, r * 0.62, 0.05, GOLD, 28, 4)
        # One, two or three jewels say how great it is.
        n = 1 if r < 2 else 2 if r < 3 else 3
        for i in range(n):
            a = math.pi / 2 + (i - (n - 1) / 2) * 0.5
            with b.at(60.3, y + math.sin(a) * r * 0.76, z + math.cos(a) * r * 0.76, rz=math.pi / 2):
                b.gem(0, 0, 0, 0.19, 0.3, GEM, 6)
        b.limb = 0
    return b.build("gongs")


# A chest that eats. Limb 1 is the lid, hinged at the back.
def mimic():
    b = B()
    b.box(0, -0.42, 0, 1.2, 0.5, 0.74, T_WOOD, 0.03)
    for x in (-0.54, 0, 0.54):
        b.box(x * 1.03, -0.44, 0, 0.12, 0.54, 0.8, T_GOLD, 0.018)
    b.box(0, 0.02, 0, 1.29, 0.08, 0.82, T_GOLD, 0.018)
    for s in (-1, 1):
        for q in (-1, 1):
            b.ball(s * 0.46, -0.5, q * 0.26, 0.15, 0.1, 0.19, T_GOLD, 9, 6)
    for i in range(8):
        x = -0.49 + i * 0.14
        with b.at(x, 0.1, 0.36):
            b.lathe([(0, 0.055), (0.19, 0.001)], 5, T_STEEL)
    for s in (-1, 1):
        for i in range(3):
            with b.at(s * 0.57, 0.1, 0.2 - i * 0.18):
                b.lathe([(0, 0.05), (0.15, 0.001)], 5, T_STEEL)
    # The tongue hangs out over the lock.
    b.tube(smooth([(0.1, 0.06, -0.2), (0.12, 0.15, 0.15), (0.16, 0.13, 0.46), (0.2, -0.16, 0.56), (0.2, -0.3, 0.6)], 10), [0.16, 0.17, 0.17, 0.17, 0.17, 0.16, 0.15, 0.14, 0.11, 0.04], 8, T_JEWEL, flat=0.35)
    b.limb = 1
    lv = []
    for i in range(9):
        a = math.pi * i / 8
        lv.append((math.cos(a) * -0.38, 0.11 + math.sin(a) * 0.32))
    b.rings([[(x, y, z) for z, y in lv] for x in (-0.58, 0.58)], T_WOOD)
    for x in (-0.54, 0, 0.54):
        b.rings([[(x + d, 0.1 + (y - 0.1) * 1.08, z * 1.05) for z, y in lv] for d in (-0.06, 0.06)], T_GOLD)
    for i in range(7):
        with b.at(-0.42 + i * 0.14, 0.12, 0.36, rx=math.pi):
            b.lathe([(0, 0.05), (0.15, 0.001)], 5, T_STEEL)
    for s in (-1, 1):
        b.ball(s * 0.24, 0.44, 0.22, 0.15, 0.15, 0.13, T_STEEL, 11, 8)
        b.ball(s * 0.24, 0.45, 0.32, 0.075, 0.085, 0.05, T_JEWEL, 9, 6)
    return b.build("mimic", 38)


# The duck. Solid gold, one bread-coloured beak, no worries.
def duck():
    b = B()
    b.ball(0, -0.1, 0, 0.46, 0.36, 0.6, T_GOLD, 18, 12)
    b.tube(smooth([(0, -0.02, -0.42), (0, 0.12, -0.62), (0, 0.34, -0.74)], 6), [0.26, 0.22, 0.17, 0.12, 0.07, 0.01], 9, T_GOLD, flat=0.5)
    b.tube([(0, 0.05, 0.3), (0, 0.3, 0.36), (0, 0.45, 0.38)], [0.26, 0.2, 0.2], 12, T_GOLD)
    b.ball(0, 0.56, 0.4, 0.3, 0.29, 0.31, T_GOLD, 16, 11)
    b.ball(0, 0.5, 0.74, 0.17, 0.045, 0.17, T_BREAD, 11, 6)
    b.ball(0, 0.44, 0.71, 0.15, 0.035, 0.14, T_BREAD, 11, 6)
    for s in (-1, 1):
        b.ball(s * 0.17, 0.65, 0.62, 0.06, 0.07, 0.045, T_WOOD, 9, 6)
        with b.at(s * 0.42, -0.04, -0.06, rx=0.25):
            b.ball(0, 0, 0, 0.12, 0.2, 0.38, T_GOLD, 10, 8)
    return b.build("duck", 60)


# The party gong for the row of powers.
def party():
    b = B()
    for s in (-1, 1):
        b.tube([(s * 1.15, -1.2, 0), (s * 1.0, 1.25, 0)], [0.1, 0.09], 8, 0)
    b.tube([(-1.25, 1.2, 0), (1.25, 1.2, 0)], [0.11, 0.11], 8, 3)
    with b.at(0, 0.1, 0.05, rx=math.pi / 2):
        b.lathe([(-0.12, 0.84), (0.1, 0.86), (0.1, 0.76), (0.03, 0.7), (0.05, 0.36), (0.12, 0.28), (0.22, 0.2), (0.24, 0.001)], 26, 2, 1)
    for s in (-1, 1):
        b.tube([(s * 0.4, 1.15, 0), (s * 0.4, 0.8, 0.03)], [0.03, 0.03], 5, 2)
    b.gem(0, 0.68, 0.14, 0.12, 0.16, 6, 8, rx=math.pi / 2)
    return b.build("party")
