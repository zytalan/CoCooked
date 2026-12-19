import sys, json, uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
def shape(path, text, tracking_em=0.0):
    data = open(path,'rb').read()
    face = hb.Face(data); font = hb.Font(face)
    buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties()
    hb.shape(font, buf, {"kern": True, "liga": True})
    tt = TTFont(path); gs = tt.getGlyphSet(); upm = tt['head'].unitsPerEm
    order = tt.getGlyphOrder()
    x = 0; parts = []
    for i,(info,pos) in enumerate(zip(buf.glyph_infos, buf.glyph_positions)):
        g = order[info.codepoint]
        pen = SVGPathPen(gs)
        tp = TransformPen(pen, (1,0,0,-1, x+pos.x_offset, -pos.y_offset))  # flip y: baseline at 0, up = negative
        gs[g].draw(tp)
        parts.append(pen.getCommands())
        x += pos.x_advance + (tracking_em*upm if i < len(buf.glyph_infos)-1 else 0)
    os2 = tt['OS/2']
    return dict(d=' '.join(parts), width=x, upm=upm, cap=os2.sCapHeight, xh=os2.sxHeight, asc=tt['hhea'].ascent, desc=tt['hhea'].descent)
if __name__ == '__main__':
    out = {}
    for o in (24, 48, 72, 144):
        out[f'opsz{o}'] = shape(f'fonts/Fraunces-600-opsz{o}.ttf', 'TwistDish', -0.01)
    json.dump(out, open('wordmark.json','w'))
    for k,v in out.items(): print(k, round(v['width']), v['upm'], v['cap'], v['xh'], len(v['d']))
