// Örnekleme noktası CSV'si: ayırıcıyı ve sütunları kendisi bulur. Dosya yalnızca tarayıcıda okunur.
import { ascii } from './veri.js?v=9c1b72e1c8';

// Dosyanın baytlarını metne çevirir. Türkçe Excel'in "CSV olarak kaydet"i çoğu zaman Windows-1254 yazar; UTF-8 sayılırsa
// ş, ğ, ı, İ bozulur. Geçerli UTF-8 değilse Windows-1254, UTF-16 imzası (Excel "Unicode metin") varsa UTF-16 okunur.
export function csvMetni(tampon) {
  const b = new Uint8Array(tampon);
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1254').decode(b); }
}

// Her alan için önce güçlü, sonra zayıf adlar denenir; bir sütun yalnızca bir alana atanır.
// "n" (örnek sayısı) ve "e" bilerek yok: sayım sütunu enlem sanılmasın.
const DESEN = {
  lon: [/^(lon|lng|long|longitude|boylam|dogu|east|easting_dd|boylam_dd|longitude_dd)$/, /^(x|lon_dd|lng_dd)$/],
  lat: [/^(lat|latitude|enlem|kuzey|north|enlem_dd|latitude_dd)$/, /^(y|lat_dd)$/],
  grup: [/^(grup|group|tabaka|kategori|sinif|tur|turu|tip|type)$/],
  ad: [/^(ad|adi|name|numune|numune no|ornek|ornek no|ornek adi|nokta|etiket|label|kod|id|no)$/],
};

// "Latitude (DD)", "Enlem [°]" gibi birimli başlıkları sadeleştir
const baslikSade = (s) => ascii(s).replace(/[([].*?[)\]]/g, '').replace(/[°º]/g, '').replace(/\s+/g, ' ').trim();

function satirBol(satir, ayirici) {
  const out = [];
  let cur = '', tirnak = false;
  for (let i = 0; i < satir.length; i++) {
    const ch = satir[i];
    // tırnak yalnızca alan başında açılır: 37°43'12"N gibi saniye işaretleri alanı bozmasın
    if (ch === '"' && (tirnak || cur.trim() === '')) { if (tirnak && satir[i + 1] === '"') { cur += '"'; i++; } else tirnak = !tirnak; }
    else if (ch === ayirici && !tirnak) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

// Ondalık derece ya da derece-dakika-saniye: 37.72 | 37,72 | 37°43'12"N | 37 43 12 | 37°43.2' K
export function koordinatOku(s) {
  if (s === undefined || s === null) return NaN;
  let t = String(s).trim();
  if (t === '') return NaN;
  const yon = /[SWGB]\s*$/i.test(t) && !/^[-+]?\d+([.,]\d+)?$/.test(t) ? -1 : 1;
  const ondalik = t.replace(',', '.');
  if (/^[-+]?\d+(\.\d+)?$/.test(ondalik)) return Number(ondalik);
  const sayilar = t.replace(/(\d),(\d)/g, '$1.$2').match(/-?\d+(\.\d+)?/g);
  if (!sayilar || sayilar.length > 3 || !/[°º'′"″\s]|[NSEWKGDB]$/i.test(t)) return NaN;
  const [d, m = 0, sn = 0] = sayilar.map(Number);
  if (m >= 60 || sn >= 60) return NaN;
  const isaret = d < 0 || /^\s*-/.test(t) ? -1 : 1;
  return isaret * yon * (Math.abs(d) + m / 60 + sn / 3600);
}

export function noktaCsvOku(metin) {
  const satirlar = metin.replace(/^﻿/, '').split(/\r?\n/).filter((s) => s.trim());
  if (satirlar.length < 2) throw new Error('Dosyada başlık satırı ve en az bir veri satırı olmalı.');
  const ilk = satirlar[0];
  const ayirici = [';', '\t', ','].reduce((a, b) => (ilk.split(b).length > ilk.split(a).length ? b : a));
  const baslik = satirBol(ilk, ayirici).map(baslikSade);
  const sutun = {};
  const kullanilan = new Set();
  for (const [k, desenler] of Object.entries(DESEN)) {
    for (const re of desenler) {
      const i = baslik.findIndex((b, j) => !kullanilan.has(j) && re.test(b));
      if (i >= 0) { sutun[k] = i; kullanilan.add(i); break; }
    }
  }
  if (sutun.lon === undefined || sutun.lat === undefined) {
    throw new Error(`Boylam/enlem sütunu bulunamadı. Başlıklar: ${baslik.join(', ')}. "boylam" ve "enlem" (ya da lon/lat) adlarını kullanın.`);
  }
  const noktalar = [], hatalar = [];
  let takas = 0, utm = 0;
  for (let i = 1; i < satirlar.length; i++) {
    const h = satirBol(satirlar[i], ayirici);
    let lon = koordinatOku(h[sutun.lon]), lat = koordinatOku(h[sutun.lat]);
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) { hatalar.push(i + 1); continue; }
    // metre cinsinden (UTM vb.) değerler derece değildir: nokta eklenmez
    if (Math.abs(lon) > 180 || Math.abs(lat) > 90) { utm++; hatalar.push(i + 1); continue; }
    // Türkiye'de enlem 35–43, boylam 25–45: yer değiştirmişse düzelt
    if (lat > 25 && lat < 45.5 && lon > 35 && lon < 43 && !(lon > 25 && lon < 45.5 && lat > 35 && lat < 43)) { [lon, lat] = [lat, lon]; takas++; }
    const p = { lon: +lon.toFixed(6), lat: +lat.toFixed(6) };
    if (sutun.grup !== undefined && h[sutun.grup]) p.grup = h[sutun.grup];
    if (sutun.ad !== undefined && h[sutun.ad]) p.ad = h[sutun.ad];
    noktalar.push(p);
  }
  const disarda = noktalar.filter((p) => p.lon < 25 || p.lon > 45.5 || p.lat < 35 || p.lat > 42.5).length;
  return { noktalar, hatalar, takas, utm, disarda, sutunlar: Object.keys(sutun) };
}

// İl/ilçe tablosu: her satır bir birim (il ya da ilçe), tabakası ve örnek sayısı.
// Türkiye haritasında "il" sütunu, çalışma alanı haritasında "ilçe" (ve ayırt etmek için "il") sütunu kullanılır.
const TABLO_DESEN = {
  ilce: [/^(ilce|ilce adi|district|ilce_adi)$/],
  il: [/^(il|il adi|province|il_adi|sehir|city)$/],
  ad: [/^(ad|adi|name|birim|yer)$/],
  tabaka: [/^(tabaka|grup|group|sinif|class|kategori|category|stratum|strata|risk|risk grubu)$/],
  deger: [/^(deger|value|oran|orani|yuzde|percent|prevalans|seroprevalans|prevalence|rate|ratio|deger \(%\))$/],
  n: [/^(n|sayi|ornek sayisi|ornek_sayisi|ornek|adet|count|numune sayisi)$/],
};
export function tabloCsvOku(metin) {
  const satirlar = metin.replace(/^\uFEFF/, '').split(/\r?\n/).filter((s) => s.trim());
  if (satirlar.length < 2) throw new Error('Dosyada başlık satırı ve en az bir veri satırı olmalı.');
  const ilk = satirlar[0];
  const ayirici = [';', '\t', ','].reduce((a, b) => (ilk.split(b).length > ilk.split(a).length ? b : a));
  const baslik = satirBol(ilk, ayirici).map(baslikSade);
  const sutun = {};
  const kullanilan = new Set();
  for (const [k, desenler] of Object.entries(TABLO_DESEN)) {
    for (const re of desenler) {
      const i = baslik.findIndex((b, j) => !kullanilan.has(j) && re.test(b));
      if (i >= 0) { sutun[k] = i; kullanilan.add(i); break; }
    }
  }
  if (sutun.il === undefined && sutun.ilce === undefined && sutun.ad === undefined) {
    throw new Error(`İl ya da ilçe sütunu bulunamadı. Başlıklar: ${baslik.join(', ')}. "il" (ve gerekiyorsa "ilce"), "tabaka", "n" adlarını kullanın.`);
  }
  if (sutun.tabaka === undefined && sutun.n === undefined && sutun.deger === undefined) throw new Error('"tabaka", "deger" ya da "n" sütunu bulunamadı.');
  const kayitlar = [], hatalar = [];
  for (let i = 1; i < satirlar.length; i++) {
    const h = satirBol(satirlar[i], ayirici);
    const al = (k) => (sutun[k] !== undefined ? (h[sutun[k]] || '').trim() : '');
    const k = { il: al('il'), ilce: al('ilce') || al('ad'), tabaka: al('tabaka') };
    const nHam = al('n').replace(',', '.');
    if (nHam !== '') {
      const n = Number(nHam);
      if (!Number.isFinite(n) || n < 0) { hatalar.push(i + 1); continue; }
      k.n = n;
    }
    const dHam = al('deger').replace(/\s|%/g, '').replace(',', '.');
    if (dHam !== '') {
      const v = Number(dHam);
      if (!Number.isFinite(v)) { hatalar.push(i + 1); continue; }
      k.deger = v;
    }
    if (!k.il && !k.ilce) continue;
    if (!k.tabaka && k.n === undefined && k.deger === undefined) continue;   // boş satır (şablondan kalan)
    kayitlar.push(k);
  }
  return { kayitlar, hatalar, sutunlar: Object.keys(sutun) };
}

// Excel (Türkçe) için ; ayırıcılı, BOM'lu CSV
export function csvYaz(basliklar, satirlar) {
  const alan = (v) => { const s = v === undefined || v === null ? '' : String(v); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return '\uFEFF' + [basliklar, ...satirlar].map((r) => r.map(alan).join(';')).join('\r\n') + '\r\n';
}
