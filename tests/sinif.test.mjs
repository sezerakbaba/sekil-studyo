import test from 'node:test';
import assert from 'node:assert/strict';
import { modul } from './yardimci.mjs';
const { siniflandir, sinifBul, sinifEtiketleri, SAYISAL_PALETLER } = await modul('sinif');

const ay = (o = {}) => ({ yontem: 'jenks', sinif: 5, esikler: [], palet: 'Mavi (sıralı)', ters: false, orta: null, ...o });
const renk = (s, v) => s.renkler[sinifBul(v, s.sinirlar)];

test('0/1 verisinde iki değer iki ayrı renk alır', () => {
  for (const yontem of ['jenks', 'quantile']) {
    const s = siniflandir([...Array(60).fill(0), ...Array(21).fill(1)], ay({ yontem }));
    assert.equal(s.k, 2, yontem);
    assert.notEqual(renk(s, 0), renk(s, 1), yontem);
  }
});
test('tek aykırı en büyük değer kendi sınıfında kalır', () => {
  const s = siniflandir([1, 1, 5, 5, 9, 9], ay({ sinif: 3 }));
  assert.equal(new Set([1, 5, 9].map((v) => renk(s, v))).size, 3);
  const n = siniflandir([90, 210, 300, 420, 800, 1100, 1900, 2300, 5803, 15656], ay());
  assert.equal(n.k, 5);
  assert.notEqual(renk(n, 5803), renk(n, 15656));
});
test('Jenks, kaba kuvvetle bulunan en iyi bölünme kadar iyidir', () => {
  const sse = (g) => { const m = g.reduce((a, b) => a + b, 0) / g.length; return g.reduce((a, b) => a + (b - m) ** 2, 0); };
  const enIyi = (v, k) => k === 1 ? sse(v) : Math.min(...Array.from({ length: v.length - k + 1 }, (_, i) => sse(v.slice(0, i + 1)) + enIyi(v.slice(i + 1), k - 1)));
  let t = 7; const rnd = () => (t = (t * 16807) % 2147483647) / 2147483647;
  for (let d = 0; d < 200; d++) {
    const v = [...new Set(Array.from({ length: 9 }, () => Math.round(Math.exp(rnd() * 5) * 10) / 10))].sort((a, b) => a - b);
    const k = 2 + (d % 4), s = siniflandir(v, ay({ sinif: k }));
    const g = Array.from({ length: s.k }, () => []);
    for (const x of v) g[sinifBul(x, s.sinirlar)].push(x);
    assert.equal(s.k, k, JSON.stringify(v));
    assert.ok(g.every((x) => x.length), JSON.stringify(v));
    assert.ok(g.reduce((a, x) => a + sse(x), 0) <= enIyi(v, k) + 1e-6, JSON.stringify(v));
  }
});
test('en büyük değere eşit elle eşik atılmaz', () => {
  const s = siniflandir([2, 8, 15, 20], ay({ yontem: 'esik', esikler: [10, 20] }));
  assert.equal(s.k, 3);
  assert.equal(s.uyari, '');
  assert.notEqual(renk(s, 15), renk(s, 20));
});
test('istenenden az sınıf oluşursa uyarı çıkar', () => {
  const s = siniflandir([...Array(40).fill(0), 1, 2, 3, 4, 5, 6], ay({ yontem: 'quantile' }));
  assert.ok(s.k < 5);
  assert.match(s.uyari, new RegExp(`${s.k} sınıf`));
});
test('etiketler tek değerli üst sınıfı açık yazar', () => {
  assert.deepEqual(sinifEtiketleri([0, 1, 1], 0), ['0 – <1', '1']);
  assert.deepEqual(sinifEtiketleri([0, 10, 20], 0, ',', '%'), ['0 – 10 %', '10 – 20 %']);
  assert.deepEqual(sinifEtiketleri([5, 5], null), ['5']);
});
test('boş, sabit ve tek değerli veri çökmez; her sınıfın bir rengi olur', () => {
  for (const yontem of ['jenks', 'quantile', 'esit', 'esik']) for (const palet of Object.keys(SAYISAL_PALETLER)) for (const v of [[], [5], [5, 5, 5], [-3, 0, 4, 4]]) {
    const s = siniflandir(v, ay({ yontem, palet, esikler: [0, 4], orta: 0 }));
    if (v.length) assert.equal(s.renkler.filter(Boolean).length, s.k);
    for (const x of v) assert.ok(renk(s, x));
  }
});
