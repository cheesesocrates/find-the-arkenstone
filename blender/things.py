# Tools in the hand, treasure, the dragon and the other hidden things.
import math
import random
from mathutils import Vector
from kit import B, TAU, GOLD, PLAIN, EYE, GEM, DARK, STONE, smooth, fist, octagon

WOOD = 0
STEEL = 1
TRIM = 2
CLOTH = 3
HOT = 4
LEATHER = 5
JEWEL = 6


def hands(b, a, c, r=0.024):
    for y, s in ((a, 1), (c, -1)):
        with b.at(0, y, 0, ry=math.pi):
            fist(b, r, 0.078, LEATHER, s, 7)
            for k in range(3):
                b.box(s * (r + 0.045), -0.055 + k * 0.034, -0.025, 0.014, 0.026, 0.06, STEEL, 0.005)
        with b.at(s * 0.045, y - 0.012, -0.03, rx=-2.35, ry=s * -0.35):
            b.tube([(0, 0.0, 0), (0, 0.07, 0)], [0.047, 0.052], 9, LEATHER)
            b.tube([(0, 0.06, 0), (0, 0.075, 0), (0, 0.1, 0), (0, 0.115, 0)], [0.056, 0.064, 0.066, 0.06], 10, TRIM)
            b.tube([(0, 0.11, 0), (0, 0.32, 0)], [0.062, 0.078], 10, STEEL)
            for k in range(3):
                b.tube([(0, 0.15 + k * 0.06, 0), (0, 0.17 + k * 0.06, 0)], [0.069 + k * 0.005, 0.072 + k * 0.005], 10, STEEL)
            b.tube([(0, 0.31, 0), (0, 0.335, 0)], [0.084, 0.086], 10, TRIM)
            b.tube([(0, 0.33, 0), (0, 0.75, 0)], [0.082, 0.1], 10, CLOTH)


def haft(b, y0, y1, r, wraps):
    b.tube([(0, y0, 0), (0, (y0 + y1) / 2, 0), (0, y1, 0)], [r, r * 1.06, r], 9, WOOD)
    for y in wraps:
        for k in range(7):
            b.tube([(0, y + k * 0.013, 0), (0, y + 0.01 + k * 0.013, 0)], [r * 1.16, r * 1.16], 9, LEATHER)
    b.lathe([(y0 - 0.05, r * 0.6), (y0 - 0.04, r * 1.4), (y0, r * 1.5), (y0 + 0.02, r * 1.2)], 10, TRIM, bevel=0.003)


def shovel():
    b = B()
    haft(b, -0.55, 0.7, 0.021, [0.2, -0.3])
    b.box(0, -0.62, 0, 0.16, 0.036, 0.034, WOOD, 0.01)
    b.lathe([(0.56, 0.027), (0.72, 0.032), (0.78, 0.028)], 9, STEEL)
    blade(b, 0.76, 0.46, 0.145, STEEL)
    for y in (0.6, 0.67):
        b.ball(0, y, 0.031, 0.008, 0.008, 0.005, TRIM, 7, 4)
    hands(b, 0.12, -0.42)
    return b.build("tool0", 35)


# A dished blade built from curved cross rows.
def blade(b, y0, h, w, mat, edge=None, tip=0.55, thick=0.008, dish=0.05):
    n = 9
    top = []
    for j in range(8):
        t = j / 7
        ww = w * (0.86 + 0.16 * min(1, t * 4)) * (1 - max(0, (t - tip) / (1 - tip)) ** 2.2 * 0.97)
        row = []
        for i in range(n):
            u = i / (n - 1) * 2 - 1
            row.append((u * ww, y0 + h * t, dish * (u * u) * (1 - t * 0.5) + 0.05 * t * t))
        top.append(row)
    lv = []
    for row in top:
        lv.append(row + [(x, y, z - thick) for x, y, z in reversed(row)])
    m = [mat] * 7
    if edge is not None:
        m[5] = edge
        m[6] = edge
    b.rings(lv, m, 3)
    b.box(0, y0 - 0.015, dish * 0.4, w * 1.76, 0.03, 0.03, mat, 0.006)


def mattock():
    b = B()
    haft(b, -0.55, 0.96, 0.024, [0.2, -0.3])
    b.box(0, 0.76, 0, 0.09, 0.17, 0.12, STEEL, 0.014)
    for y in (0.745, 0.93):
        b.box(0, y, 0, 0.1, 0.022, 0.135, TRIM, 0.006)
    b.plate([(-0.05, 0.8), (0.05, 0.8), (0.05, 0.89), (-0.05, 0.89)], -0.07, 0.07, TRIM, bevel=0.006)
    pick = smooth([(0, 0.845, -0.05), (0, 0.86, -0.2), (0, 0.82, -0.36), (0, 0.74, -0.5)], 8)
    b.tube(pick, [0.045, 0.044, 0.04, 0.035, 0.029, 0.022, 0.013, 0.002], 6, STEEL)
    adze = [((0, 0.845, 0.05), 0.045, 0.04), ((0, 0.86, 0.17), 0.055, 0.03), ((0, 0.84, 0.3), 0.085, 0.018), ((0, 0.78, 0.42), 0.12, 0.004)]
    b.rings([[(-w, p[1] + t, p[2]), (w, p[1] + t, p[2]), (w, p[1] - t, p[2]), (-w, p[1] - t, p[2])] for p, w, t in adze], STEEL, bevel=0.004)
    hands(b, 0.12, -0.42)
    return b.build("tool1", 35)


def spade():
    b = B()
    haft(b, -0.55, 0.6, 0.026, [0.2, -0.3])
    b.box(0, -0.63, 0, 0.2, 0.045, 0.04, TRIM, 0.012)
    b.lathe([(0.5, 0.034), (0.54, 0.05), (0.62, 0.05), (0.66, 0.036)], 8, TRIM, bevel=0.004)
    blade(b, 0.68, 0.62, 0.25, STEEL, TRIM, 0.72, 0.01, 0.085)
    for s in (-1, 1):
        b.tube(smooth([(0, 0.6, 0.01), (s * 0.12, 0.62, 0.02), (s * 0.23, 0.7, 0.07)], 6), [0.024, 0.026, 0.026, 0.024, 0.022, 0.016], 6, TRIM)
        b.plate([(s * 0.03, 0.78), (s * 0.12, 0.92), (s * 0.03, 1.06), (s * 0.055, 0.92)], 0.035, 0.05, TRIM, bevel=0.003)
    b.gem(0, 0.6, 0.045, 0.022, 0.03, JEWEL, 7, rx=math.pi / 2)
    hands(b, 0.12, -0.42, 0.028)
    return b.build("tool2", 35)


def breaker():
    b = B()
    haft(b, -0.58, 0.82, 0.029, [0.2, -0.3])
    b.loft([(0.7, 0.07, 0.07, 0.02), (1.0, 0.07, 0.07, 0.02)], TRIM, bevel=0.008)
    for s in (-1, 1):
        b.rings([[(x * w, 0.85 + y * w, s * z) for x, y in [(1, 0.4), (0.4, 1), (-0.4, 1), (-1, 0.4), (-1, -0.4), (-0.4, -1), (0.4, -1), (1, -0.4)]] for z, w in [(0.06, 0.09), (0.14, 0.095), (0.17, 0.13), (0.34, 0.145), (0.4, 0.12)]], [STEEL, TRIM, STEEL, STEEL], bevel=0.008)
        for k in range(4):
            a = k / 4 * TAU
            b.box(math.cos(a) * 0.1, 0.85 + math.sin(a) * 0.1 - 0.012, s * 0.25, 0.09, 0.024, 0.13, TRIM, 0.006)
    b.lathe([(1.0, 0.05), (1.05, 0.055), (1.12, 0.002)], 7, STEEL)
    hands(b, 0.12, -0.42, 0.03)
    return b.build("tool3", 35)


def bolts(b, y, r, n, size=0.012):
    for i in range(n):
        a = i / n * TAU
        b.ball(math.cos(a) * r, y, math.sin(a) * r, size, size, size, TRIM, 6, 4)


# A tapering screw that bites into the gold.
def auger(b, y0, h, r, turns, mat, edge):
    b.lathe([(y0, r * 0.42), (y0 + h * 0.7, r * 0.2), (y0 + h, 0.002)], 9, mat)
    n = turns * 14
    lv = []
    for i in range(n + 1):
        t = i / n
        a = t * turns * TAU
        rr = r * 1.12 * (1 - t * 0.86) ** 0.8
        y = y0 + h * 0.96 * t
        c = math.cos(a)
        s = math.sin(a)
        k = rr * 0.22
        g = h * 0.026
        lv.append([(c * k, y - g, s * k), (c * rr, y - g * 0.2, s * rr), (c * rr, y + g * 0.5, s * rr), (c * k, y + g * 1.4, s * k)])
    b.rings(lv, edge, 3)


def machine(b, r, y0, y1, ribs):
    b.lathe([(y0 - 0.05, r * 0.4), (y0 - 0.02, r * 0.8), (y0, r)], 14, TRIM, 1)
    b.lathe([(y0, r), (y1, r * 1.04)], 14, STEEL, 0)
    for y in ribs:
        b.lathe([(y - 0.018, r * 1.02), (y - 0.012, r * 1.14), (y + 0.012, r * 1.14), (y + 0.018, r * 1.02)], 14, TRIM, 0)
        bolts(b, y, r * 1.15, 7, 0.009)
    for s in (-1, 1):
        b.tube(smooth([(s * r * 0.8, y0 + 0.02, 0.05), (s * r * 1.35, y0 + 0.06, 0.05), (s * r * 1.3, y1 - 0.1, 0.05), (s * r * 0.9, y1, 0.05)], 9), [0.016] * 9, 7, TRIM)


def ram():
    b = B()
    machine(b, 0.12, -0.45, 0.16, [-0.36, 0.1])
    b.lathe([(0.16, 0.16), (0.2, 0.18), (0.3, 0.17), (0.32, 0.12)], 12, TRIM, bevel=0.006)
    b.limb = 1
    auger(b, 0.3, 0.78, 0.155, 4, STEEL, STEEL)
    b.limb = 0
    hands(b, 0.0, -0.38, 0.045)
    return b.build("tool4", 35)


def thunder():
    b = B()
    machine(b, 0.15, -0.48, 0.12, [-0.4, -0.16, 0.06])
    b.lathe([(0.12, 0.2), (0.16, 0.235), (0.26, 0.235), (0.3, 0.19)], 14, TRIM, bevel=0.008)
    bolts(b, 0.21, 0.24, 10, 0.013)
    b.limb = 1
    for i in range(3):
        a = i / 3 * TAU + 0.5
        with b.at(math.cos(a) * 0.105, 0.28, math.sin(a) * 0.105):
            auger(b, 0, 0.58, 0.115, 3, STEEL, TRIM if i == 0 else STEEL)
    b.limb = 0
    hands(b, 0.0, -0.4, 0.05)
    return b.build("tool5", 35)


# Dragon jaws round a white-hot screw.
def dragondrill():
    b = B()
    machine(b, 0.155, -0.5, 0.1, [-0.42, -0.2, 0.04])
    b.lathe([(0.08, 0.2), (0.14, 0.25), (0.24, 0.26), (0.3, 0.2)], 14, STEEL, bevel=0.008)
    b.limb = 1
    auger(b, 0.2, 0.85, 0.16, 5, HOT, STEEL)
    b.limb = 0
    for i in range(4):
        a = i / 4 * TAU + 0.785
        with b.at(math.cos(a) * 0.23, 0.2, math.sin(a) * 0.23, ry=-a):
            b.tube(smooth([(0, 0, 0), (0.1, 0.16, 0), (0.07, 0.36, 0), (-0.06, 0.55, 0)], 9), [0.06, 0.064, 0.06, 0.055, 0.048, 0.04, 0.03, 0.018, 0.002], 8, TRIM)
            for k in range(3):
                b.tube([(0.09 - k * 0.012, 0.12 + k * 0.1, 0), (0.17 - k * 0.012, 0.09 + k * 0.1, 0)], [0.028, 0.002], 5, STEEL)
            b.gem(0.075, 0.05, 0, 0.026, 0.04, JEWEL, 6)
    hands(b, 0.0, -0.42, 0.052)
    return b.build("tool6", 35)


def muzzle(b, y, r, s=1):
    b.lathe([(y, r * 0.62), (y + 0.06 * s, r * 0.95), (y + 0.26 * s, r * 1.15), (y + 0.34 * s, r * 1.22), (y + 0.35 * s, r * 1.05), (y + 0.12 * s, r * 0.55)], 14, [TRIM, STEEL, TRIM, TRIM, HOT], 0, bevel=0.004)
    for i in range(10):
        a = i / 10 * TAU
        with b.at(math.cos(a) * r * 1.13, y + 0.33 * s, math.sin(a) * r * 1.13):
            b.lathe([(0, 0.032 * s), (0.13 * s, 0.001)], 6, STEEL)


def megacook():
    b = B()
    machine(b, 0.2, -0.55, -0.08, [-0.5, -0.12])
    for y in (-0.42, -0.32, -0.22):
        b.lathe([(y, 0.196), (y + 0.012, 0.212), (y + 0.038, 0.212), (y + 0.05, 0.196)], 14, HOT, 0)
    b.lathe([(-0.09, 0.19), (0.0, 0.13), (0.32, 0.125), (0.38, 0.15)], 14, [TRIM, STEEL, TRIM], 0)
    for y in (0.08, 0.2):
        b.lathe([(y - 0.015, 0.13), (y - 0.01, 0.15), (y + 0.01, 0.15), (y + 0.015, 0.13)], 14, TRIM, 0)
    muzzle(b, 0.36, 0.23)
    for s in (-1, 1):
        b.tube(smooth([(s * 0.18, 0.5, -0.1), (s * 0.3, 0.42, -0.15), (s * 0.34, 0.2, -0.19), (s * 0.26, 0.05, -0.18)], 8), [0.05, 0.05, 0.046, 0.04, 0.033, 0.024, 0.014, 0.002], 7, STEEL)
        b.ball(s * 0.17, 0.44, -0.17, 0.035, 0.045, 0.035, HOT, 8, 6)
    hands(b, 0.02, -0.42, 0.06)
    return b.build("tool7", 35)


def gigacook():
    b = B()
    machine(b, 0.23, -0.55, 0.0, [-0.48, -0.04])
    for y in (-0.4, -0.3, -0.2):
        b.lathe([(y, 0.226), (y + 0.012, 0.243), (y + 0.038, 0.243), (y + 0.05, 0.226)], 14, HOT, 0)
    b.lathe([(-0.01, 0.24), (0.05, 0.27), (0.12, 0.27), (0.16, 0.2)], 16, TRIM, bevel=0.008)
    for i in range(3):
        a = i / 3 * TAU + 0.52
        with b.at(math.cos(a) * 0.15, 0, math.sin(a) * 0.15):
            b.lathe([(0.12, 0.08), (0.4, 0.075), (0.44, 0.09)], 11, [STEEL, TRIM], 0)
            muzzle(b, 0.42, 0.125, 0.8)
    b.gem(0, 0.5, 0, 0.07, 0.16, JEWEL, 8)
    for s in (-1, 1):
        b.tube(smooth([(s * 0.24, 0.05, -0.08), (s * 0.4, 0.18, -0.12), (s * 0.42, 0.42, -0.1), (s * 0.33, 0.6, -0.06)], 8), [0.045, 0.05, 0.048, 0.043, 0.035, 0.026, 0.015, 0.002], 7, TRIM)
    hands(b, 0.0, -0.43, 0.065)
    return b.build("tool8", 35)


def keg():
    b = B()
    b.lathe([(-0.34, 0.24), (-0.2, 0.3), (0, 0.325), (0.2, 0.3), (0.34, 0.24)], 14, WOOD)
    for y, r in ((-0.27, 0.283), (-0.11, 0.322), (0.11, 0.322), (0.27, 0.283)):
        b.lathe([(y - 0.026, r - 0.01), (y - 0.022, r + 0.012), (y + 0.022, r + 0.012), (y + 0.026, r - 0.01)], 14, STEEL, 0)
    b.lathe([(0.34, 0.05), (0.39, 0.05), (0.4, 0.03)], 8, TRIM)
    b.tube(smooth([(0, 0.38, 0), (0.03, 0.5, 0.02), (0.1, 0.55, 0.05)], 6), [0.018] * 6, 5, HOT)
    return b.build("keg", 35)


# Treasure: 1 is gold, 2 a jewel, 3 steel, 4 wood, 5 bread or cheese.
def treasure():
    out = []

    def make(name, fn):
        b = B()
        fn(b)
        out.append(b.build(name, 38))

    def goblet(b):
        b.lathe([(-0.5, 0.34), (-0.46, 0.37), (-0.42, 0.34), (-0.36, 0.16), (-0.26, 0.07), (-0.16, 0.12), (-0.08, 0.07), (0.0, 0.1), (0.08, 0.26), (0.26, 0.37), (0.5, 0.39), (0.6, 0.43), (0.62, 0.4), (0.4, 0.34), (0.14, 0.2), (0.12, 0.001)], 18, 1, 1)
        b.torus(0.3, 0.385, 0.022, 1, 18, 5)
        for i in range(6):
            a = i / 6 * TAU
            with b.at(math.cos(a) * 0.37, 0.4, math.sin(a) * 0.37, ry=-a + math.pi / 2):
                b.gem(0, 0, 0, 0.055, 0.07, 2, 6, rx=math.pi / 2)
            with b.at(math.cos(a) * 0.3, 0.17, math.sin(a) * 0.3, ry=-a + math.pi / 2):
                b.plate([(0, -0.1), (0.07, 0), (0, 0.1), (-0.07, 0)], -0.02, 0.05, 1, bevel=0.012)

    def crown(b):
        b.lathe([(-0.2, 0.55), (-0.18, 0.59), (-0.12, 0.6), (-0.1, 0.575), (0.04, 0.58), (0.06, 0.61), (0.11, 0.61), (0.12, 0.58), (0.12, 0.52), (-0.2, 0.5)], 28, 1, 0)
        for i in range(8):
            a = i / 8 * TAU
            h = 0.52 if i % 2 == 0 else 0.34
            with b.at(math.cos(a) * 0.56, 0.1, math.sin(a) * 0.56, ry=-a + math.pi / 2):
                b.plate([(-0.17, 0), (0.17, 0), (0.12, h * 0.4), (0.05, h * 0.55), (0.07, h * 0.75), (0, h), (-0.07, h * 0.75), (-0.05, h * 0.55), (-0.12, h * 0.4)], -0.025, 0.025, 1, bevel=0.01)
                b.gem(0, h + 0.05, 0, 0.055, 0.1, 2, 6)
                b.gem(0, -0.13, 0.03, 0.06 if i % 2 else 0.085, 0.09, 2, 7, rx=math.pi / 2)

    def jewel(b):
        b.lathe([(-0.72, 0.001), (-0.36, 0.42), (0, 0.74), (0.07, 0.75), (0.2, 0.62), (0.34, 0.42)], 9, 2, 3)

    def vase(b):
        b.lathe([(-0.8, 0.28), (-0.76, 0.32), (-0.7, 0.24), (-0.6, 0.3), (-0.3, 0.52), (0.0, 0.58), (0.2, 0.5), (0.4, 0.3), (0.52, 0.21), (0.64, 0.23), (0.74, 0.34), (0.79, 0.36), (0.78, 0.31), (0.6, 0.17), (0.4, 0.001)], 20, 1, 1)
        for y, r in ((-0.32, 0.515), (0.16, 0.53), (0.52, 0.225)):
            b.torus(y, r, 0.026, 1, 20, 5)
        for s in (-1, 1):
            b.tube(smooth([(s * 0.22, 0.62, 0), (s * 0.5, 0.68, 0), (s * 0.68, 0.42, 0), (s * 0.52, 0.12, 0)], 10), [0.04, 0.046, 0.05, 0.05, 0.05, 0.05, 0.046, 0.042, 0.04, 0.04], 7, 1)
        for i in range(10):
            a = i / 10 * TAU
            with b.at(math.cos(a) * 0.565, -0.08, math.sin(a) * 0.565, ry=-a + math.pi / 2):
                b.plate([(0, -0.17), (0.1, 0), (0, 0.17), (-0.1, 0)], -0.03, 0.035, 2 if i % 2 else 1, bevel=0.014)

    def chest(b):
        b.box(0, -0.4, 0, 1.2, 0.5, 0.74, 4, 0.03)
        for x in (-0.54, 0, 0.54):
            b.box(x * 1.03, -0.43, 0, 0.12, 0.56, 0.8, 1, 0.018)
        b.box(0, 0.04, 0, 1.29, 0.09, 0.82, 1, 0.018)
        with b.at(0, 0.14, -0.38, rx=-1.0):
            lv = []
            for i in range(9):
                a = math.pi * i / 8
                lv.append((0.38 + math.cos(a) * -0.38, math.sin(a) * 0.3))
            b.rings([[(x, y, z) for z, y in lv] for x in (-0.6, 0.6)], 4)
            for x in (-0.54, 0, 0.54):
                b.rings([[(x + d, y * 1.08, z * 1.04 - 0.015) for z, y in lv] for d in (-0.055, 0.075 if x > 0 else 0.055)], 1)
        random.seed(4)
        for i in range(34):
            x = random.uniform(-0.5, 0.5)
            z = random.uniform(-0.28, 0.28)
            with b.at(x, 0.12 + 0.14 * (1 - abs(x) * 1.6) + random.uniform(0, 0.05), z, rx=random.uniform(-0.7, 0.7), rz=random.uniform(-0.7, 0.7)):
                b.lathe([(-0.012, 0.085), (0.012, 0.085)], 9, 1)
        b.gem(0.2, 0.3, 0.1, 0.09, 0.12, 2, 7)
        b.plate([(-0.09, -0.12), (0.09, -0.12), (0.09, 0.08), (0, 0.15), (-0.09, 0.08)], 0.38, 0.45, 1, bevel=0.014)

    def sword(b):
        b.rings([[(0.09 * w, y, 0), (0, y, 0.024 * w), (-0.09 * w, y, 0), (0, y, -0.024 * w)] for y, w in [(-0.35, 1), (0.75, 0.82), (0.95, 0.5), (1.08, 0.01)]], 3)
        b.tube(smooth([(-0.3, -0.32, 0), (-0.16, -0.39, 0), (0, -0.37, 0), (0.16, -0.39, 0), (0.3, -0.32, 0)], 11), [0.012, 0.035, 0.04, 0.038, 0.042, 0.05, 0.042, 0.038, 0.04, 0.035, 0.012], 7, 1)
        b.tube([(0, -0.4, 0), (0, -0.55, 0), (0, -0.7, 0)], [0.034, 0.04, 0.034], 8, 4)
        for k in range(5):
            b.torus(-0.44 - k * 0.055, 0.041, 0.009, 1, 9, 4)
        b.ball(0, -0.76, 0, 0.065, 0.06, 0.05, 1, 9, 6)
        b.gem(0, -0.37, 0.05, 0.035, 0.04, 2, 7, rx=math.pi / 2)

    def harp(b):
        frame = smooth([(-0.4, -0.7, 0), (-0.56, -0.1, 0), (-0.42, 0.62, 0), (0.02, 0.62, 0), (0.42, 0.78, 0), (0.6, 0.55, 0)], 18)
        b.tube(frame, [0.07 + 0.015 * math.sin(i) for i in range(18)], 8, 1)
        b.tube(smooth([(-0.42, -0.7, 0), (0.05, -0.2, 0), (0.56, 0.52, 0)], 8), [0.1, 0.11, 0.11, 0.1, 0.1, 0.09, 0.08, 0.07], 8, 1)
        b.box(-0.4, -0.84, 0, 0.34, 0.16, 0.3, 1, 0.03)
        for i in range(9):
            t = (i + 1) / 10
            x = -0.42 + t * 0.95
            b.tube([(x, -0.68 + t * 1.18, 0), (x, 0.6 + 0.08 * math.sin(t * 5), 0)], [0.007, 0.007], 3, 3)
        b.ball(0.6, 0.55, 0, 0.1, 0.1, 0.09, 1, 9, 6)
        b.gem(-0.52, 0.0, 0.08, 0.05, 0.07, 2, 7, rx=math.pi / 2)

    def helm(b):
        b.lathe([(-0.25, 0.44), (-0.05, 0.47), (0.2, 0.42), (0.42, 0.26), (0.52, 0.08), (0.62, 0.05), (0.72, 0.001)], 20, 3, 0)
        b.lathe([(-0.27, 0.42), (-0.27, 0.48), (-0.13, 0.5), (-0.13, 0.46)], 20, 1, 0)
        for i in range(4):
            a = i / 4 * TAU
            b.tube([(math.cos(a) * (r + 0.01), y, math.sin(a) * (r + 0.01)) for y, r in [(-0.15, 0.47), (0.02, 0.47), (0.2, 0.425), (0.42, 0.27), (0.52, 0.09)]], [0.035] * 5, 5, 1)
        b.plate([(-0.05, -0.45), (0.05, -0.45), (0.07, 0.05), (-0.07, 0.05)], 0.46, 0.52, 1, bevel=0.012)
        for s in (-1, 1):
            b.plate([(s * 0.18, -0.24), (s * 0.4, -0.24), (s * 0.34, -0.62), (s * 0.2, -0.56)], 0.24, 0.29, 3, bevel=0.012)
            b.tube(smooth([(s * 0.44, 0.02, 0), (s * 0.68, 0.12, 0), (s * 0.78, 0.4, 0.05), (s * 0.68, 0.64, 0.1)], 9), [0.09, 0.09, 0.085, 0.077, 0.067, 0.055, 0.04, 0.022, 0.002], 8, 1)

    make("loot0", goblet)
    make("loot1", crown)
    make("loot2", jewel)
    make("loot3", vase)
    make("loot4", chest)
    make("loot5", sword)
    make("loot6", harp)
    make("loot7", helm)
    return out


# Greg's lunch: bread, cheese and a mug, on a board.
def lunch():
    b = B()
    b.box(0, 0, 0, 0.9, 0.05, 0.6, 4, 0.015)
    pts = [(math.sin(i / 8 * 5.2) * 0.2, math.cos(i / 8 * 5.2) * 0.2) for i in range(9)] + [(0, 0)]
    with b.at(-0.2, 0.05, 0.02):
        b.rings([[(x, 0, z) for x, z in pts], [(x, 0.17, z) for x, z in pts]], 5, 3, bevel=0.015)
    b.tube(smooth([(0.06, 0.13, 0.16), (0.22, 0.17, 0.05), (0.36, 0.13, -0.12)], 8), [0.02, 0.08, 0.1, 0.105, 0.105, 0.1, 0.08, 0.02], 10, 4, flat=0.8)
    with b.at(0.3, 0.05, 0.18):
        b.lathe([(0, 0.075), (0.2, 0.07), (0.21, 0.06), (0.17, 0.055)], 11, 4)
        b.lathe([(0.17, 0.058), (0.215, 0.05), (0.23, 0.001)], 9, 3)
        b.tube(smooth([(0.07, 0.16, 0), (0.13, 0.13, 0), (0.12, 0.06, 0), (0.07, 0.04, 0)], 6), [0.012] * 6, 5, 4)
    return b.build("lunch", 38)


def arrow():
    b = B()
    b.tube([(0, 0, 0), (0, 0, 2.1)], [0.022, 0.022], 7, 7)
    b.rings([[(0.05 * w, 0, z), (0, 0.02 * w, z), (-0.05 * w, 0, z), (0, -0.02 * w, z)] for z, w in [(-0.05, 1), (-0.3, 0.6), (-0.42, 0.02)]], 7)
    for i in range(3):
        with b.at(0, 0, 1.6, rx=math.pi / 2, ry=0, rz=0):
            with b.at(ry=i / 3 * TAU):
                b.plate([(0.02, 0), (0.13, 0.12), (0.13, 0.4), (0.02, 0.34)], -0.004, 0.004, 7)
    return b.build("arrow", 30)


# The Arkenstone: a tall heart of many flat facets.
def stone():
    import bmesh
    b = B()
    t = bmesh.new()
    for y, r, n, a in [(0.66, 0.4, 8, 0), (0.42, 0.78, 8, 0.39), (0.1, 1.0, 16, 0), (-0.02, 1.0, 16, 0.2), (-0.42, 0.74, 8, 0.39), (-0.82, 0.38, 8, 0), (-1.12, 0.02, 3, 0)]:
        for i in range(n):
            q = i / n * TAU + a
            t.verts.new((math.cos(q) * r, y, math.sin(q) * r * 0.92))
    bmesh.ops.convex_hull(t, input=t.verts[:])
    b.join(t)
    t.free()
    return b.build("stone", 4, weighted=False)
