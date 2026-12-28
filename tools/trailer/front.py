# Moves the index of an mp4 to the front, so it starts playing at once online.
import struct
import sys

src, dst = sys.argv[1:3]
d = open(src, 'rb').read()
boxes = []
i = 0
while i < len(d):
    n, t = struct.unpack('>I4s', d[i:i + 8])
    n = struct.unpack('>Q', d[i + 8:i + 16])[0] if n == 1 else n
    boxes.append((t, d[i:i + n], i))
    i += n
moov = bytearray(next(b for t, b, _ in boxes if t == b'moov'))
rest = [q for q in boxes if q[0] not in (b'moov', b'free')]
new = len(rest[0][1]) + len(moov)
shift = {}
for t, b, at in rest[1:]:
    shift[at] = (new - at, len(b))
    new += len(b)


def fix(v):
    for at, (by, n) in shift.items():
        if at <= v < at + n:
            return v + by
    raise ValueError(v)


for kind, size, code in ((b'stco', 4, '>I'), (b'co64', 8, '>Q')):
    j = moov.find(kind)
    while j > 0:
        n = struct.unpack('>I', moov[j + 8:j + 12])[0]
        for k in range(n):
            p = j + 12 + k * size
            moov[p:p + size] = struct.pack(code, fix(struct.unpack(code, moov[p:p + size])[0]))
        j = moov.find(kind, j + 4)
with open(dst, 'wb') as f:
    f.write(rest[0][1])
    f.write(moov)
    for _, b, _ in rest[1:]:
        f.write(b)
print('ready', len(d))
