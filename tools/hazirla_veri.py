"""geoBoundaries il/ilçe sınırlarını sitenin okuyacağı sade JSON'lara çevirir.

Kullanım:  python -I tools/hazirla_veri.py <ham_klasör> <veri_klasörü>
  ham_klasör : tur_ADM1.geojson, tur_ADM2.geojson (bilimsel-sekil-harita/scripts/veri_indir.py sinir ... TUR)
  veri       : iller.json + il/<kod>.json üretir

- İlçeler tek bir örtü (coverage) olarak sadeleştirilir: komşu ilçelerin ortak kenarı aynı kalır, boşluk açılmaz.
- İl sınırı = o ilin ilçelerinin birleşimi, böylece il ve ilçe çizgileri üst üste oturur.
- Türkiye dış sınırı (konum eki için) illerin birleşiminden, daha kaba sadeleştirmeyle.
Lisans: geoBoundaries gbOpen, Türkiye için OpenStreetMap kaynaklı (ODbL).
"""
import json
import os
import re
import sys
import unicodedata

import shapely
from shapely.geometry import shape, mapping
from shapely.ops import unary_union

TOL_ILCE = 0.0012    # derece (~110 m); il ölçeğinde 17 cm şekilde görünmez
TOL_IL = 0.0012      # il sınırları ilçelerle aynı çözünürlükte (komşu iller de çizilir)
TOL_ULKE = 0.02      # konum eki
BASAMAK = 4          # ~10 m


def ascii_kucuk(s):
    s = s.replace('ı', 'i').replace('İ', 'i')
    return unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()


def kod_yap(ad):
    return re.sub(r'[^a-z0-9]+', '-', ascii_kucuk(ad)).strip('-')


def merkez_mi(ad):
    return 'merkez' in ascii_kucuk(ad)


def koordinat(geom):
    """(Multi)Polygon -> [[[ [lon,lat], ... ] halka, ...] poligon, ...] yuvarlanmış."""
    g = mapping(geom)
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    out = []
    for p in polys:
        halkalar = []
        for ring in p:
            r, son = [], None
            for x, y in ring:
                q = (round(x, BASAMAK), round(y, BASAMAK))
                if q != son:
                    r.append([q[0], q[1]])
                    son = q
            if len(r) >= 4:
                halkalar.append(r)
        if halkalar:
            out.append(halkalar)
    return out


def nokta(geom):
    p = geom.representative_point()
    return [round(p.x, BASAMAK), round(p.y, BASAMAK)]


def sinir_kutusu(geom):
    return [round(v, BASAMAK) for v in geom.bounds]


def main(ham, veri):
    sys.stdout.reconfigure(encoding='utf-8')
    a1 = json.load(open(os.path.join(ham, 'tur_ADM1.geojson'), encoding='utf-8'))['features']
    a2 = json.load(open(os.path.join(ham, 'tur_ADM2.geojson'), encoding='utf-8'))['features']
    iller = [(f['properties']['shapeName'], f['properties'].get('shapeISO', ''), shape(f['geometry']).buffer(0))
             for f in a1]

    # ilçeyi ile ata: temsilî nokta hangi il poligonunda, yoksa en yakın il
    ilceler = []
    for f in a2:
        g = shape(f['geometry']).buffer(0)
        p = g.representative_point()
        il = next((ad for ad, _, ig in iller if ig.contains(p)), None)
        if il is None:
            il = min(iller, key=lambda t: t[2].distance(p))[0]
        ilceler.append({'orj': f['properties']['shapeName'], 'il': il, 'g': g})

    geoms = shapely.coverage_simplify([c['g'] for c in ilceler], TOL_ILCE)
    for c, g in zip(ilceler, geoms):
        c['gs'] = shapely.make_valid(g)

    os.makedirs(os.path.join(veri, 'il'), exist_ok=True)
    il_kayit, toplam = [], 0
    for ad, iso, _ in sorted(iller, key=lambda t: ascii_kucuk(t[0])):
        bunlar = [c for c in ilceler if c['il'] == ad]
        il_geom = unary_union([c['gs'] for c in bunlar])
        kod = kod_yap(ad)
        kayit = {'il': ad, 'ilceler': []}
        for c in sorted(bunlar, key=lambda c: ascii_kucuk(c['orj'])):
            gorunen = 'Merkez' if merkez_mi(c['orj']) else c['orj']
            kayit['ilceler'].append({'ad': gorunen, 'orj': c['orj'], 'p': nokta(c['gs']),
                                     'g': koordinat(c['gs'])})
        yol = os.path.join(veri, 'il', kod + '.json')
        with open(yol, 'w', encoding='utf-8') as fh:
            json.dump(kayit, fh, ensure_ascii=False, separators=(',', ':'))
        toplam += os.path.getsize(yol)
        il_kayit.append({'ad': ad, 'iso': iso, 'kod': kod, 'p': nokta(il_geom), 'bbox': sinir_kutusu(il_geom),
                         'n': len(bunlar), 'g': koordinat(il_geom.simplify(TOL_IL / 2))})

    ulke = unary_union([shape(f['geometry']).buffer(0) for f in a1]).simplify(TOL_ULKE)
    ulke = shapely.MultiPolygon([p for p in getattr(ulke, 'geoms', [ulke]) if p.area > 0.01])
    il_kaba = [koordinat(shapely.make_valid(g)) for g in
               shapely.coverage_simplify([shapely.make_valid(unary_union([c['gs'] for c in ilceler
                                                                            if c['il'] == r['ad']]))
                                          for r in il_kayit], TOL_ULKE / 2)]
    for r, kg in zip(il_kayit, il_kaba):
        r['gk'] = kg  # konum eki için kaba il sınırı
    cikti = {'kaynak': 'geoBoundaries gbOpen (OpenStreetMap, ODbL)', 'iller': il_kayit, 'ulke': koordinat(ulke)}
    yol = os.path.join(veri, 'iller.json')
    with open(yol, 'w', encoding='utf-8') as fh:
        json.dump(cikti, fh, ensure_ascii=False, separators=(',', ':'))
    print(f'{len(il_kayit)} il, {len(ilceler)} ilçe; iller.json {os.path.getsize(yol) // 1024} kB, '
          f'il/*.json toplam {toplam // 1024} kB')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
