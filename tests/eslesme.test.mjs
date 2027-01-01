import test from 'node:test';
import assert from 'node:assert/strict';
import { modul } from './yardimci.mjs';
const { VERI, illeriYukle, ilceleriYukle, ilceAdaylari } = await modul('veri');
const { varsayilan, tamamla, ayarOku, ayarDosyasi, kapsamUygula, otekiTuruKoru, veriOzeti } = await modul('durum');
const { csvMetni, tabloCsvOku } = await modul('csv');
await illeriYukle();
await Promise.all(VERI.iller.map((il) => ilceleriYukle(il.kod)));
const bul = (ad, iller) => ilceAdaylari(ad, iller).map((c) => c.anahtar);

test('973 ilçenin hepsi kendi adıyla (il belirtilince) bulunur', () => {
  let n = 0;
  for (const il of VERI.iller) for (const c of VERI.ilceler[il.kod]) {
    assert.deepEqual(bul(`${c.ad} (${il.ad})`, VERI.iller.map((x) => x.kod)), [c.anahtar]);
    n++;
  }
  assert.equal(n, 973);
});
test('Merkezefendi Merkez sayılmaz; Merkez yazımları tanınır', () => {
  assert.deepEqual(bul('Merkezefendi', ['burdur', 'denizli']), ['denizli/Merkezefendi']);
  for (const ad of ['Merkez', 'MERKEZ', 'Burdur Merkez', 'Merkez ilçe', 'Burdur (merkez)', 'Merkez (Burdur)']) assert.deepEqual(bul(ad, ['burdur', 'denizli']), ['burdur/Merkez'], ad);
});
test('birden çok ilde olan ad tahmin edilmez', async () => {
  assert.equal(bul('Kemer', ['burdur', 'antalya']).length, 2);
  const { durum, uyarilar } = await ayarOku({ il: ['Burdur', 'Antalya'], ilceler: { Kemer: { n: 3 }, 'Kemer (Antalya)': { n: 4 } } });
  assert.deepEqual(durum.ilceler, { 'antalya/Kemer': { n: 4 } });
  assert.match(uyarilar.join(), /Kemer.*birden çok/);
});
test('düzeltilen ilçe adları: eski kayıt yeni ada taşınır', async () => {
  const eski = { 'canakkale/Ayvacik': { n: 1 }, 'nigde/Ulukisla': { n: 2 }, 'erzincan/Ilıç': { n: 3 }, 'antalya/İbradi': { n: 4 }, 'samsun/Ayvacık': { n: 5 } };
  const d = tamamla({ iller: ['canakkale', 'nigde', 'erzincan', 'antalya', 'samsun'], ilceler: eski });
  assert.deepEqual(d.ilceler, { 'canakkale/Ayvacık': { n: 1 }, 'nigde/Ulukışla': { n: 2 }, 'erzincan/İliç': { n: 3 }, 'antalya/İbradı': { n: 4 }, 'samsun/Ayvacık': { n: 5 } });
  const anahtarlar = new Set(Object.values(VERI.ilceler).flat().map((c) => c.anahtar));
  for (const a of Object.keys(d.ilceler)) assert.ok(anahtarlar.has(a), a);
  const geri = await ayarOku(JSON.parse(JSON.stringify(ayarDosyasi(d))));
  assert.deepEqual(geri.durum.ilceler, d.ilceler);
});
test('CSV: Windows-1254, UTF-8 (BOM’lu ve BOM’suz) ve UTF-16 aynı okunur', () => {
  const metin = 'il;ilce;tabaka;n\r\nIğdır;Merkez;Yüksek risk;5\r\nŞırnak;İdil;Düşük ğüşiöç;7\r\n';
  const w1254 = { ğ: 0xf0, Ğ: 0xd0, ı: 0xfd, İ: 0xdd, ş: 0xfe, Ş: 0xde };
  const u16 = Uint8Array.from([0xff, 0xfe, ...[...metin].flatMap((c) => [c.charCodeAt(0) & 255, c.charCodeAt(0) >> 8])]);
  const beklenen = tabloCsvOku(metin);
  assert.equal(beklenen.kayitlar[1].tabaka, 'Düşük ğüşiöç');
  const ekle = new TextEncoder();
  for (const b of [Uint8Array.from([...metin].map((c) => w1254[c] ?? c.charCodeAt(0))), ekle.encode(metin), ekle.encode('\uFEFF' + metin), u16]) assert.deepEqual(tabloCsvOku(csvMetni(b.buffer)), beklenen);
});
test('yeni harita öteki türün verisini korur', () => {
  const d = varsayilan();
  Object.assign(d, { iller: ['burdur'], noktalar: [{ lon: 30, lat: 37, grup: 'x' }] });
  d.tabakalar.push({ ad: 'Özel', renk: '#123456' });
  d.ilceler = { 'burdur/Merkez': { tabaka: 'Özel', n: 3 }, 'il:van': { deger: 12 } };
  const tr = kapsamUygula(structuredClone(d), 'turkiye');
  const yeniTr = otekiTuruKoru(kapsamUygula(varsayilan(), 'turkiye'), tr);
  assert.deepEqual(yeniTr.ilceler, { 'burdur/Merkez': { tabaka: 'Özel', n: 3 } });
  assert.deepEqual(yeniTr.iller, ['burdur']);
  assert.ok(yeniTr.tabakalar.some((t) => t.ad === 'Özel' && t.renk === '#123456'));
  const yeniIlce = otekiTuruKoru(varsayilan(), d);
  assert.deepEqual(yeniIlce.ilceler, { 'il:van': { deger: 12 } });
  assert.deepEqual(yeniIlce.iller, []);
  assert.deepEqual(veriOzeti(d), { sil: '1 il seçimi, 1 ilçenin verisi, 1 örnekleme noktası', koru: '1 ilin verisi' });
  assert.deepEqual(veriOzeti(varsayilan()), { sil: '', koru: '' });
});
