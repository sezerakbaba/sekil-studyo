"""Natural Earth ülke sınırlarını sitenin okuyacağı sade JSON'a (veri/dunya.json) çevirir.

Kullanım:  Rscript tools/hazirla_dunya.R ham/ne
           python -I tools/hazirla_dunya.py ham/ne veri
- d110: tüm dünya, 1:110m (dünya paneli için).
- d50 : Türkiye çevresi (17–53° D, 29–49° K), 1:50m (Türkiye paneli ve ana haritadaki komşu ülkeler için).
- Kıbrıs adası (Kıbrıs, Kuzey Kıbrıs, İngiliz üsleri) tek parça olarak birleştirilir: adada iç sınır çizilmez
  (yayınevlerinin haritalardaki sınır iddialarına tarafsızlık ilkesi).
Kaynak: Natural Earth, kamu malı (https://www.naturalearthdata.com), rnaturalearthdata paketi aracılığıyla.
"""
import json
import os
import sys

import shapely
from shapely.geometry import box, mapping, shape
from shapely.ops import unary_union

KIBRIS = {'CYP', 'CYN', 'CNM', 'ESB', 'WSB'}  # Kıbrıs, K. Kıbrıs, BM ara bölgesi, İngiliz üsleri
CEVRE = box(17, 29, 53, 49)


def koordinat(geom, basamak):
    g = mapping(geom)
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    out = []
    for p in polys:
        halkalar = []
        for ring in p:
            r, son = [], None
            for x, y in ring:
                q = (round(x, basamak), round(y, basamak))
                if q != son:
                    r.append([q[0], q[1]])
                    son = q
            if len(r) >= 4:
                halkalar.append(r)
        if halkalar:
            out.append(halkalar)
    return out


def alan(geom):
    geom = shapely.make_valid(geom)
    if geom.geom_type in ('Polygon', 'MultiPolygon'):
        return geom
    return unary_union([g for g in getattr(geom, 'geoms', []) if g.geom_type in ('Polygon', 'MultiPolygon')])


def oku(yol, kirp=None):
    kayit, kibris = [], []
    for f in json.load(open(yol, encoding='utf-8'))['features']:
        p, g = f['properties'], alan(shape(f['geometry']))
        if kirp is not None:
            if not g.intersects(kirp):
                continue
            g = alan(g.intersection(kirp))
        if g.is_empty:
            continue
        if p['adm0_a3'] in KIBRIS:
            kibris.append(g)
        else:
            kayit.append({'ad': p['name'], 'a3': p['adm0_a3'], 'g': g})
    if kibris:
        kayit.append({'ad': 'Cyprus (island)', 'a3': 'CYP', 'g': alan(unary_union(kibris))})
    return kayit


def main(ham, veri):
    d110 = oku(os.path.join(ham, 'ne_110.geojson'))
    d50 = oku(os.path.join(ham, 'ne_50.geojson'), CEVRE)
    cikti = {
        'kaynak': 'Natural Earth (public domain), rnaturalearthdata 1.0.0',
        'd110': [{'ad': c['ad'], 'a3': c['a3'], 'g': koordinat(c['g'], 2)} for c in d110],
        'd50': [{'ad': c['ad'], 'a3': c['a3'], 'g': koordinat(c['g'].simplify(0.003), 3)} for c in d50],
    }
    yol = os.path.join(veri, 'dunya.json')
    with open(yol, 'w', encoding='utf-8') as fh:
        json.dump(cikti, fh, ensure_ascii=False, separators=(',', ':'))
    print(f"d110 {len(cikti['d110'])} ülke, d50 {len(cikti['d50'])} ülke; dunya.json {os.path.getsize(yol) // 1024} kB")


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
