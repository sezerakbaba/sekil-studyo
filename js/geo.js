// Coğrafi yardımcılar: eşdikdörtgen izdüşüm (enlem ortası kosinüslü, harita.py ile aynı), SVG yolu, nokta-çokgen testi.

const RAD = Math.PI / 180;

export function birlesikKutu(kutular) {
  if (!kutular.length) return null;
  return kutular.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
}

// kutu: [batı, güney, doğu, kuzey]; cerceve: {x,y,w,h}; pay: kenar payı oranı; ofset: [boylam, enlem] kaydırma
export function izdusum(kutu, cerceve, pay = 0.06, ofset = [0, 0]) {
  const [x0, y0, x1, y1] = kutu;
  const lat0 = (y0 + y1) / 2;
  const c = Math.cos(lat0 * RAD);
  const dx = (x1 - x0) * (1 + 2 * pay);
  const dy = (y1 - y0) * (1 + 2 * pay);
  const k = Math.min(cerceve.w / (dx * c), cerceve.h / dy);
  const cx = (x0 + x1) / 2 + ofset[0];
  const cy = (y0 + y1) / 2 + ofset[1];
  const ox = cerceve.x + cerceve.w / 2;
  const oy = cerceve.y + cerceve.h / 2;
  const f = (lon, lat) => [ox + (lon - cx) * c * k, oy - (lat - cy) * k];
  f.ters = (x, y) => [cx + (x - ox) / (c * k), cy - (y - oy) / k];
  f.k = k;
  f.c = c;
  f.lat0 = lat0;
  const a = f.ters(cerceve.x, cerceve.y + cerceve.h);
  const b = f.ters(cerceve.x + cerceve.w, cerceve.y);
  f.gorunum = [a[0], a[1], b[0], b[1]];
  f.kmPx = k / 111.32; // 1 km kaç piksel (enlem yönünde; eşdikdörtgende boylamda da aynı ölçek)
  return f;
}

// Yerleşik oranlı yükseklik: çerçeve genişliği w iken kutuyu bozmadan sığdıran yükseklik
export function oranliYukseklik(kutu, w, pay = 0.06) {
  const c = Math.cos(((kutu[1] + kutu[3]) / 2) * RAD);
  return w * ((kutu[3] - kutu[1]) / ((kutu[2] - kutu[0]) * c));
}

// Çokgen listesi -> SVG yolu. Aynı pikseldeki ardışık noktalar atlanır (dosya küçük kalsın).
export function yol(poligonlar, f, basamak = 2) {
  const esik = basamak >= 2 ? 0.15 : 0.4;
  let s = '';
  for (const poly of poligonlar) {
    for (const ring of poly) {
      let px = null, py = null, n = 0, parca = '';
      for (let i = 0; i < ring.length; i++) {
        const [x, y] = f(ring[i][0], ring[i][1]);
        if (px !== null && Math.abs(x - px) < esik && Math.abs(y - py) < esik && i < ring.length - 1) continue;
        parca += (n ? 'L' : 'M') + x.toFixed(basamak) + ' ' + y.toFixed(basamak);
        px = x; py = y; n++;
      }
      if (n >= 3) s += parca + 'Z';
    }
  }
  return s;
}

function halkaIcinde(lon, lat, ring) {
  let ic = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) ic = !ic;
  }
  return ic;
}

export function cokgenIcinde(lon, lat, poligonlar) {
  for (const poly of poligonlar) {
    if (!halkaIcinde(lon, lat, poly[0])) continue;
    let delik = false;
    for (let h = 1; h < poly.length; h++) if (halkaIcinde(lon, lat, poly[h])) { delik = true; break; }
    if (!delik) return true;
  }
  return false;
}

export function cokgenKutusu(poligonlar) {
  let a = [Infinity, Infinity, -Infinity, -Infinity];
  for (const poly of poligonlar) for (const [x, y] of poly[0]) {
    if (x < a[0]) a[0] = x; if (y < a[1]) a[1] = y; if (x > a[2]) a[2] = x; if (y > a[3]) a[3] = y;
  }
  return a;
}

export function kutularKesisir(a, b) {
  return a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
}

// Halkayı dikdörtgene kırp (Sutherland–Hodgman); piksel koordinatında çalışır.
export function dikdortgeneKirp(ring, x0, y0, x1, y1) {
  const kenarlar = [
    (p) => p[0] >= x0, (p) => p[0] <= x1, (p) => p[1] >= y0, (p) => p[1] <= y1,
  ];
  const kes = [
    (a, b) => [x0, a[1] + ((b[1] - a[1]) * (x0 - a[0])) / (b[0] - a[0])],
    (a, b) => [x1, a[1] + ((b[1] - a[1]) * (x1 - a[0])) / (b[0] - a[0])],
    (a, b) => [a[0] + ((b[0] - a[0]) * (y0 - a[1])) / (b[1] - a[1]), y0],
    (a, b) => [a[0] + ((b[0] - a[0]) * (y1 - a[1])) / (b[1] - a[1]), y1],
  ];
  let out = ring;
  for (let e = 0; e < 4 && out.length; e++) {
    const giris = out;
    out = [];
    for (let i = 0; i < giris.length; i++) {
      const a = giris[(i + giris.length - 1) % giris.length], b = giris[i];
      const ai = kenarlar[e](a), bi = kenarlar[e](b);
      if (bi) { if (!ai) out.push(kes[e](a, b)); out.push(b); }
      else if (ai) out.push(kes[e](a, b));
    }
  }
  return out;
}

// Çokgen alanı ve ağırlık merkezi (piksel)
export function alanMerkez(ring) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const k = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
    a += k; cx += (ring[j][0] + ring[i][0]) * k; cy += (ring[j][1] + ring[i][1]) * k;
  }
  a /= 2;
  return a ? { alan: Math.abs(a), x: cx / (6 * a), y: cy / (6 * a) } : { alan: 0, x: 0, y: 0 };
}

// Derece -> 30°30′ D (Türkçe) ya da 30°30′ E (İngilizce) biçimi
export function dms(deger, eksen, dil = 'tr') {
  const [d0, b0, k0, g0] = dil === 'en' ? ['E', 'W', 'N', 'S'] : ['D', 'B', 'K', 'G'];
  const yon = eksen === 'lon' ? (deger >= 0 ? d0 : b0) : (deger >= 0 ? k0 : g0);
  const v = Math.abs(deger);
  let d = Math.floor(v + 1e-9);
  let m = Math.round((v - d) * 60);
  if (m === 60) { d++; m = 0; }
  return m ? `${d}°${String(m).padStart(2, '0')}′ ${yon}` : `${d}° ${yon}`;
}

export function guzelAdim(aralik, hedef = 4) {
  const adimlar = [1 / 12, 1 / 6, 0.25, 0.5, 1, 2, 5];
  for (const a of adimlar) if (aralik / a <= hedef + 1) return a;
  return 5;
}
