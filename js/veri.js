// Sınır verisini yükler ve ad eşleştirir.
import { cokgenKutusu } from './geo.js?v=983a5d6d0f';

export const VERI = { iller: [], ulke: null, ilKod: {}, ilceler: {}, dunya: null };

export function ascii(s) {
  return String(s ?? '')
    .replace(/ı/g, 'i').replace(/İ/g, 'i')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().trim();
}

export async function illeriYukle() {
  const r = await fetch('veri/iller.json');
  if (!r.ok) throw new Error('iller.json okunamadı');
  const d = await r.json();
  VERI.iller = d.iller;
  VERI.ulke = d.ulke;
  for (const il of d.iller) VERI.ilKod[il.kod] = il;
  try {
    const w = await (await fetch('veri/dunya.json')).json();
    for (const u of w.d50) u.kutu = cokgenKutusu(u.g);
    VERI.dunya = w;
  } catch { VERI.dunya = null; /* dünya verisi yoksa büyüteç düzeni ve komşu ülkeler çizilmez */ }
}

export async function ilceleriYukle(kod) {
  if (VERI.ilceler[kod]) return VERI.ilceler[kod];
  const r = await fetch(`veri/il/${kod}.json`);
  if (!r.ok) throw new Error(`${kod}.json okunamadı`);
  const d = await r.json();
  for (const c of d.ilceler) {
    c.kod = kod;
    c.anahtar = `${kod}/${c.ad}`;
    c.kutu = cokgenKutusu(c.g);
  }
  VERI.ilceler[kod] = d.ilceler;
  return d.ilceler;
}

// tablolarda sık görülen kısa ya da eski il adları
const IL_TAKMA = { afyon: 'afyonkarahisar', maras: 'kahramanmaras', 'k.maras': 'kahramanmaras', 'k. maras': 'kahramanmaras', urfa: 'sanliurfa', 's.urfa': 'sanliurfa', antep: 'gaziantep', icel: 'mersin' };
export function ilBul(ad) {
  let a = ascii(ad).replace(/\s+(ili|il)$/, '');
  if (IL_TAKMA[a]) a = IL_TAKMA[a];
  const sade = (x) => x.replace(/[^a-z0-9]/g, '');
  return VERI.iller.find((il) => ascii(il.ad) === a || il.kod === a || sade(ascii(il.ad)) === sade(a)) || null;
}

// harita.py ayarındaki ilçe adını seçili illerin ilçeleriyle eşleştir
export function ilceBul(ad, kodlar) {
  let a = ascii(ad);
  let ilKisit = null;
  const m = a.match(/^(.*)\(([^)]*)\)\s*$/);
  if (m) {
    const parantez = m[2].trim();
    const il = ilBul(parantez);
    if (il) { ilKisit = il.kod; a = m[1].trim(); }
    else if (parantez.includes('merkez')) a = 'merkez';
  }
  if (a.includes('merkez')) a = 'merkez';
  for (const kod of kodlar) {
    if (ilKisit && kod !== ilKisit) continue;
    const c = (VERI.ilceler[kod] || []).find((x) => ascii(x.ad) === a || ascii(x.orj) === a);
    if (c) return c;
  }
  return null;
}

export function seciliIlceler(kodlar) {
  return kodlar.flatMap((k) => VERI.ilceler[k] || []);
}

// ---------- harita türü ----------
// kapsam 'ilce': seçili illerin ilçeleri boyanır (çalışma alanı haritası).
// kapsam 'turkiye': Türkiye'nin tamamı, birim il; il verisi d.ilceler içinde 'il:<kod>' anahtarıyla tutulur
// (ilçe anahtarları '<kod>/<ad>' biçiminde olduğundan karışmaz; iki türün verisi yan yana saklanır).
export const IL_ONEK = 'il:';
export const turkiyeMi = (d) => d.kapsam === 'turkiye';
let _ilBirim = null;
export function ilBirimleri() {
  if (!_ilBirim || _ilBirim.length !== VERI.iller.length) {
    _ilBirim = VERI.iller.map((il) => ({ ad: il.ad, kod: il.kod, anahtar: IL_ONEK + il.kod, g: il.g, p: il.p, kutu: il.bbox, il: true }));
  }
  return _ilBirim;
}
// haritada boyanan birimler: ilçeler ya da (Türkiye haritasında) iller
export function birimler(d) {
  return turkiyeMi(d) ? ilBirimleri() : seciliIlceler(d.iller);
}
// haritanın kapsadığı iller
export function etkinIller(d) {
  return turkiyeMi(d) ? VERI.iller.map((il) => il.kod) : d.iller;
}
// d.ilceler'deki bir anahtar şu anki harita türüne mi ait?
export const birimAnahtariMi = (d, a) => (turkiyeMi(d) ? a.startsWith(IL_ONEK) : !a.startsWith(IL_ONEK));
