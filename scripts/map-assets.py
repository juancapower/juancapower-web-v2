"""Run from repository root only when the photo, logo or font changes.
uv run --no-project --with fonttools --with brotli --with pillow python scripts/map-assets.py
"""
import base64
import io
import json
import zlib
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image, ImageOps

def encode(data):
    return base64.b64encode(data).decode('ascii')

def font(weight):
    original = TTFont('node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2', recalcTimestamp=False)
    face = instantiateVariableFont(original, {'wght': weight})
    face.flavor = None
    cmap = face.getBestCmap()
    def metric(i):
        key = cmap.get(ord(bytes([i]).decode('cp1252', 'replace')), 'space')
        return round(face['hmtx'][key][0] * 1000 / face['head'].unitsPerEm)
    stream = io.BytesIO()
    face.save(stream)
    raw = stream.getvalue()
    return dict(data=encode(zlib.compress(raw, 9)), length=len(raw), widths=[metric(i) for i in range(32, 256)])

def photo():
    frame = ImageOps.fit(Image.open('public/images/presence/stage-1066.webp').convert('RGB'), (1000, 1500))
    mask = Image.new('L', (1000, 1500))
    mask.putdata([int(255 * max(0.12, 0.78 - x/760, min(1, (y-530)/700))) for y in range(1500) for x in range(1000)])
    frame.paste((11, 13, 23), (0, 0, *frame.size), mask)
    logo = Image.open('public/images/isotipo.png').convert('RGBA')
    logo.thumbnail((100, 100))
    frame.paste(logo, (66, 64), logo)
    stream = io.BytesIO()
    frame.save(stream, 'JPEG', quality=87, optimize=True)
    return encode(stream.getvalue())

assets = dict(photo=photo(), regular=font(500), bold=font(800))
Path('backend/map-assets.json').write_text(json.dumps(assets, separators=(',', ':'))+'\n', encoding='utf8')
