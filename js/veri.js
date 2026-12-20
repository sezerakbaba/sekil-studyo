// Sınır verisini yükler ve ad eşleştirir.
import { cokgenKutusu } from './geo.js';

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

export function ilBul(ad) {
  const a = ascii(ad);
  return VERI.iller.find((il) => ascii(il.ad) === a || il.kod === a) || null;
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
