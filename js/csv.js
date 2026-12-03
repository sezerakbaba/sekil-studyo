// Örnekleme noktası CSV'si: ayırıcıyı ve sütunları kendisi bulur. Dosya yalnızca tarayıcıda okunur.
import { ascii } from './veri.js';

const DESEN = {
  lon: /^(lon|lng|long|longitude|boylam|x|dogu|e|east|boylam \(x\))$/,
  lat: /^(lat|latitude|enlem|y|kuzey|n|north|enlem \(y\))$/,
  grup: /^(grup|group|tabaka|tur|kategori|sinif|tip|type|turu)$/,
  ad: /^(ad|adi|name|kod|id|no|numune|numune no|ornek|ornek no|nokta|etiket|label)$/,
};

function satirBol(satir, ayirici) {
  const out = [];
  let cur = '', tirnak = false;
  for (let i = 0; i < satir.length; i++) {
    const ch = satir[i];
    if (ch === '"') { if (tirnak && satir[i + 1] === '"') { cur += '"'; i++; } else tirnak = !tirnak; }
    else if (ch === ayirici && !tirnak) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

function sayi(s) {
  if (s === undefined || s === null) return NaN;
  const t = String(s).trim().replace(/\s/g, '').replace(',', '.');
  return t === '' ? NaN : Number(t);
}

export function noktaCsvOku(metin) {
  const satirlar = metin.replace(/^﻿/, '').split(/\r?\n/).filter((s) => s.trim());
  if (satirlar.length < 2) throw new Error('Dosyada başlık satırı ve en az bir veri satırı olmalı.');
  const ilk = satirlar[0];
  const ayirici = [';', '\t', ','].reduce((a, b) => (ilk.split(b).length > ilk.split(a).length ? b : a));
  const baslik = satirBol(ilk, ayirici).map((s) => ascii(s));
  const sutun = {};
  for (const [k, re] of Object.entries(DESEN)) {
    const i = baslik.findIndex((b) => re.test(b));
    if (i >= 0) sutun[k] = i;
  }
  if (sutun.lon === undefined || sutun.lat === undefined) {
    throw new Error(`Boylam/enlem sütunu bulunamadı. Başlıklar: ${baslik.join(', ')}. "boylam" ve "enlem" (ya da lon/lat) adlarını kullanın.`);
  }
  const noktalar = [], hatalar = [];
  let takas = 0;
  for (let i = 1; i < satirlar.length; i++) {
    const h = satirBol(satirlar[i], ayirici);
    let lon = sayi(h[sutun.lon]), lat = sayi(h[sutun.lat]);
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) { hatalar.push(i + 1); continue; }
    // Türkiye'de enlem 35–43, boylam 25–45: yer değiştirmişse düzelt
    if (lat > 25 && lat < 45.5 && lon > 35 && lon < 43 && !(lon > 25 && lon < 45.5 && lat > 35 && lat < 43)) { [lon, lat] = [lat, lon]; takas++; }
    const p = { lon: +lon.toFixed(6), lat: +lat.toFixed(6) };
    if (sutun.grup !== undefined && h[sutun.grup]) p.grup = h[sutun.grup];
    if (sutun.ad !== undefined && h[sutun.ad]) p.ad = h[sutun.ad];
    noktalar.push(p);
  }
  const disarda = noktalar.filter((p) => p.lon < 25 || p.lon > 45.5 || p.lat < 35 || p.lat > 42.5).length;
  return { noktalar, hatalar, takas, disarda, sutunlar: Object.keys(sutun) };
}
