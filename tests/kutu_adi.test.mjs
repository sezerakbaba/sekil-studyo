import test from 'node:test';
import assert from 'node:assert/strict';
import { modul } from './yardimci.mjs';
const { illeriYukle, ilceleriYukle } = await modul('veri');
const { varsayilan, tamamla } = await modul('durum');
const { ciz } = await modul('ciz');
await illeriYukle();

const DUZENLER = ['buyutec_dikey', 'buyutec_yatay', 'buyutec_tr_dikey', 'buyutec_tr_yatay'];
// kapsam kutusu adları: vurgu renginde kalın yazılar
const adlar = (svg) => [...svg.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)" font-size="[\d.]+" text-anchor="middle" font-weight="bold" fill="#b2182b">([^<]+)</g)].map((m) => ({ x: +m[1], y: +m[2], ad: m[3] }));

test('kutu adları doğru panelde yazılır ve kapatılabilir', async () => {
  for (const iller of [['burdur'], ['burdur', 'isparta'], ['edirne', 'hakkari'], ['hatay'], ['sinop']]) {
    for (const k of iller) await ilceleriYukle(k);
    for (const duzen of DUZENLER) for (const gen of [8.5, 16.5]) {
      const d = varsayilan();
      Object.assign(d, { iller, duzen }); d.boyut.gen = gen;
      const c = ciz(d), bul = adlar(c.svg), { a, b } = c.L.paneller, not = `${iller} ${duzen} ${gen}`;
      const icinde = (p, P) => p.x > P.x && p.x < P.x + P.w && p.y > P.y && p.y < P.y + P.h;
      const dunya = a ? bul.filter((p) => icinde(p, a)) : [], tr = bul.filter((p) => icinde(p, b));
      assert.deepEqual(dunya.map((p) => p.ad), a ? ['Türkiye'] : [], not);
      assert.equal(tr.length + dunya.length, bul.length, not);
      assert.equal(tr.map((p) => p.ad).join(' ').split(/,? /).filter(Boolean).length, iller.length, not);
      d.ogeler.kutu_adlari = false;
      assert.equal(adlar(ciz(d).svg).length, 0, not);
    }
  }
});
test('eski kayıtlarda seçenek açık gelir, kapalı seçim korunur', () => {
  assert.equal(tamamla({ ogeler: { olcek: true } }).ogeler.kutu_adlari, true);
  assert.equal(tamamla({ ogeler: { kutu_adlari: false } }).ogeler.kutu_adlari, false);
});
