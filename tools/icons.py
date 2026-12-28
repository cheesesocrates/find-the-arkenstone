# Packs the rendered props into one small picture sheet.
import os
import sys
from PIL import Image

SRC = sys.argv[1]
SIZE = 144
WIDE = 8
names = sorted(f[:-4] for f in os.listdir(SRC) if f.endswith('.png'))
rows = (len(names) + WIDE - 1) // WIDE
sheet = Image.new('RGBA', (WIDE * SIZE, rows * SIZE), (0, 0, 0, 0))
for i, n in enumerate(names):
    im = Image.open(os.path.join(SRC, n + '.png')).convert('RGBA')
    im = im.resize((SIZE - 8, SIZE - 8), Image.LANCZOS)
    sheet.paste(im, ((i % WIDE) * SIZE + 4, (i // WIDE) * SIZE + 4), im)
sheet.save('public/icons.webp', quality=88, method=6)
lines = ['// Written by tools/icons.py: the order of props in icons.webp.', f'export const WIDE = {WIDE};', f'export const ROWS = {rows};', 'export const ICONS = [']
lines += [f"  '{n}'," for n in names]
lines.append('];')
open('src/icons.js', 'w', encoding='utf8').write('\n'.join(lines) + '\n')
print(len(names), os.path.getsize('public/icons.webp') // 1024, 'KB')
