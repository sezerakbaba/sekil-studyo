"""COD-AB Türkiye il/ilçe sınırlarını sitenin okuyacağı sade JSON'lara çevirir.

Kullanım:  python -I tools/hazirla_veri.py <ham_klasör> <veri_klasörü>
  ham_klasör : tur_admin0.geojson, tur_admin1.geojson, tur_admin2.geojson
               (HDX "cod-ab-tur", tur_admin_boundaries.geojson.zip içinden)
  veri       : iller.json + il/<kod>.json üretir

Kaynak: Harita Genel Komutanlığı (General Command of Mapping), OCHA/HDX "Türkiye - Subnational Administrative
Boundaries" (cod-ab-tur), lisans CC BY-IGO. https://data.humdata.org/dataset/cod-ab-tur

- İlçe adları tools/ilce_adlari.csv'den (p-kod → doğru Türkçe yazım) gelir; COD-AB'nin Türkçe ad alanında ı/i
  karışıklıkları var. Tablo bir kez üretilip elle gözden geçirildi (kaynak sütunu: osm_yazim / elle / merkez).
- İlçeler tek bir örtü (coverage) olarak sadeleştirilir: komşu ilçelerin ortak kenarı aynı kalır, boşluk açılmaz.
- İl sınırı = o ilin ilçelerinin birleşimi, böylece il ve ilçe çizgileri üst üste oturur.
- Türkiye dış sınırı (konum eki için) admin0'dan, kaba sadeleştirmeyle.
"""
import csv
import json
import os
import re
import sys
import unicodedata

import math
import shapely
import shapely.affinity
from shapely.ops import polylabel
from shapely.geometry import shape, mapping
from shapely.ops import unary_union

TOL_ILCE = 0.0012    # derece (~110 m); il ölçeğinde 17 cm şekilde görünmez
TOL_IL = 0.0012      # il sınırları ilçelerle aynı çözünürlükte (komşu iller de çizilir)
TOL_ULKE = 0.02      # konum eki
BASAMAK = 4          # ~10 m
KAYNAK = 'COD-AB Türkiye, Harita Genel Komutanlığı / OCHA HDX cod-ab-tur (CC BY-IGO)'


def ascii_kucuk(s):
    s = s.replace('ı', 'i').replace('İ', 'i')
    return unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()


def kod_yap(ad):
    return re.sub(r'[^a-z0-9]+', '-', ascii_kucuk(ad)).strip('-')


def koordinat(geom):
    """(Multi)Polygon -> [[[ [lon,lat], ... ] halka, ...] poligon, ...] yuvarlanmış."""
    g = mapping(geom)
    if g['type'] == 'GeometryCollection':
        polys = [pp for gg in g['geometries'] if gg['type'] in ('Polygon', 'MultiPolygon')
                 for pp in (gg['coordinates'] if gg['type'] == 'MultiPolygon' else [gg['coordinates']])]
    else:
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
    """Ad noktası: en büyük parçanın erişilemezlik kutbu (polylabel; içine sığan en büyük dairenin merkezi).
    İnce uzun ilçelerde ağırlık merkezinden ya da representative_point'ten daha ortada durur. Boylam
    yönü enlem ortasının kosinüsüyle ölçeklenir ki daire haritadaki (eşdikdörtgen) görünüme göre bulunsun."""
    parca = max(getattr(geom, 'geoms', [geom]), key=lambda g: g.area)
    c = math.cos(math.radians((parca.bounds[1] + parca.bounds[3]) / 2))
    olcekli = shapely.affinity.scale(parca, xfact=c, yfact=1, origin=(0, 0))
    q = polylabel(olcekli, tolerance=0.002)
    p = shapely.Point(q.x / c, q.y)
    if not geom.contains(p):
        p = geom.representative_point()
    return [round(p.x, BASAMAK), round(p.y, BASAMAK)]


def sinir_kutusu(geom):
    return [round(v, BASAMAK) for v in geom.bounds]


def poligon(geom):
    """make_valid sonrası yalnız alan parçalarını tut."""
    geom = shapely.make_valid(geom)
    if geom.geom_type in ('Polygon', 'MultiPolygon'):
        return geom
    parcalar = [g for g in getattr(geom, 'geoms', []) if g.geom_type in ('Polygon', 'MultiPolygon')]
    return unary_union(parcalar)


def main(ham, veri):
    sys.stdout.reconfigure(encoding='utf-8')
    oku = lambda ad: json.load(open(os.path.join(ham, ad), encoding='utf-8'))['features']
    a0, a2 = oku('tur_admin0.geojson'), oku('tur_admin2.geojson')
    adlar = {r['pcode']: r for r in csv.DictReader(open(os.path.join(os.path.dirname(__file__), 'ilce_adlari.csv'),
                                                         encoding='utf-8'))}

    ilceler = []
    for f in a2:
        p = f['properties']
        satir = adlar.get(p['adm2_pcode'])
        if not satir:
            raise SystemExit(f"ilce_adlari.csv'de yok: {p['adm2_pcode']} {p['adm2_name1']}")
        ilceler.append({'pcode': p['adm2_pcode'], 'il_pcode': p['adm1_pcode'], 'il': satir['il'], 'ad': satir['ad'],
                        'orj': p['adm2_name1'], 'plaka': p['adm1_srcid'][-2:], 'g': poligon(shape(f['geometry']))})
    if len(ilceler) != len(adlar):
        print(f'UYARI: ad tablosunda {len(adlar)} satır, veride {len(ilceler)} ilçe')

    geoms = shapely.coverage_simplify([c['g'] for c in ilceler], TOL_ILCE)
    for c, g in zip(ilceler, geoms):
        c['gs'] = poligon(g)

    os.makedirs(os.path.join(veri, 'il'), exist_ok=True)
    il_adlari = sorted({c['il'] for c in ilceler}, key=ascii_kucuk)
    il_kayit, toplam = [], 0
    for ad in il_adlari:
        bunlar = [c for c in ilceler if c['il'] == ad]
        il_geom = poligon(unary_union([c['gs'] for c in bunlar]))
        kod = kod_yap(ad)
        kayit = {'il': ad, 'ilceler': []}
        for c in sorted(bunlar, key=lambda c: ascii_kucuk(c['ad'])):
            kayit['ilceler'].append({'ad': c['ad'], 'orj': c['orj'], 'pcode': c['pcode'], 'p': nokta(c['gs']),
                                     'g': koordinat(c['gs'])})
        yol = os.path.join(veri, 'il', kod + '.json')
        with open(yol, 'w', encoding='utf-8') as fh:
            json.dump(kayit, fh, ensure_ascii=False, separators=(',', ':'))
        toplam += os.path.getsize(yol)
        il_kayit.append({'ad': ad, 'iso': 'TR-' + bunlar[0]['plaka'], 'pcode': bunlar[0]['il_pcode'], 'kod': kod,
                         'p': nokta(il_geom), 'bbox': sinir_kutusu(il_geom), 'n': len(bunlar),
                         'g': koordinat(il_geom.simplify(TOL_IL / 2)), '_geom': il_geom})

    il_kaba = shapely.coverage_simplify([r.pop('_geom') for r in il_kayit], TOL_ULKE / 2)
    for r, kg in zip(il_kayit, il_kaba):
        r['gk'] = koordinat(poligon(kg))  # konum eki için kaba il sınırı
    ulke = unary_union([poligon(shape(f['geometry'])) for f in a0]).simplify(TOL_ULKE)
    ulke = shapely.MultiPolygon([p for p in getattr(ulke, 'geoms', [ulke]) if p.area > 0.01])
    cikti = {'kaynak': KAYNAK, 'iller': il_kayit, 'ulke': koordinat(ulke)}
    yol = os.path.join(veri, 'iller.json')
    with open(yol, 'w', encoding='utf-8') as fh:
        json.dump(cikti, fh, ensure_ascii=False, separators=(',', ':'))
    print(f'{len(il_kayit)} il, {len(ilceler)} ilçe; iller.json {os.path.getsize(yol) // 1024} kB, '
          f'il/*.json toplam {toplam // 1024} kB')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
