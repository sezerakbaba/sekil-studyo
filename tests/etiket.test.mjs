import test from 'node:test';
import assert from 'node:assert/strict';
import { modul } from './yardimci.mjs';
const { VERI, illeriYukle, ilceleriYukle, birimler } = await modul('veri');
const { varsayilan } = await modul('durum');
const { ciz } = await modul('ciz');
const { cokgenIcinde } = await modul('geo');
await illeriYukle();

// çizimdeki her adın merkezinin düştüğü birim: kendisi ya da hiçbiri olmalı
function denetle(d) {
  const c = ciz(d, { secili: null });
  const bs = birimler(d), yanlis = [];
  let sayi = 0;
  for (const m of c.svg.matchAll(/<g transform="translate\(([-\d.]+),([-\d.]+)\)" data-surukle="etiket:([^"]+)"/g)) {
    sayi++;
    const alan = c.alanlar.find(({ F }) => +m[1] >= F.x && +m[1] <= F.x + F.w && +m[2] >= F.y && +m[2] <= F.y + F.h);
    const [lon, lat] = alan.f.ters(+m[1], +m[2]);
    const alt = bs.find((b) => cokgenIcinde(lon, lat, b.g));
    if (alt && alt.anahtar !== m[3]) yanlis.push(`${m[3]} → ${alt.anahtar}`);
  }
  return { sayi, yanlis, rapor: c.rapor, svg: c.svg };
}

test('Türkiye haritasında hiçbir il adı başka ilin üstüne düşmez', () => {
  for (const [gen, yazi] of [[8.5, 1], [16.5, 1], [19, 1.4]]) {
    const d = varsayilan();
    d.kapsam = 'turkiye'; d.boyut.gen = gen; d.yazi = yazi;
    for (const il of VERI.iller) d.ilceler['il:' + il.kod] = { tabaka: d.tabakalar[0].ad, n: 12 };
    const s = denetle(d);
    assert.deepEqual(s.yanlis, [], `${gen} cm`);
    assert.equal(s.sayi + s.rapor.gizli.length, 81);   // yazılmayan her ad raporda
  }
});
test('çalışma alanında hiçbir ilçe adı başka ilçenin üstüne düşmez', async () => {
  for (const iller of [['burdur'], ['istanbul'], ['trabzon', 'rize'], ['adana', 'hatay', 'isparta']]) {
    for (const k of iller) await ilceleriYukle(k);
    const d = varsayilan();
    d.iller = iller; d.boyut.gen = 9;
    for (const c of birimler(d)) d.ilceler[c.anahtar] = { tabaka: d.tabakalar[0].ad, n: 12 };
    assert.deepEqual(denetle(d).yanlis, [], iller.join());
  }
});
test('tek değerli üst sınıfın "<" işareti SVG içinde kaçışlıdır', () => {
  const d = varsayilan();
  d.kapsam = 'turkiye'; d.boyama = 'deger';
  VERI.iller.forEach((il, i) => (d.ilceler['il:' + il.kod] = { deger: i % 4 ? 0 : 1 }));
  const { svg } = denetle(d);
  assert.match(svg, /0 – &lt;1/);
  assert.doesNotMatch(svg, /– <\d/);
});
