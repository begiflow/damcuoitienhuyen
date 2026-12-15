# Độ rộng (em) từng ký tự → src/lib/font-widths.json: { ký tự: [Cormorant 500, 600, 700, Pinyon Script, Pinyon Script] }.
# 15/12: 2 cột viết tay (trước là Great Vibes, Dancing Script) giờ cùng là Pinyon Script, giữ 5 cột để BOX trong copy.ts không đổi chỉ số.
# Lúc build, copy.ts dùng bảng này đoán câu (tab CauChu) xuống mấy dòng trên máy nhỏ nhất.
# Đổi font thì chạy lại: python3 scripts/font-widths.py
import json
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

def widths(font):
    cmap, hmtx, upm = font.getBestCmap(), font['hmtx'], font['head'].unitsPerEm
    lnum = {}  # số thẳng hàng (font-variant-numeric: lining-nums)
    gsub = font['GSUB'].table
    for fr in gsub.FeatureList.FeatureRecord:
        if fr.FeatureTag == 'lnum':
            for i in fr.Feature.LookupListIndex:
                for st in gsub.LookupList.Lookup[i].SubTable:
                    lnum.update(getattr(getattr(st, 'ExtSubTable', st), 'mapping', None) or {})
    return {c: round(hmtx[lnum.get(g, g)][0] / upm, 3) for c, g in cmap.items()}

src = '.fonts-src/Cormorant[wght].ttf'
cols = [widths(instantiateVariableFont(TTFont(src), {'wght': w})) for w in (500, 600, 700)] + [widths(TTFont('.fonts-src/PinyonScript-Regular.ttf'))] * 2
# cùng dải ký tự với scripts/subset-fonts.sh (bỏ dấu ghép, rộng 0)
keep = lambda c: 0x20 <= c <= 0x7E or c in (0xA0, 0xB7, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026, 0x20AB) or 0xC0 <= c <= 0x1B0 or 0x1EA0 <= c <= 0x1EF9
out = {chr(c): [col.get(c, 0.9) for col in cols] for c in sorted(cols[0]) if keep(c)}
json.dump(out, open('src/lib/font-widths.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'ký tự · M', out['M'], '· a', out['a'], '· ư', out['ư'])
