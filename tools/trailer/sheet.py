# Puts pictures of a shot on one sheet: sheet.py out.jpg cols width files...
import sys
from PIL import Image, ImageDraw
out, cols, w, *files = sys.argv[1:]
cols, w = int(cols), int(w)
h = w * 9 // 16
rows = -(-len(files) // cols)
s = Image.new('RGB', (cols * w, rows * h))
d = ImageDraw.Draw(s)
for i, p in enumerate(files):
    at = (i % cols * w, i // cols * h)
    s.paste(Image.open(p).resize((w, h), Image.LANCZOS), at)
    d.text((at[0] + 6, at[1] + 4), p.replace('\\', '/').split('/')[-1][:4], fill='white')
s.save(out, quality=90)
