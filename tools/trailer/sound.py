# Makes the trailer's music and mixes it with the game's own sounds.
import json
import os
import sys
import numpy as np
from scipy.ndimage import minimum_filter1d
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt
from scipy.io import wavfile

WORK = os.environ['FILM_WORK']
HERE = os.path.dirname(os.path.abspath(__file__))
SR = 44100
BEAT = 0.4
edl = json.load(open(f'{HERE}/edl.json'))
END = sum(n for _, n in edl['shots'])
N = int((END + 0.3) * SR)
rng = np.random.default_rng(5)
START = {}
t0 = 0
for name, n in edl['shots']:
    START[name] = t0
    t0 += n


def bus():
    return np.zeros((N, 2))


def t_of(sec):
    return np.arange(int(sec * SR)) / SR


def band(x, lo=None, hi=None, order=2):
    if lo and hi:
        sos = butter(order, [lo, hi], 'band', fs=SR, output='sos')
    elif lo:
        sos = butter(order, lo, 'high', fs=SR, output='sos')
    else:
        sos = butter(order, hi, 'low', fs=SR, output='sos')
    return sosfilt(sos, x, axis=0)


def put(b, x, at, gain=1.0, pan=0.0):
    i = int(round(at * SR))
    if i < 0:
        x = x[-i:]
        i = 0
    n = min(len(x), N - i)
    if n <= 0:
        return
    if x.ndim == 1:
        a = (pan + 1) * np.pi / 4
        x = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
    b[i:i + n] += x[:n] * gain


def hz(n):
    return 440 * 2 ** ((n - 69) / 12)


def adsr(n, a, r, sus=1.0, d=0.1):
    t = np.arange(n) / SR
    end = n / SR
    e = np.minimum(1, t / a) * (sus + (1 - sus) * np.exp(-t / d))
    return e * np.clip((end - t) / r, 0, 1)


def saw(f, t, ph=0.0):
    # Rounded saw: harmonics stop before they fold back.
    x = np.zeros_like(t)
    k = 1
    while k * f < 9000 and k < 40:
        x += np.sin(2 * np.pi * k * (f * t + ph)) / k
        k += 1
    return x * 0.6


def noise(sec):
    return rng.uniform(-1, 1, int(sec * SR))


# Instruments -------------------------------------------------------------
def taiko(f=52, sec=0.9, hard=1.0):
    t = t_of(sec)
    ph = 2 * np.pi * np.cumsum(f * (1 + 2.6 * np.exp(-t * 38))) / SR
    x = np.sin(ph) * np.exp(-t * 6.5)
    x += band(noise(sec), 200, 2400) * np.exp(-t * 45) * 0.8 * hard
    return np.tanh(x * 2.0) * 0.8


def snare(sec=0.35):
    t = t_of(sec)
    x = band(noise(sec), 900, 8000) * np.exp(-t * 17) * 1.2
    x += np.sin(2 * np.pi * 190 * t) * np.exp(-t * 24) * 0.7
    return np.tanh(x * 1.6) * 0.6


def stomp():
    t = t_of(0.3)
    x = sum(band(np.roll(noise(0.3), int(d * SR)), 500, 3800) * np.exp(-np.maximum(0, t - d) * 60) * (t >= d) for d in (0, 0.011, 0.023))
    return np.tanh(x) * 0.55


def hat(sec=0.07):
    t = t_of(sec)
    return band(noise(sec), 7000) * np.exp(-t * 60) * 0.5


def hammer(f=930, sec=0.8):
    t = t_of(sec)
    x = sum(np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) * a for r, d, a in ((1, 7, 1), (2.76, 12, 0.6), (5.4, 22, 0.35), (1.51, 9, 0.3)))
    return x * 0.3 + band(noise(sec), 3000) * np.exp(-t * 90) * 0.4


def bass(n, sec):
    t = t_of(sec)
    f = hz(n)
    x = saw(f, t) + saw(f * 1.006, t, 0.3) + np.sin(2 * np.pi * f * t) * 1.2
    x = np.tanh(band(x, hi=950) * 1.5)
    return x * adsr(len(t), 0.004, 0.03, 0.6, 0.12) * 0.5


def brass(notes, sec, bright=2600, a=0.012):
    t = t_of(sec)
    out = np.zeros((len(t), 2))
    for n in notes:
        for c, (cents, pan) in enumerate(((-9, -0.8), (-4, 0.5), (0, 0), (5, -0.5), (10, 0.8))):
            f = hz(n) * 2 ** (cents / 1200)
            v = saw(f, t, rng.random())
            out[:, 0] += v * (1 - pan) * 0.5
            out[:, 1] += v * (1 + pan) * 0.5
    soft = band(out, hi=700)
    hot = band(out, hi=bright)
    k = np.exp(-t / 0.16)[:, None]
    out = soft * (1 - k) + hot * k + hot * 0.35
    return np.tanh(out * 0.42) * adsr(len(t), a, 0.05, 0.75, 0.2)[:, None] * 0.55


def fiddle(n, sec, slide=0.0):
    t = t_of(sec)
    vib = 1 + 0.006 * np.sin(2 * np.pi * 6.1 * t) * np.clip(t * 5 - 0.5, 0, 1)
    bend = 2 ** (slide * np.exp(-t * 26) / 12)
    ph = np.cumsum(hz(n) * vib * bend) / SR
    x = np.zeros_like(t)
    for k in range(1, 18):
        f = hz(n) * k
        if f > 9500:
            break
        body = 1 + 1.4 * np.exp(-((f - 1150) / 420) ** 2) + 1.1 * np.exp(-((f - 2700) / 800) ** 2)
        x += np.sin(2 * np.pi * k * ph) / k ** 1.1 * body
    x += band(noise(sec), 2500, 7000) * 0.05
    return np.tanh(x * 0.5) * adsr(len(t), 0.018, 0.035, 0.8, 0.15) * 0.42


def pluck(n, sec=1.4, soft=0.5):
    f = hz(n)
    t = t_of(sec)
    x = sum(np.sin(2 * np.pi * f * k * (1 + 0.0004 * k * k) * t) * np.exp(-t * (2.2 + k * 1.5)) / k ** (1 + soft) for k in range(1, 12) if f * k < 12000)
    return x * np.minimum(1, t * 500) * 0.4


def choir(notes, sec, a=0.4, r=0.6, vowel='a'):
    t = t_of(sec)
    forms = {'a': ((650, 120, 1), (1080, 160, 0.6), (2650, 300, 0.25)), 'o': ((430, 90, 1), (820, 120, 0.5), (2500, 300, 0.12))}[vowel]
    out = np.zeros((len(t), 2))
    for n in notes:
        for v in range(4):
            f = hz(n) * 2 ** (rng.uniform(-11, 11) / 1200)
            vib = 1 + 0.005 * np.sin(2 * np.pi * rng.uniform(4.6, 5.8) * t + rng.uniform(0, 6))
            ph = np.cumsum(f * vib) / SR + rng.random()
            x = np.zeros_like(t)
            for k in range(1, 26):
                q = f * k
                if q > 5000:
                    break
                g = sum(w * np.exp(-((q - c) / b) ** 2) for c, b, w in forms) + 0.05
                x += np.sin(2 * np.pi * k * ph) * g / k ** 0.35
            pan = rng.uniform(-0.8, 0.8)
            out[:, 0] += x * (1 - pan) * 0.5
            out[:, 1] += x * (1 + pan) * 0.5
    return out * adsr(len(t), a, r)[:, None] * 0.11


def hoh(n=45):
    t = t_of(0.34)
    x = choir([n, n + 7, n + 12], 0.34, 0.02, 0.2, 'o')
    return x * 2.2 + (band(noise(0.34), 500, 2600) * np.exp(-t * 16) * 0.22)[:, None]


def riser(sec, lo=300, hi=7000):
    t = t_of(sec)
    x = noise(sec)
    out = np.zeros_like(x)
    steps = 14
    for i in range(steps):
        c = lo * (hi / lo) ** (i / (steps - 1))
        w = np.exp(-((t / sec * (steps - 1) - i) / 0.9) ** 2)
        out += band(x, c * 0.7, min(c * 1.5, 18000)) * w
    return out * (t / sec) ** 2 * 0.9


def whoosh(sec=0.4):
    t = t_of(sec)
    return band(noise(sec), 350, 3500) * np.sin(np.pi * np.clip(t / sec, 0, 1)) ** 3 * 0.7


def sub(sec=2.6, f0=95, f1=27):
    t = t_of(sec)
    f = f1 + (f0 - f1) * np.exp(-t * 5)
    return np.tanh(np.sin(2 * np.pi * np.cumsum(f) / SR) * 1.8) * np.exp(-t * 1.25) * np.clip((sec - t) * 3, 0, 1)


def blast(sec=3.4, dark=1.0):
    t = t_of(sec)
    lo = band(noise(sec), hi=240 * dark) * 4.2 * np.exp(-t * 1.6)
    mid = band(noise(sec), 200, 1800) * 1.1 * np.exp(-t * 3.4)
    top = band(noise(sec), 2500) * 0.9 * np.exp(-t * 13)
    rumble = 1 + 0.5 * band(noise(sec), hi=22) * 8
    x = np.tanh((lo * rumble + mid + top) * 1.7)
    y = np.tanh((np.roll(lo, 900) * rumble + band(noise(sec), 200, 1800) * np.exp(-t * 3.4) * 1.1 + top) * 1.7)
    return np.stack([x, y], 1) * np.clip((sec - t) * 2, 0, 1)[:, None]


def hall(x, sec=2.6, bright=5200, gap=0.018):
    t = t_of(sec)
    ir = np.stack([noise(sec), noise(sec)], 1) * (np.exp(-t * 6.9 / sec) * np.clip((t - gap) * 200, 0, 1))[:, None]
    ir = band(band(ir, hi=bright), 160)
    ir /= np.sqrt((ir ** 2).sum(0))
    return np.stack([fftconvolve(x[:, c], ir[:, c])[:N] for c in (0, 1)], 1)


# The score ---------------------------------------------------------------
drums, low, tune, air, room, fx = bus(), bus(), bus(), bus(), bus(), bus()
hits = []


def thump(at, gain=1.0, f=52):
    put(drums, taiko(f), at, gain)
    hits.append((at, gain))


B = START['open'] + 2.4
DRILL = START['drill']
LAND = START['throw'] + 1.55
marks = {}
for name, _ in edl['shots']:
    p = f'{WORK}/raw/{name}/marks.json'
    marks[name] = json.load(open(p)) if os.path.exists(p) else []
first = [m[0] for m in marks['throw'] if m[1] == 'boom']
if first:
    LAND = START['throw'] + first[0]

# Calm: a drone, five plucked notes, and a gap to breathe in.
calm = choir([45, 52, 57], 2.3, 0.7, 0.5, 'o') * 0.8
put(air, calm, 0, 0.4)
for i, (n, at) in enumerate(((69, 0.1), (76, 0.5), (72, 0.9), (81, 1.3))):
    put(tune, pluck(n, 1.8), at, 0.55, [-0.4, 0.3, -0.1, 0.4][i])
    put(room, pluck(n, 1.8), at, 0.3)

# The blast, slow time, and Greg.
put(fx, blast(4.2), B, 1.25)
put(fx, sub(3.4), B, 1.15)
for k in range(9):
    put(fx, blast(1.6, 1.4), B + 0.05 + k * 0.075, 0.42 - k * 0.02)
hits.append((B, 2.4))
slow = START['pick']
put(air, choir([45, 52, 57, 60, 64], 2.6, 1.0, 0.6), B + 0.8, 1.5)
put(room, choir([57, 64, 69, 72], 2.6, 1.1, 0.5), B + 1.0, 1.2)
for k, at in enumerate((1.0, 1.35, 1.9, 2.25, 2.8, 3.1)):
    put(low, sub(0.7, 62, 36), B + at, 0.55 + 0.05 * k)
put(fx, riser(1.6, 200, 6000), slow - 1.6, 1.0)

# Chords: two beats of eight each from the drill on; bar = 1.6 s.
A = 45
CH = {'Am': [57, 60, 64], 'F': [53, 57, 60], 'G': [55, 59, 62], 'C': [55, 60, 64], 'Dm': [53, 57, 62], 'E': [52, 56, 59]}
ROOT = {'Am': 33, 'F': 29, 'G': 31, 'C': 36, 'Dm': 38, 'E': 28}
BAR = {}
seq = ['Am', 'F', 'G', 'Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'E']
FULL0 = START['salvo']
FULL1 = START['party']


def groove(at, beats, chord, heavy=1.0, busy=True):
    r = ROOT[chord]
    for b in range(beats):
        x = at + b * BEAT
        if b % 4 in (0, 2):
            thump(x, 0.95 * heavy)
        if b % 4 == 3:
            thump(x + BEAT / 2, 0.6 * heavy, 60)
        if b % 2 == 1:
            put(drums, snare(), x, 0.9 * heavy)
            put(room, snare(), x, 0.35 * heavy)
            put(drums, hammer(880 if b % 4 == 1 else 990), x, 0.42 * heavy, 0.25)
        for h in range(4):
            put(drums, hat(), x + h * BEAT / 4, 0.24 + 0.14 * (h == 2), 0.35 if h % 2 else -0.35)
        for h in range(4):
            n = r + (12 if h in (1, 3) and busy else 0)
            put(low, bass(n, BEAT / 4 * 0.92), x + h * BEAT / 4, 0.8 * heavy)
        if b % 2 == 0:
            s = brass([n for n in CH[chord]] + [r + 12], BEAT * (0.9 if b % 4 else 1.3))
            put(tune, s, x, 0.62 * heavy)
            put(room, s, x, 0.25 * heavy)
    put(air, choir([n + 12 for n in CH[chord]], beats * BEAT + 0.2, 0.08, 0.2), at, 0.75 * heavy)


# The tune, in sixteenths of a bar: step, note, length.
RIFF_A = [(0, 81, 2), (2, 81, 1), (3, 79, 1), (4, 76, 2), (6, 79, 2), (8, 81, 2), (10, 84, 2), (12, 83, 1), (13, 81, 1), (14, 79, 2)]
RIFF_B = [(0, 77, 2), (2, 77, 1), (3, 76, 1), (4, 72, 2), (6, 76, 2), (8, 77, 2), (10, 81, 2), (12, 79, 1), (13, 77, 1), (14, 76, 2)]
RIFF_C = [(0, 79, 2), (2, 79, 1), (3, 81, 1), (4, 83, 2), (6, 79, 2), (8, 86, 3), (11, 84, 1), (12, 83, 2), (14, 79, 2)]
RIFF_D = [(0, 88, 3), (3, 86, 1), (4, 84, 2), (6, 81, 2), (8, 84, 2), (10, 83, 2), (12, 81, 4)]
RIFF_E = [(0, 80, 2), (2, 83, 2), (4, 88, 3), (7, 86, 1), (8, 83, 2), (10, 80, 2), (12, 83, 2), (14, 88, 2)]
LINE = {'Am': RIFF_A, 'F': RIFF_B, 'G': RIFF_C, 'C': RIFF_C, 'Dm': RIFF_D, 'E': RIFF_E}


def sing(at, line, gain=1.0, low_too=True, stop=16):
    for step, n, long in line:
        if step >= stop:
            break
        x = at + step * BEAT / 4
        d = long * BEAT / 4 * 0.94
        put(tune, fiddle(n, d, -1 if long > 1 else 0), x, 0.8 * gain, 0.12)
        put(room, fiddle(n, d), x, 0.3 * gain)
        put(tune, pluck(n, 0.7, 0.2), x, 0.4 * gain, -0.3)
        if low_too:
            put(tune, brass([n - 12], d, 3000), x, 0.3 * gain)


# Two beats of the drill: everything lands at once.
groove(DRILL, 2, 'Am', 1.1)
put(tune, hoh(), DRILL, 1.0)
put(fx, sub(1.0), DRILL, 0.7)
thump(DRILL, 1.2)

# Greg gets a small tune of his own on strings and stamps.
g0 = START['greg']
for b in range(4):
    put(drums, stomp(), g0 + b * BEAT + BEAT / 2, 0.7, -0.2)
    put(low, pluck(33 + (0, 7, 3, 7)[b], 0.6, 0.9), g0 + b * BEAT, 1.5)
for step, n in enumerate((57, None, 60, 64, 62, None, 60, 59, 57, None, 64, None, 57, None, None, None)):
    if n:
        put(tune, pluck(n + 12, 0.6), g0 + step * BEAT / 4, 0.8, 0.1)
        put(room, pluck(n + 12, 0.6), g0 + step * BEAT / 4, 0.3)

# He flies: a held breath, then the ground.
th = START['throw']
thump(th, 1.1)
put(tune, hoh(), th, 1.1)
put(tune, brass([57, 60, 64, 45], 0.7), th, 0.8)
for k in range(int((LAND - th) / (BEAT / 2))):
    put(drums, taiko(70 + k * 3, 0.3), th + BEAT + k * BEAT / 2, 0.22 + k * 0.05)
put(fx, riser(LAND - th - 0.05, 250, 8000), th, 0.8)
put(fx, blast(2.4), LAND, 0.85)
put(fx, sub(1.6), LAND, 0.9)
put(tune, brass([41, 53, 57, 60, 65], 1.0), LAND, 0.9)
hits.append((LAND, 1.8))
put(fx, riser(0.5, 400, 8000), FULL0 - 0.5, 0.7)

# Full power until the dance.
at = FULL0
k = 0
plan = ['Am', 'F', 'C', 'G', 'Am', 'Dm', 'E']
while at < FULL1 - 0.01:
    beats = min(4, round((FULL1 - at) / BEAT))
    c = plan[k % len(plan)]
    groove(at, beats, c, 1.0)
    sing(at, LINE[c], 1.0, True, beats * 4)
    put(tune, hoh(ROOT[c] + 12), at, 0.8)
    at += beats * BEAT
    k += 1

# The dance: stamps, claps, fiddle and lute.
p0 = START['party']
put(fx, sub(0.8, 80, 40), p0, 0.5)
JIG = [69, 72, 76, 81, 76, 72, 74, 77, 81, 79, 76, 74, 72, 76, 79, 84, 79, 76, 77, 76, 74, 76, 76, 81]
for i, n in enumerate(JIG):
    x = p0 + i * BEAT / 4
    put(tune, fiddle(n, BEAT / 4 * 0.9), x, 0.85, 0.1)
    put(tune, pluck(n, 0.5, 0.2), x, 0.75, -0.2)
    put(room, pluck(n, 0.5), x, 0.25)
for b in range(6):
    x = p0 + b * BEAT
    thump(x, 0.8, 58)
    put(low, pluck([33, 33, 29, 29, 31, 28][b], 0.5, 0.8), x, 1.6)
    put(drums, stomp(), x + BEAT / 2, 1.0, 0.2)
    put(tune, brass([n for n in CH[['Am', 'Am', 'F', 'F', 'G', 'E'][b]]], 0.12, 1800), x + BEAT / 2, 0.45)
    if b % 2 == 1:
        put(tune, hoh(45), x + BEAT / 2, 0.55)

# Nibbles: two bites.
n0 = START['bite']
for b in range(2):
    thump(n0 + b * BEAT, 0.8, 70)
    put(low, bass(33 - b * 4, 0.2), n0 + b * BEAT, 1.1)

# The quick cuts climb, one half step at a time.
m0 = START['forge']
m1 = START['gem']
cuts = [START[n] for n in ('forge', 'bell', 'gong', 'rain', 'fountain', 'burst', 'last')]
beats = round((m1 - m0) / BEAT)
for b in range(beats):
    x = m0 + b * BEAT
    up = b // 2
    r = 33 + up
    div = 4 if b < 6 else 8
    thump(x, 1.0)
    for h in range(div):
        put(drums, snare(0.2), x + h * BEAT / div, 0.22 + 0.5 * b / beats)
        put(low, bass(r + (12 if h % 2 else 0), BEAT / div * 0.9), x + h * BEAT / div, 0.8)
    for h in range(4):
        n = [81, 84, 88, 84][h] + up
        put(tune, fiddle(n, BEAT / 4 * 0.9), x + h * BEAT / 4, 0.8, 0.1)
        put(tune, brass([n - 12], BEAT / 4 * 0.9), x + h * BEAT / 4, 0.4)
for i, x in enumerate(cuts):
    s = brass([45 + i, 57 + i, 60 + i, 64 + i], 0.5)
    put(tune, s, x, 0.9)
    put(tune, hoh(45 + i), x, 0.8)
    put(fx, whoosh(0.3), x - 0.2, 0.7)
put(fx, riser(m1 - m0, 200, 9000), m0, 0.9)
put(fx, blast(1.4), START['last'], 1.0)
put(fx, sub(1.0), START['last'], 1.0)
hits.append((START['last'], 1.8))

# Silence. Then the stone.
STOP = m1
wave = m1 + 3.2
name = m1 + 4.8
air2, tune2, low2, room2, fx2 = bus(), bus(), bus(), bus(), bus()
for i, (n, d) in enumerate(((69, 0.7), (76, 1.1), (81, 1.5), (85, 1.9), (88, 2.3), (93, 2.6))):
    put(tune2, pluck(n, 2.8, 0.7), m1 + d, 0.6, [-0.5, 0.4, -0.2, 0.5, -0.4, 0.1][i])
    put(room2, pluck(n, 2.8, 0.7), m1 + d, 1.1)
put(air2, choir([57, 64, 69, 73], 2.9, 2.3, 0.2), m1 + 0.4, 1.2)
put(fx2, riser(1.6, 500, 9000), wave - 1.6, 0.35)
put(fx2, blast(3.6), wave, 0.55)
put(fx2, sub(3.0), wave, 0.9)
put(air2, choir([53, 57, 60, 65, 69, 72], 1.7, 0.03, 0.15), wave, 1.7)
put(tune2, brass([29, 41, 53, 57, 60, 65], 1.65, 2200, 0.02), wave, 0.8)
put(fx2, riser(0.8, 400, 9000), name - 0.8, 0.45)
# The title: letters hammered in, then the great chord.
for i in range(10):
    put(tune2, hammer(700 + i * 35, 0.7), name + i * 0.035, 0.42, -0.6 + i * 0.13)
put(fx2, blast(2.2), name + 0.1, 0.6)
put(fx2, sub(2.6), name + 0.1, 1.0)
put(low2, taiko(46, 1.4), name + 0.1, 1.2)
put(tune2, brass([33, 45, 57, 61, 64, 69], 2.5, 2600, 0.02), name + 0.1, 0.85)
put(air2, choir([57, 61, 64, 69, 73, 76], 2.9, 0.04, 1.6), name + 0.1, 1.8)
for i, (st, n) in enumerate(((0, 81), (1, 85), (2, 88), (3, 93))):
    put(tune2, pluck(n, 1.8), name + 0.9 + st * BEAT / 2, 0.45, 0.2 - 0.15 * i)
    put(room2, pluck(n, 1.8), name + 0.9 + st * BEAT / 2, 0.7)

# The game's own sounds -----------------------------------------------------
sfx = {n[:-4]: np.fromfile(f'{WORK}/sfx/{n}', dtype=np.float32).astype(float) for n in os.listdir(f'{WORK}/sfx')}
own = bus()
tink = bus()


def play(buf, at, gain, rate=1.0, pan=0.0, to=None):
    x = sfx[buf]
    if abs(rate - 1) > 0.01:
        i = np.arange(0, len(x) - 1, rate)
        x = np.interp(i, np.arange(len(x)), x)
    put(own if to is None else to, x, at, gain, pan)


LOUD = {'open': 0.32, 'pick': 1.6, 'drill': 0.7, 'greg': 0.9, 'throw': 0.8, 'party': 0.0, 'bite': 1.2, 'gem': 0.5}
SKIP = {('open', 'crunch'), ('greg', 'crunch')}
used = 0
for shot, long in edl['shots']:
    last = {}
    for m in sorted(marks[shot]):
        at, buf, gain, rate = m
        if at < 0 or at > long or buf not in sfx or (shot, buf) in SKIP:
            continue
        if at - last.get(buf, -9) < (0.05 if buf in ('boom', 'shatter') else 0.03):
            continue
        last[buf] = at
        to = tink if shot == 'pick' else None
        play(buf, START[shot] + at, gain * LOUD.get(shot, 0.6), rate, rng.uniform(-0.4, 0.4), to)
        used += 1

# Placed by hand: the duck, Greg, the dragon, the horn, the bell.
for i in range(7):
    play(f'clink{i % 8}', 1.5 + i * 0.035, 0.3 - i * 0.035, 0.9 + 0.05 * i)
play('quack', 1.78, 1.5, 0.95)
play('quack', 1.78, 0.5, 0.95, 0, room)
play('voice1', START['pick'] - 1.15, 1.5, 0.8)
play('voice1', START['pick'] - 1.15, 0.7, 0.8, 0, room)
play('fall', START['pick'] - 1.0, 0.9, 1.1)
play('warHorn', START['army'] - 0.05, 0.8, 1.3)
for q in range(5):
    play('quack', START['ducks'] + 0.12 + q * 0.17, 0.75, 0.8 + 0.13 * q, -0.6 + q * 0.3)
play('roar', START['dragon'] - 0.05, 1.3, 1.15)
play('roar', START['ride'] + 0.1, 1.0, 1.35)
play('noon', START['party'] - 0.02, 0.8, 1.7)
for b in range(2):
    play('snap', START['bite'] + 0.3 + b * 0.3, 1.2, 0.7)
play('noon', START['bell'], 1.0, 2.0)
play('noon', START['gong'], 1.0, 1.25)
last_duck = m1 + 7.6 + 0.42
tail = bus()
for i in range(5):
    play(f'clink{i + 2}', last_duck + i * 0.03, 0.22, 0.6, 0, tail)
play('anvil', last_duck, 0.25, 1.6, 0, tail)
play('quack', last_duck + 0.42, 1.5, 0.95, 0, tail)
boom2 = m1 + 7.6 + 1.45
put(tail, blast(1.6), boom2, 1.0)
put(tail, sub(1.4), boom2, 1.0)

# The mix -------------------------------------------------------------------
duck_env = np.ones(N)
for at, g in hits:
    i = int(at * SR)
    n = int(min(0.5, 0.16 + 0.16 * g) * SR)
    e = 1 - min(0.8, 0.42 * g) * np.exp(-np.linspace(0, 5, n))
    n = min(n, N - i)
    duck_env[i:i + n] = np.minimum(duck_env[i:i + n], e[:n])
duck_env = duck_env[:, None]
music = low * 0.55 * duck_env + tune * 0.95 * duck_env + air * 1.0 * duck_env + hall(room, 2.4) * 0.9
# The rusty pick gets a silence of its own, or the joke is lost.
hush = np.ones(N)
a, b = int(START['pick'] * SR), int(START['drill'] * SR)
hush[a:b] = 0.03 + 0.97 * np.exp(-np.arange(b - a) / (0.03 * SR))
music = (music + drums * 0.75 + fx * 0.8) * hush[:, None]
one = music + own * 0.75 * hush[:, None] + tink * 0.6 + hall(drums * 0.22 + own * 0.25 + tune * 0.18, 1.5, 4200) * 0.8 * hush[:, None]
# Everything stops dead just before the stone.
gate = np.ones(N)
i = int(STOP * SR)
gate[i:] = np.exp(-np.arange(N - i) / (0.05 * SR))
j = int((B - 0.3) * SR)
k = int(B * SR)
gate[j:k] = np.linspace(1, 0.02, k - j) ** 2
one *= gate[:, None]
two = low2 * 0.9 + tune2 * 0.6 + air2 * 0.85 + fx2 * 0.8 + hall(room2 + tune2 * 0.4 + air2 * 0.3, 3.4) * 0.9
quiet = np.ones(N)
i = int((last_duck - 0.4) * SR)
quiet[i:] = np.maximum(0, 1 - np.arange(N - i) / (0.5 * SR))
mix = one + two * quiet[:, None] + tail
mix = band(mix, 26)
# A gentle press, then a fast ceiling.
level = np.sqrt(band((mix ** 2).mean(1), hi=9, order=1).clip(1e-9))
mix *= (1 / (1 + (level / 0.34) ** 2) ** 0.24)[:, None]
mix *= 0.8
# Only the tallest peaks are rounded; the rest keeps its punch.
over = np.abs(mix) > 0.7
mix[over] = np.sign(mix[over]) * (0.7 + 0.45 * np.tanh((np.abs(mix[over]) - 0.7) / 0.45))
# A limiter that sees the peaks between samples and 4 ms ahead.
TOP = 10 ** (-1.4 / 20)
tall = np.abs(resample_poly(mix, 4, 1, axis=0)).max(1)[:N * 4].reshape(N, 4).max(1)
look = int(0.004 * SR)
need = minimum_filter1d(np.minimum(1, TOP / np.maximum(tall, 1e-6)), look * 2 + 1)
hold = need.copy()
back = 1 - np.exp(-1 / (0.09 * SR))
g = 1.0
for i in range(N):
    g = min(need[i], g + (1 - g) * back)
    hold[i] = g
win = np.hanning(look + 2)[1:-1]
mix *= np.convolve(hold, win / win.sum(), 'same')[:, None]
fade = np.clip((END + 0.1 - np.arange(N) / SR) * 4, 0, 1)
mix *= fade[:, None]
out = mix[:int(END * SR)]
wavfile.write(f'{WORK}/sound.wav', SR, (out * 32767).astype(np.int16))
print('sounds used', used, 'peak', round(float(np.abs(out).max()), 3))
if len(sys.argv) > 1:
    for name, n in edl['shots']:
        a = out[int(START[name] * SR):int((START[name] + n) * SR)]
        r = np.sqrt((a ** 2).mean())
        f = np.abs(np.fft.rfft(a.mean(1))) ** 2
        q = np.fft.rfftfreq(len(a), 1 / SR)
        parts = [f[(q >= lo) & (q < hi)].sum() / f.sum() for lo, hi in ((0, 120), (120, 500), (500, 2500), (2500, 20000))]
        if name == 'open':
            for lo, hi in ((0, 1.7), (1.7, 2.1), (2.2, 2.4), (2.4, 3), (3.4, 5), (5.3, 6.4), (6.45, 6.6), (6.6, 6.8), (6.8, 7.0), (7.0, 7.2)):
                print('   ', lo, hi, round(20 * np.log10(np.sqrt((out[int(lo * SR):int(hi * SR)] ** 2).mean()) + 1e-9), 1))
        print(f'{name:9s} {START[name]:5.1f}s  {20 * np.log10(r + 1e-9):6.1f} dB  low {parts[0]:.2f} body {parts[1]:.2f} tune {parts[2]:.2f} air {parts[3]:.3f}')
