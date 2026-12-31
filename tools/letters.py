"""The game's own letters and icons. Both are lines followed by one broad pen and then cut straight, as with a knife, so they look like the work of one hand.
    pip install fonttools shapely svgelements brotli
    python3 tools/letters.py          writes the font into index.html, and the icons into index.html and game/icons.js
    node tools/icon.js                then draws icons/*.png from icons/icon.svg, which this tool writes too
    python3 tools/letters.py sheet    draws them all to tools/out/letters.html, to look at
A letter is a list of pen lines, y down, 0 on the line the letters stand on, small letters 500 high. An icon is drawn in a box of 24 by 24."""
import base64, io, json, math, os, random, re, sys
from shapely.geometry import Polygon, MultiPolygon
from shapely.affinity import translate
from shapely.ops import unary_union
from svgelements import Path, Move, Line, Close

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
LETTERS = {
 'a': 'M110-478 400-24M262-262C130-270 60-180 82-90 104 4 240 6 330-120',
 'b': 'M100-740V-70C190 14 408 6 404-236 400-470 220-500 104-370',
 'c': 'M376-392C310-500 80-500 80-236 80 14 300 16 392-92',
 'd': 'M210-740C330-650 410-470 404-236 394 10 80 14 80-226 80-470 290-500 392-330',
 'e': 'M96-250 340-300C380-440 250-500 170-440 40-340 60 0 240 0 300 0 350-40 386-92',
 'f': 'M356-650C290-740 160-720 160-560V20L120 130M50-450 330-468',
 'g': 'M366-410C290-500 80-500 80-262 80-50 290-40 366-170M366-476V40C366 200 170 226 70 126',
 'h': 'M100-740V-10M100-360C180-500 372-490 372-300V-90C372 30 330 90 270 130',
 'i': 'M100-478V-60L150-6M88-662 118-626', 'j': 'M124-478V60C124 150 80 180 40 140M112-662 142-626',
 'k': 'M100-740V-10M366-470 124-226M186-280 390-10', 'l': 'M100-740V-90C104 10 190 10 236-60',
 'm': 'M90-478V-10M90-370C160-500 316-490 316-320V-10M316-370C386-500 542-490 542-300V-90C542 20 500 80 444 120',
 'n': 'M90-478V-10M90-360C170-500 356-490 356-310V-60L406-6', 'o': 'M250-482C10-470 10-4 250 2 490-4 490-470 250-482',
 'p': 'M100-478V216M100-360C190-500 410-490 408-236 406 10 190 20 104-90', 'q': 'M372-478V216M372-380C290-506 74-490 74-236 74 16 290 16 372-110',
 'r': 'M100-478V-10M100-330C150-450 240-510 344-424', 's': 'M346-400C280-510 86-490 98-366 112-240 360-270 362-130 362 16 150 24 70-84',
 't': 'M56-444 350-478M196-640V-120C200 10 300 14 356-76', 'u': 'M90-478V-150C94 20 270 14 356-120M356-478V-60L404-6',
 'v': 'M70-478 230-20C330-150 396-310 380-478', 'w': 'M70-478 200-20 330-400 460-20C560-150 616-320 596-478',
 'x': 'M76-478 390-6M374-474 70-6', 'y': 'M76-478 236-130M396-478C360-240 270 0 190 110 140 180 80 180 30 130', 'z': 'M80-444 376-470 76-10 400-20',
 '0': 'M230-640C20-620 20-10 230 2 440-10 440-620 230-640', '1': 'M70-530 180-640V-10', '2': 'M70-520C110-660 380-670 370-490 360-330 180-180 80-14L390-20',
 '3': 'M80-600C200-680 370-640 350-480 336-380 240-350 180-346 300-350 400-280 380-160 350 20 160 30 66-60', '4': 'M280-640 60-200 410-216M290-420V0',
 '5': 'M370-630 120-620 106-370C240-440 390-370 380-210 370 0 170 40 70-60', '6': 'M350-620C170-600 80-440 80-230 84 20 380 20 384-180 380-360 180-400 86-240',
 '7': 'M66-610 390-640C270-440 200-240 180 0', '8': 'M230-340C60-380 60-630 230-640 400-630 400-380 230-340 30-310 30-10 230 2 430-10 430-310 230-340',
 '9': 'M376-420C340-270 90-270 86-440 84-650 380-660 384-420 384-200 290-40 130 10',
 '.': 'M66-34 96 2', ',': 'M66-34 92-6 40 90', "'": 'M90-700 66-600', ':': 'M66-34 96 2M66-390 96-354', '-': 'M60-236 240-256', '?': 'M70-560C120-660 330-660 320-510 310-400 200-370 196-210M182-34 212 2', '!': 'M96-700 90-210M70-34 100 2',
 '¿': 'M330 100C280 200 70 200 80 50 90-60 200-90 204-250M218-426 188-462', '¡': 'M90 180 96-240M80-426 110-462', 'ß': 'M96-10V-520C100-700 330-690 320-560 316-460 220-440 220-380 230-310 390-290 370-130 350 20 220 10 180-40',
}
# marks over small letters, centred on 0; over capitals they are lifted. A letter with a mark is the letter and the mark drawn together
MARKS = {'\u0300': 'M-90-700 40-590', '\u0301': 'M90-720-30-590', '\u0302': 'M-110-590 0-710 110-590', '\u0308': 'M-100-660-70-630M80-660 110-630', '\u0303': 'M-130-600C-80-720 40-560 130-690', '\u030a': 'M0-760C-90-750-90-620 0-616 90-620 90-750 0-760', '\u0327': 'M20-10-10 70C80 70 70 170-50 150'}
MARKED = 'àáâãäçèéêëìíîïñòóôõöùúûü'
BIG = {  # capitals that need a shape of their own; the rest are the small letters, larger
 'a': 'M50-6 236-490 410-10M120-176 330-190M150-470 236-490', 'n': 'M100-10V-480L390-20V-490M50-476 100-480',
 's': 'M372-420C330-520 96-520 88-376 90-230 392-280 388-120 380 20 150 40 40-70M372-420 410-300', 'c': 'M396-380C330-510 70-510 70-236 70 20 310 20 410-90M210-430V-60',
 'g': 'M396-380C330-510 70-510 70-236 70 20 330 20 396-100V-240L250-250M210-430V-60', 'o': 'M250-486C0-470 0-4 250 4 500-4 500-470 250-486M200-420V-70',
 'j': 'M110-486 400-500M280-490V-90C280 60 150 80 50-20', 'q': 'M250-486C0-470 0-4 250 4 500-4 500-470 250-486M200-420V-70M290-110 470 60',
 'l': 'M110-500V-20L370-24 400-90', 'b': 'M110-486V-10M40-470 230-486C390-470 370-290 220-270 420-270 410 10 220 4L60-4', 'd': 'M130-470V-20M40-476 220-486C450-470 450-10 220 4L50-4',
 'h': 'M100-500V-10M100-270 390-290M390-500V-60L430-6', 'k': 'M100-500V-10M376-480 124-250M190-300 400-10', 'i': 'M110-500V-10M40-486 180-500M40-4 180-16', 'f': 'M110-490V20M60-486 370-486M110-260 300-276', 't': 'M40-460 400-486M220-470C110-270 110 0 260 2 330 2 370-40 400-90',
 'p': 'M110-486V30M40-470 230-486C420-470 410-220 230-210L130-216', 'r': 'M110-486V-10M40-470 230-486C390-470 380-270 220-260L130-256M230-256 420-4', 'y': 'M66-490 236-250M410-490 236-250V10', 'e': 'M390-400C320-510 80-500 76-236 80 20 310 20 406-90M100-250 330-270',
}
def frames():
    from urllib.parse import quote
    u = lambda s: 'url("data:image/svg+xml,' + quote(s, safe=" =:/,()';").replace('%22', "'") + '")'; w = lambda a, b, x: u(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {a} {b}" width="{a}" height="{b}">{x}</svg>'); g = lambda d, c, m='': f'<path fill="{c}" {m} d="{d}"/>'
    rnd = random.Random(8); j = lambda: f'{rnd.choice((0, 1, 2, 2, 3, 4, 6)) + rnd.random():.1f}px'; at = lambda i, n: f'{i / n * 100:.4g}%'
    # a leaf of a bound log as one outline that fits any size: torn on the left, where it left the binding, cut with a knife on the other sides. Nothing is put together from pieces, because Safari shows the joins
    cut = lambda: f'{rnd.random() * 1.6:.1f}px'; torn = lambda i: f'{rnd.choice((1, 2, 3, 4, 5, 7, 9)) + rnd.random():.1f}px {at(46 - i - rnd.random() * .7, 46)}'
    sheet = 'polygon(' + ','.join([f'5px {cut()}', f'38% {cut()}', f'calc(100% - {cut()}) {cut()}', f'calc(100% - {cut()}) 46%', f'calc(100% - {cut()}) calc(100% - {cut()})', f'57% calc(100% - {cut()})', f'6px calc(100% - {cut()})'] + [torn(i) for i in range(46)]) + ')'
    # where the page of a sunken ship stood in water: the edge is level and a little uneven, with a thin line of salt
    edge = [(x, 9 + 2.2 * math.sin(x * .031) + 1.6 * math.sin(x * .083 + 1)) for x in range(0, 401, 20)]; way = ' '.join(f'{x} {y:.1f}' for x, y in edge)
    wet = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 100" preserveAspectRatio="none"><path fill="#234a4c" fill-opacity=".30" d="M{way} 400 100 0 100z"/><path fill="none" stroke="#f3ead0" stroke-width="1.8" stroke-opacity=".75" vector-effect="non-scaling-stroke" d="M{way}"/></svg>'
    plate = '<linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#dcb76f"/><stop offset=".5" stop-color="#8a6832"/><stop offset="1" stop-color="#b48a45"/></linearGradient><path fill="#0b1519" fill-opacity=".95" stroke="#150d06" stroke-width="5" d="M11 2.500h26l8.500 8.500v26l-8.500 8.500H11l-8.500-8.500V11z"/><path fill="none" stroke="url(#b)" stroke-width="3" d="M11 2.500h26l8.500 8.500v26l-8.500 8.500H11l-8.500-8.500V11z"/><path fill="none" stroke="#f3dca4" stroke-width=".7" d="M3 36V11.200L11.200 3H37"/><path fill="none" stroke="#000" stroke-opacity=".75" stroke-width="2.200" d="M5.500 37V12.300L12.300 5.500H37"/>'
    # the name board of a lost ship, 200 by 60, cut in nine: its ends keep their size and only the middle stretches, along the grain. Planed straight, sawn off on the left, snapped along the grain on the right.
    # One stub of a nail, one hole that wept rust: they held it on the ship, not here. Of her old name, planed off, the tail of one letter is left at the break.
    # The face and what is under it are two pictures: pressed, the face goes down and the wall below it stays
    def board(face, lit, dark, vein, low, seed, ship):
        r = random.Random(seed); out = [(2, 2), (189, 2.4), (199, 5), (181, 9), (186, 15), (178, 19), (194, 24), (199, 29), (185, 33), (176, 35), (188, 41), (183, 47), (197, 52), (191, 57.6), (2.6, 58), (1.6, 30)] if ship else [(2, 2.4), (60, 1.8), (196.5, 2.6), (198, 20), (197, 41), (198.4, 57.4), (110, 58.4), (2.6, 57.8), (1.4, 30)]
        d = 'M' + 'L'.join(f'{x} {y}' for x, y in out) + 'z'; vs = ''.join(f'M{r.uniform(2, 60):.0f} {y:.1f}C60 {y + r.uniform(-1.5, 1.5):.1f} 130 {y + r.uniform(-1.5, 1.5):.1f} {r.uniform(130, 176):.0f} {y + r.uniform(-1, 1):.1f}' for y in [7, 12, 18, 25, 31, 38, 44, 50, 54])
        old = '<path fill="#6d1f0c" fill-opacity=".5" d="M9 11.500l5 0-1.200 17-1.300 7-1.200-9z"/><path fill="#070403" d="M8.500 9.500 11 7.500 14 9 14 12 11.500 13.500 8.800 12z"/><path fill="#17110d" d="M169 47.500 172.500 45.500 176 47 176.500 51 173 53 169.500 51.300z"/><path fill="#8d8275" d="M170.300 48 172.500 46.600 174.600 47.600 172 49z"/>' + f'<clipPath id="c"><path d="{d}"/></clipPath><path clip-path="url(#c)" fill="#a98f63" fill-opacity=".15" d="M173 37C177 42 182 42.500 188 39.500L188 42.500C182 45.500 175.500 45 170.500 38.500z"/>'
        top = f'<path fill="{face}" d="{d}"/><g fill="none"><path stroke="{vein}" stroke-width=".9" stroke-opacity=".6" d="{vs}"/>' + (f'<path stroke="{dark}" stroke-width="1.1" d="M181 9 168 9.500M178 19 160 18.500 152 19M176 35 158 34.500M183 47 178 46.500"/>' if ship else f'<path stroke="{dark}" stroke-width="1" stroke-opacity=".7" d="M193.500 3 194 57"/>') + '</g>' + (old if ship else '') + f'<path fill="none" stroke="{lit}" stroke-width="1.6" d="M2.400 30 2.800 2.900 189 3.200 198 5.500"/>'
        return w(200, 60, top), w(200, 60, f'<path fill="{low}" d="{d}"/>')
    tar, tarlow = board('#33231a', '#8a6943', '#0d0705', '#120a06', '#150c07', 3, True); bare, barelow = board('#bb9862', '#f0d7a2', '#6d4f2b', '#8a6638', '#6b4c28', 11, False)
    # a price: half of a split tally stick. Its notches are cut by game/table.js, one for every five shards
    stick = 'M2 6 60 3 140 5 197 3 198.500 26 196 57 60 58 3 56 1 30z'
    tally, tallylow = w(200, 60, f'<path fill="#c9a970" d="{stick}"/><path fill="none" stroke="#8d6a3a" stroke-width=".9" stroke-opacity=".6" d="M4 17 70 15 196 17M2 33 90 35 190 32"/><path fill="none" stroke="#f8e3b3" stroke-width="1.700" d="M2 29 2.800 6.800 60 3.900 140 5.900 196 4"/>'), w(200, 60, f'<path fill="#6b4c28" d="{stick}"/>')
    grain = '<filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".03 .055" numOctaves="4" seed="4" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .26 0 0 0 0 .15 0 0 0 0 .06 0 0 0 -1.500 .95"/></filter><rect width="220" height="220" filter="url(#n)" opacity=".24"/>'
    return ':root{' + ';'.join(f'--{k}:{v}' for k, v in dict(torn=sheet, wet=u(wet), plate=w(48, 48, plate), tar=tar, tarlow=tarlow, bare=bare, barelow=barelow, tally=tally, tallylow=tallylow, grain=w(220, 220, grain), tick=w(24, 24, g(icons()['keep'], '#000'))).items()) + '}'
ICONS = json.load(open(os.path.join(HERE, 'icons.json')))

def lines(d):
    out = []; now = []
    for s in Path(d):
        if isinstance(s, Move):
            if len(now) > 1: out.append(now)
            now = [(s.end.x, s.end.y)]
        elif isinstance(s, (Line, Close)): now.append((s.end.x, s.end.y))
        else: now += [(p.x, p.y) for p in (s.point(i / 14) for i in range(1, 15))]
    if len(now) > 1: out.append(now)
    return out
def pen(d, wide, thin, turn, cut):
    c, s = math.cos(turn), -math.sin(turn); nib = [(a * c * wide - b * s * thin, a * s * wide + b * c * thin) for a, b in ((-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5))]; parts = []
    for l in lines(d):
        for (x0, y0), (x1, y1) in zip(l, l[1:]): parts.append(Polygon([(x + i, y + j) for x, y in ((x0, y0), (x1, y1)) for i, j in nib] + [(x0, y0)]).convex_hull if (x0, y0) != (x1, y1) else Polygon([(x0 + i, y0 + j) for i, j in nib]))
    g = unary_union(parts).simplify(cut); return [p for p in (g.geoms if isinstance(g, MultiPolygon) else [g]) if p.area > wide * thin * .5]
def svg(ps, dec=1):
    f = lambda v: (f'{v:.{dec}f}'.rstrip('0').rstrip('.') or '0').replace('-0.', '-.').lstrip('0') or '0'
    ring = lambda r: 'M' + 'L'.join(f'{f(x)} {f(y)}' for x, y in list(r.coords)[:-1]) + 'z'
    return ''.join(ring(p.exterior) + ''.join(ring(i) for i in p.interiors) for p in ps)

def font():
    from fontTools.fontBuilder import FontBuilder
    from fontTools.pens.ttGlyphPen import TTGlyphPen
    glyphs, widths, chars = {}, {}, {}
    def add(name, ps, side):
        q = TTGlyphPen(None); x0 = min(p.bounds[0] for p in ps); x1 = max(p.bounds[2] for p in ps)
        for p in ps:
            for k, r in enumerate([p.exterior, *p.interiors]):
                pts = [(round(x - x0 + side), round(-y)) for x, y in list(r.coords)[:-1]]
                if r.is_ccw == (k == 0): pts.reverse()
                q.moveTo(pts[0]); [q.lineTo(a) for a in pts[1:]]; q.closePath()
        glyphs[name] = q.glyph(); widths[name] = (round(x1 - x0 + side * 2), side)
    glyphs['.notdef'] = TTGlyphPen(None).glyph(); widths['.notdef'] = (300, 0); glyphs['space'] = TTGlyphPen(None).glyph(); widths['space'] = (210, 0); chars[32] = chars[160] = 'space'
    for c, d in LETTERS.items():
        n = 'u%04x' % ord(c); add(n, pen(d, 118, 26, .62, 5), 26); chars[ord(c)] = n
        if c.isalpha() and c != 'ß': n = 'u%04x' % ord(c.upper()); big = (Path(BIG.get(c, d)) * 'scale(1.42)').d(); add(n, pen(big, 146, 24, .62, 7), 30); chars[ord(c.upper())] = n
    from unicodedata import normalize
    def marked(ps, m, up):
        x0, x1 = min(p.bounds[0] for p in ps), max(p.bounds[2] for p in ps); q = pen(MARKS[m], 100 if up else 92, 26, .62, 5); dx, dy = (x0 + x1) / 2, 0 if m == '\u0327' else min(0, min(p.bounds[1] for p in ps) - max(p.bounds[3] for p in q) - 46)
        g = unary_union([*ps, *(translate(p, dx, dy) for p in q)]); return list(g.geoms) if isinstance(g, MultiPolygon) else [g]
    for c in MARKED:
        l, m = normalize('NFD', c); d = LETTERS[l] if l != 'i' else LETTERS['i'][:LETTERS['i'].index('M', 1)]; n = 'u%04x' % ord(c); add(n, marked(pen(d, 118, 26, .62, 5), m, False), 26); chars[ord(c)] = n
        n = 'u%04x' % ord(c.upper()); add(n, marked(pen((Path(BIG.get(l, LETTERS[l])) * 'scale(1.42)').d(), 146, 24, .62, 7), m, True), 30); chars[ord(c.upper())] = n
    for c, (a1, a2) in {'\u0153': 'oe', '\u0152': 'OE'}.items():
        big = a1 == 'O'; draw = lambda l: pen((Path(BIG[l.lower()]) * 'scale(1.42)').d(), 146, 24, .62, 7) if big else pen(LETTERS[l], 118, 26, .62, 5); A, B = draw(a1), draw(a2); dx = max(p.bounds[2] for p in A) - min(p.bounds[0] for p in B) - 70
        g = unary_union([*A, *(translate(p, dx, 0) for p in B)]); n = 'u%04x' % ord(c); add(n, list(g.geoms) if isinstance(g, MultiPolygon) else [g], 26); chars[ord(c)] = n
    chars[0x2019] = chars[39]
    b = FontBuilder(1000, isTTF=True); b.setupGlyphOrder(list(glyphs)); b.setupCharacterMap(chars); b.setupGlyf(glyphs); b.setupHorizontalMetrics(widths); b.setupHorizontalHeader(ascent=820, descent=-240)
    b.setupNameTable({'familyName': 'Storm Log', 'styleName': 'Regular'}); b.setupOS2(sTypoAscender=820, sTypoDescender=-240, sTypoLineGap=0, usWinAscent=900, usWinDescent=300, sxHeight=500, sCapHeight=720); b.setupPost(keepGlyphNames=False)
    f = b.font; f.flavor = 'woff2'; o = io.BytesIO(); f.save(o); return o.getvalue()
def chart(): return {k: svg(pen(v, 3.2, .9, .7, .15)) for k, v in json.load(open(os.path.join(HERE, 'chart.json'))).items()}      # the drawings of the harbour, in a box of 120 by 84
def icons(): return {k: svg(pen(v, 3, .9, .7, .12)) for k, v in ICONS.items()}

if __name__ == '__main__':
    if sys.argv[1:] == ['has']:                                              # every character our font can draw, for tools/tongues.js
        from fontTools.ttLib import TTFont; print(''.join(chr(c) for c in TTFont(io.BytesIO(font())).getBestCmap() if c > 32 and c != 160)); sys.exit()
    F, I = font(), icons(); uri = 'data:font/woff2;base64,' + base64.b64encode(F).decode()
    # Alegreya Sans, for everything read as a sentence: a plain face drawn with a broad pen too. Only the characters the game uses, inside the page, so it is there without a network. Made by tools/fonts/make.py
    face = lambda f, w, s: f'@font-face{{font-family:"Alegreya Sans";font-weight:{w};font-style:{s};src:url(data:font/woff2;base64,{base64.b64encode(open(os.path.join(HERE, "fonts", f), "rb").read()).decode()}) format("woff2")}}'
    plain = face('log-400-normal.woff2', 400, 'normal') + face('log-700-normal.woff2', 700, 'normal') + face('log-400-italic.woff2', 400, 'italic')
    if sys.argv[1:] == ['sheet']:
        os.makedirs(os.path.join(HERE, 'out'), exist_ok=True); face = f'<style>@font-face{{font-family:SL;src:url({uri})}}body{{margin:24px;background:#d8c59b;color:#2a1e17;font:30px SL;width:900px}}svg{{fill:currentColor;margin:4px}}div{{margin:8px 0}}</style>'
        t = ''.join(f'<div style="font-size:{s}px">{x}</div>' for s, x in [(110, 'Storm Cruiser'), (56, 'The ghost ship is sunk'), (40, 'Paused Settings Voyage Free sailing'), (30, 'Journal Jarcia Quale Qual Level 12 Your ship is lost'), (24, 'Floating market. Cursed island: replace which skill?'), (30, 'abcdefghijklmnopqrstuvwxyz 0123456789'), (30, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'), (44, 'Città però più Réglages île Où œuvre'), (44, 'Zurück Größe Schließen Übungen Äste Öl'), (44, '¿Qué? ¡Señal! Atrás Configurações Ação Útil'), (30, 'àáâãäçèéêëìíîïñòóôõöùúûüß ÀÁÂÃÄÇÈÉÊËÌÍÎÏÑÒÓÔÕÖÙÚÛÜ')])
        for s in (64, 28, 19): t += '<div>' + ''.join(f'<svg width={s} height={s} viewBox="0 0 24 24"><path d="{d}"/></svg>' for d in I.values()) + '</div>'
        t += '<div>' + ''.join(f'<svg width=200 height=140 viewBox="0 0 120 84"><path d="{d}"/></svg>' for d in chart().values()) + '</div>'
        open(os.path.join(HERE, 'out', 'letters.html'), 'w').write(face + t); print(len(F), 'bytes of font,', sum(map(len, I.values())), 'of icons')
    else:
        # the app's icon: one torn sail with the count on it, going down into the storm's front
        front = 'M-128 640V400L-40 418 10 372 62 420 118 384 160 432 214 392 262 440 318 396 362 430 414 372 462 412 520 366 640 390V640z'; tally = 'M190 214 214 206 208 356 186 362zM238 172 262 166 256 350 234 354zM286 182 310 178 302 344 280 348zM334 206 356 204 346 338 326 342zM158 322 372 226 376 250 162 348z'
        open(os.path.join(ROOT, 'icons', 'icon.svg'), 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><clipPath id="c"><rect width="512" height="512" rx="112"/></clipPath></defs>\n<g clip-path="url(#c)"><path fill="#123f47" d="M-128-128h768v768h-768z"/>\n<g transform="translate(256 256) scale(.95) translate(-256 -256)"><path fill="#0a0d12" d="M128 4 146 0 142 480H116z"/><path fill="#ecdfbf" d="M154 34C262 84 356 176 404 292L386 300 414 318C424 348 432 380 436 460H146z"/><path fill="#1c120d" d="{tally}"/><path fill="#e5532b" transform="translate(0 -20)" d="{front}"/><path fill="#0a0d12" d="{front}"/></g></g></svg>\n')
        q = os.path.join(ROOT, 'index.html'); s = open(q).read(); s, n = re.subn(r'(/\* letters \*/).*?(/\* end \*/)', lambda m: f'{m[1]}@font-face{{font-family:"Storm Log";src:url({uri}) format("woff2")}}{plain}{m[2]}', s, flags=re.S); assert n == 1, 'no place for the letters in index.html'
        s, n = re.subn(r'(/\* frames \*/).*?(/\* endframes \*/)', lambda m: m[1] + frames() + m[2], s, flags=re.S); assert n == 1, 'no place for the frames'
        s, n = re.subn(r'<path data-i="(\w+)"([^>]*?) d="[^"]*"', lambda m: f'<path data-i="{m[1]}"{m[2]} d="{I[m[1]]}"', s); s, k = re.subn(r"/\*(i:\w+)\*/'[^']*'", lambda m: f"/*{m[1]}*/'{I[m[1][2:]]}'", s); open(q, 'w').write(s)
        open(os.path.join(ROOT, 'game', 'icons.js'), 'w').write('// Made by tools/letters.py from tools/icons.json: change them there. Shapes to fill, in a box of 24 by 24.\nexport const ICON = {\n' + ''.join(f"  {k}: '{v}',\n" for k, v in I.items()) + "  none: '',\n};\n"); open(os.path.join(ROOT, 'game', 'chart.js'), 'w').write('// Made by tools/letters.py from tools/chart.json: change them there. The drawings of the harbour, to fill, in a box of 120 by 84.\nexport const CHART = {\n' + ''.join(f"  {k}: '{v}',\n" for k, v in chart().items()) + '};\n'); print(len(F), 'bytes of font,', n, 'icons in the page and', k, 'in its script')
