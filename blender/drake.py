# The dragon, whole: asleep in the hoard, and on the wing.
import math
import random
from mathutils import Vector
from kit import B, TAU, smooth

HIDE = 0
HORN = 1
WEB = 2
EYE = 5


# The head sits at the origin and looks along +z in both poses.
def skull(t):
    t.tube(smooth([(0, 1.35, 5.4), (0, 1.6, 3.6), (0, 2.1, 1.6), (0, 2.2, 0)], 10), [0.6, 0.82, 0.92, 1.0, 1.1, 1.3, 1.5, 1.62, 1.6, 1.4], 16, 0, flat=0.78)
    t.tube(smooth([(0, 0.55, 5.0), (0, 0.55, 3), (0, 0.8, 0.8)], 8), [0.5, 0.72, 0.85, 0.95, 1.05, 1.15, 1.2, 1.1], 14, 0, flat=0.6)
    for s in (-1, 1):
        t.ball(s * 0.42, 1.78, 5.25, 0.3, 0.26, 0.36, 0, 12, 8)
        t.tube(smooth([(s * 0.5, 2.2, 3.4), (s * 1.0, 2.75, 1.9), (s * 1.25, 2.8, 0.6), (s * 1.2, 2.5, -0.6)], 8), [0.2, 0.34, 0.42, 0.44, 0.42, 0.4, 0.36, 0.3], 10, 0)
        t.ball(s * 1.3, 1.45, 0.1, 0.7, 0.85, 1.1, 0, 14, 10)
        t.ball(s * 1.12, 1.4, 1.5, 0.42, 0.4, 0.8, 0, 12, 8)


def face(b):
    rnd = random.Random(8)
    for s in (-1, 1):
        # Great horns, then smaller ones along the jaw.
        horn = smooth([(s * 0.95, 2.95, -0.4), (s * 1.35, 3.6, -1.5), (s * 1.75, 3.95, -3.0), (s * 1.6, 4.5, -4.5)], 16)
        b.tube(horn, [0.42 * (1 - i / 16) ** 0.8 * (1.08 if i % 2 else 0.98) + 0.004 for i in range(16)], 11, HORN)
        for i in range(5):
            z = 1.6 - i * 0.62
            b.tube(smooth([(s * (1.25 + i * 0.09), 0.95 + i * 0.05, z), (s * (1.75 + i * 0.09), 0.85 + i * 0.09, z - 0.5), (s * (2.0 + i * 0.1), 1.0 + i * 0.14, z - 1.1)], 7), [0.17, 0.165, 0.14, 0.11, 0.08, 0.04, 0.003], 7, HORN)
        for i in range(4):
            z = 2.7 - i * 0.6
            b.tube([(s * (0.72 + i * 0.13), 2.4 + i * 0.18, z), (s * (0.85 + i * 0.15), 2.8 + i * 0.2, z - 0.42)], [0.12, 0.004], 6, HORN)
        # Teeth over the lip.
        for i in range(10):
            z = 5.3 - i * 0.37
            x = 0.42 + 0.5 * min(1, i / 6) + 0.03
            h = 0.3 + 0.16 * (i % 3 == 0)
            b.tube([(s * x, 1.12, z), (s * (x + 0.07), 1.12 - h * 0.6, z + 0.02), (s * (x + 0.03), 1.12 - h, z - 0.03)], [0.085, 0.06, 0.003], 6, HORN)
        # Eye with two lids.
        with b.at(s * 1.26, 2.34, 1.76, ry=s * 1.12):
            b.ball(0, 0, 0, 0.36, 0.36, 0.36, EYE, 16, 12)
            for lid, sign in ((1, 1), (2, -1)):
                b.limb = lid
                lv = []
                for j in range(7):
                    a = j / 6 * math.pi * 0.5
                    lv.append([(0.42 * math.cos(a) * math.cos(k / 14 * TAU), sign * 0.42 * math.sin(a), 0.42 * math.cos(a) * math.sin(k / 14 * TAU)) for k in range(14)])
                b.rings(lv, HIDE, 2)
                b.limb = 0
            b.tube(smooth([(-0.5, 0.1, 0.12), (-0.2, 0.44, 0.3), (0.2, 0.44, 0.3), (0.52, 0.06, 0.1)], 8), [0.09, 0.13, 0.15, 0.16, 0.16, 0.15, 0.12, 0.08], 7, HIDE)
            b.tube(smooth([(-0.5, -0.05, 0.12), (-0.2, -0.42, 0.28), (0.2, -0.42, 0.28), (0.52, -0.05, 0.1)], 8), [0.08, 0.1, 0.11, 0.12, 0.12, 0.11, 0.1, 0.07], 7, HIDE)
        # Small scales on the brow and snout.
        for i in range(26):
            z = rnd.uniform(1.0, 4.9)
            x = s * rnd.uniform(0.08, 0.5)
            y = 2.62 + (1.9 - z) * 0.21 - abs(x) * 0.28
            with b.at(x, y, z, rx=0.2, rz=-x * 0.5):
                b.plate([(-0.15, 0), (0.15, 0), (0.12, 0.05), (-0.12, 0.05)], -0.24, 0.16, HIDE, bevel=0.03)


# Width of the body along its spine, from the nape to the tip of the tail.
def girth(t, stops):
    for (a, ra), (c, rc) in zip(stops, stops[1:]):
        if t <= c:
            k = (t - a) / (c - a)
            k = k * k * (3 - 2 * k)
            return ra + (rc - ra) * k
    return stops[-1][1]


# Overlapping plates and a crest of fins down the whole back.
def crest(b, spine, rad, first):
    n = len(spine)
    up = Vector((0, 1, 0))
    for i in range(first, n - 2):
        p = Vector(spine[i])
        d = (Vector(spine[i - 1]) - Vector(spine[i + 1])).normalized() * -1
        r = rad[i]
        side = d.cross(up).normalized()
        top = side.cross(d)
        if r > 0.75:
            wide = 0.34 + r * 0.1
            for k in range(-3, 4):
                a = k * 0.36 + (0.18 if i % 2 else 0)
                v = top * math.cos(a) + side * math.sin(a)
                e = v.cross(d).normalized()
                q = p + v * r * 0.985
                w = wide * (1 - abs(k) * 0.05)
                pts = [q - e * w * 0.7 - d * 0.4, q + e * w * 0.7 - d * 0.4, q + e * w + d * 0.12 + v * 0.1, q + d * 0.68 + v * 0.22, q - e * w + d * 0.12 + v * 0.1]
                low = [u - v * 0.14 for u in pts]
                b.rings([[tuple(u) for u in low], [tuple(u) for u in pts]], HIDE, 3)
        h = min(1.25, 0.32 + r * 0.42) * (0.8 + 0.2 * math.sin(i * 1.7))
        q = p + top * r * 0.97
        w = 0.05 + r * 0.05
        b.rings([
            [tuple(q + side * w - d * 0.45), tuple(q - side * w - d * 0.45), tuple(q - side * w * 0.5 + d * 0.35), tuple(q + side * w * 0.5 + d * 0.35)],
            [tuple(q + top * h + d * 0.68 + side * 0.012), tuple(q + top * h + d * 0.68 - side * 0.012), tuple(q + top * h + d * 0.76 - side * 0.012), tuple(q + top * h + d * 0.76 + side * 0.012)],
        ], HORN)


# A skin stretched between two bones, thin but solid, sagging in between.
def web(b, one, two, sag, rows=7):
    a = [Vector(p) for p in smooth(one, rows)]
    c = [Vector(p) for p in smooth(two, rows)]
    lv = []
    for i in range(rows):
        t = i / (rows - 1)
        s = Vector(sag) * math.sin(t * math.pi * 0.5 + 0.35)
        ahead = a[min(rows - 1, i + 1)] - a[max(0, i - 1)]
        n = (c[i] - a[i]).cross(ahead)
        n = n.normalized() * 0.05 if n.length > 1e-6 else Vector((0, 0.05, 0))
        m1 = a[i].lerp(c[i], 0.33) + s
        m2 = a[i].lerp(c[i], 0.67) + s
        top = [a[i] + n, m1 + n, m2 + n, c[i] + n]
        low = [c[i] - n, m2 - n, m1 - n, a[i] - n]
        lv.append([tuple(p) for p in top + low])
    b.rings(lv, WEB, 3)


def bone(b, pts, r0, r1, sides=8, n=9):
    p = smooth(pts, n)
    b.tube(p, [r0 + (r1 - r0) * i / (n - 1) for i in range(n)], sides, HIDE)


def claws(b, x, y, z, s, size=1.0):
    for k in range(4):
        a = (k - 1.5) * 0.34
        dx = math.sin(a)
        dz = math.cos(a)
        p = [(x + dx * 0.2 * size, y + 0.1, z + dz * 0.2 * size), (x + dx * 0.85 * size, y + 0.3 * size, z + dz * 0.85 * size), (x + dx * 1.35 * size, y + 0.05, z + dz * 1.35 * size)]
        b.tube(smooth(p, 6), [0.3 * size, 0.31 * size, 0.27 * size, 0.25 * size, 0.24 * size, 0.16 * size], 8, HIDE)
        q = [(x + dx * 1.25 * size, y + 0.12, z + dz * 1.25 * size), (x + dx * 1.7 * size, y + 0.14, z + dz * 1.7 * size), (x + dx * 2.05 * size, y - 0.22 * size, z + dz * 2.05 * size)]
        b.tube(smooth(q, 6), [0.19 * size, 0.18 * size, 0.14 * size, 0.1 * size, 0.05 * size, 0.003], 7, HORN)


# The barbed blade at the end of the tail.
def barb(b, spine):
    e = Vector(spine[-1])
    d = (e - Vector(spine[-3])).normalized()
    side = d.cross(Vector((0, 1, 0))).normalized()
    up = side.cross(d)
    pts = [(-0.5, 0.05), (0.1, 0.95), (0.5, 0.6), (2.1, 0.0), (0.5, -0.6), (0.1, -0.95), (-0.5, -0.05)]
    lv = []
    for h, k in ((-0.16, 0.72), (0, 1), (0.16, 0.72)):
        lv.append([tuple(e + d * p * k + side * q * k + up * h) for p, q in pts])
    b.rings(lv, HORN, 3)


SLEEP = [(0, 1.5, 4.6), (0, 2.0, 2.6), (0, 2.35, 0.6), (-0.5, 2.1, -2.4), (-1.0, 1.7, -5.2), (-0.5, 1.6, -8.2), (0.5, 1.55, -11.2), (1.4, 1.5, -14.4), (2.5, 1.2, -17.8), (4.6, 0.8, -20.8), (7.8, 0.4, -22.0), (10.8, 0.2, -20.4), (12.0, 0.1, -16.6), (11.8, 0.0, -12.4), (10.4, 0.0, -8.6), (8.4, 0.05, -5.4), (6.0, 0.2, -3.6)]
SLEEP_R = [(0, 1.1), (0.12, 1.4), (0.25, 1.35), (0.34, 1.75), (0.41, 2.45), (0.48, 2.6), (0.54, 2.25), (0.62, 1.5), (0.78, 0.85), (1, 0.16)]


def dragon():
    b = B()
    n = 66
    spine = smooth(SLEEP, n)
    rad = [girth(i / (n - 1), SLEEP_R) for i in range(n)]

    def body(t):
        skull(t)
        t.tube(spine[10:], rad[10:], 18, 0, flat=0.92)
        for s in (-1, 1):
            # Haunches, shoulders and folded legs.
            t.ball(1.9 + s * 1.9, 1.3, -16.6, 1.35, 1.9, 2.2, 0, 14, 10)
            t.tube(smooth([(1.9 + s * 2.6, 0.9, -15.4), (1.6 + s * 3.4, 0.1, -14.0), (1.5 + s * 3.5, -0.7, -16.2), (1.4 + s * 3.4, -0.9, -13.8)], 9), [1.1, 1.0, 0.8, 0.62, 0.55, 0.52, 0.52, 0.55, 0.5], 12, 0)
            t.ball(0.2 + s * 1.7, 1.4, -10.4, 1.15, 1.5, 1.7, 0, 14, 10)
            t.tube(smooth([(0.2 + s * 2.1, 0.9, -10.4), (0.4 + s * 3.2, 0.2, -11.8), (-0.1 + s * 3.1, -0.5, -9.2), (-0.4 + s * 2.9, -0.9, -7.2)], 9), [0.95, 0.85, 0.75, 0.62, 0.52, 0.48, 0.46, 0.48, 0.45], 12, 0)

    b.sculpt([body], 0.15, HIDE, 4, 15000)
    crest(b, spine, rad, 12)
    face(b)
    barb(b, spine)
    for s in (-1, 1):
        claws(b, -0.4 + s * 2.9, -1.0, -7.4, s, 0.85)
        claws(b, 1.4 + s * 3.4, -1.0, -14.0, s, 0.95)
        # Wing folded along the flank: arm back, hand forward, fingers back.
        root = (0.3 + s * 1.5, 3.1, -10.2)
        elbow = (1.3 + s * 3.0, 4.35, -14.2)
        wrist = (0.2 + s * 3.5, 4.0, -8.6)
        bone(b, [root, (0.9 + s * 2.6, 4.1, -12.4), elbow], 0.52, 0.36)
        bone(b, [elbow, (0.9 + s * 3.6, 4.6, -11.2), wrist], 0.36, 0.26)
        b.tube(smooth([wrist, (0.1 + s * 3.7, 4.5, -8.0), (0.0 + s * 3.7, 4.6, -7.2)], 6), [0.2, 0.2, 0.17, 0.12, 0.07, 0.003], 7, HORN)
        tips = [(2.4 + s * 3.0, 3.0, -20.2), (2.0 + s * 4.0, 1.7, -19.6), (1.7 + s * 4.6, 0.6, -18.2), (1.2 + s * 4.9, -0.2, -16.2)]
        lines = []
        for k, tip in enumerate(tips):
            mid = ((wrist[0] + tip[0]) / 2 + s * (0.5 + k * 0.08), (wrist[1] + tip[1]) / 2 + 0.75 - k * 0.12, (wrist[2] + tip[2]) / 2)
            lines.append([wrist, mid, tip])
            bone(b, lines[-1], 0.2, 0.05, 7, 11)
        web(b, [root, elbow, (2.2 + s * 2.3, 3.2, -19.4)], [wrist, lines[0][1], tips[0]], (s * 0.1, -0.12, 0))
        for one, two in zip(lines, lines[1:]):
            web(b, one, two, (-s * 0.28, -0.1, 0))
    return b.build("dragon", 40)


FLY = [(0, 1.5, 4.6), (0, 2.0, 2.6), (0, 2.35, 0.6), (0, 2.5, -2.2), (0, 2.2, -5.0), (0, 1.7, -8.0), (0, 1.4, -11.4), (0, 1.3, -14.8), (0, 1.5, -18.4), (0, 1.9, -22.0), (0, 2.1, -25.6), (0, 1.8, -29.0)]
FLY_R = [(0, 1.1), (0.16, 1.4), (0.3, 1.2), (0.4, 1.7), (0.5, 2.3), (0.58, 2.1), (0.7, 1.3), (0.85, 0.7), (1, 0.14)]


# Wings spread; the shader bends every corner on limb 3 to make them beat.
def drake():
    b = B()
    n = 60
    spine = smooth(FLY, n)
    rad = [girth(i / (n - 1), FLY_R) for i in range(n)]

    def body(t):
        skull(t)
        t.tube(spine[10:], rad[10:], 18, 0, flat=0.95)
        for s in (-1, 1):
            t.ball(s * 1.6, 1.0, -14.6, 1.05, 1.4, 1.9, 0, 12, 9)
            t.tube(smooth([(s * 1.9, 0.6, -14.6), (s * 2.3, -0.6, -15.6), (s * 1.9, -0.7, -17.8), (s * 1.8, -0.9, -19.2)], 8), [0.95, 0.85, 0.7, 0.55, 0.46, 0.42, 0.42, 0.4], 12, 0)
            t.ball(s * 1.6, 1.7, -8.8, 1.1, 1.3, 1.6, 0, 12, 9)
            t.tube(smooth([(s * 1.8, 0.9, -9.0), (s * 2.3, -0.4, -10.2), (s * 1.8, -0.7, -8.6), (s * 1.5, -1.0, -7.6)], 8), [0.8, 0.72, 0.6, 0.5, 0.42, 0.4, 0.4, 0.38], 12, 0)

    b.sculpt([body], 0.16, HIDE, 4, 10000)
    crest(b, spine, rad, 12)
    face(b)
    barb(b, spine)
    for s in (-1, 1):
        claws(b, s * 1.5, -1.2, -7.7, s, 0.7)
        with b.at(s * 1.8, -1.0, -19.2, ry=math.pi):
            claws(b, 0, 0, 0, s, 0.7)
        b.limb = 3
        root = (s * 1.4, 2.7, -9.0)
        elbow = (s * 4.4, 3.6, -10.4)
        wrist = (s * 7.4, 3.9, -8.0)
        bone(b, [root, (s * 2.9, 3.5, -9.9), elbow], 0.6, 0.4)
        bone(b, [elbow, (s * 6.0, 4.0, -9.4), wrist], 0.4, 0.3)
        b.tube(smooth([wrist, (s * 7.7, 4.3, -7.2), (s * 7.6, 4.4, -6.3)], 6), [0.24, 0.24, 0.2, 0.14, 0.08, 0.003], 7, HORN)
        tips = [(s * 12.4, 3.4, -10.6), (s * 11.4, 2.9, -14.2), (s * 9.2, 2.6, -16.6), (s * 6.2, 2.4, -17.6)]
        lines = []
        for tip in tips:
            mid = ((wrist[0] + tip[0]) / 2, (wrist[1] + tip[1]) / 2 + 0.55, (wrist[2] + tip[2]) / 2 + 0.5)
            lines.append([wrist, mid, tip])
            bone(b, lines[-1], 0.24, 0.05, 7, 11)
        for one, two in zip(lines, lines[1:]):
            web(b, one, two, (0, -0.35, 0))
        web(b, lines[3], [elbow, (s * 3.4, 2.9, -13.0), (s * 1.9, 2.0, -16.4)], (0, -0.3, 0))
        web(b, [elbow, (s * 3.4, 2.9, -13.0), (s * 1.9, 2.0, -16.4)], [root, (s * 1.7, 2.3, -12.0), (s * 1.3, 1.7, -15.6)], (0, -0.1, 0))
        b.limb = 0
    return b.build("drake", 40)
