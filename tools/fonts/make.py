"""Makes log-*.woff2 from Alegreya Sans (npm @fontsource/alegreya-sans): only the characters the game uses in its languages, and with figures of one height as the normal ones.
    python3 tools/fonts/make.py FOLDER_WITH_THE_WOFF2_FILES        then python3 tools/letters.py puts them into the page"""
import os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
HERE = os.path.dirname(os.path.abspath(__file__)); USED = [*range(0x20, 0x7f), 0xa0, 0xa1, 0xab, 0xb0, 0xb7, 0xbb, *range(0xbf, 0x100), 0x152, 0x153, 0x2013, *range(0x2018, 0x201f), 0x2026]
for v in ('400-normal', '700-normal', '400-italic'):
    f = TTFont(os.path.join(sys.argv[1], f'alegreya-sans-latin-{v}.woff2')); g = f['GSUB'].table; level = {}
    for r in g.FeatureList.FeatureRecord:
        if r.FeatureTag == 'lnum':
            for i in r.Feature.LookupListIndex:
                for s in g.LookupList.Lookup[i].SubTable: level.update(getattr(s, 'ExtSubTable', s).mapping)
    for t in {id(t.cmap): t for t in f['cmap'].tables}.values():                                   # some tables share one map
        for c in range(48, 58):
            if c in t.cmap: t.cmap[c] = level[t.cmap[c]]
    o = subset.Options(flavor='woff2', layout_features=['kern', 'liga', 'tnum']); s = subset.Subsetter(o); s.populate(unicodes=USED); s.subset(f); subset.save_font(f, os.path.join(HERE, f'log-{v}.woff2'), o)
