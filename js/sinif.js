// Sayısal koroplet: sınıflandırma (Jenks, eşit sayılı dilim, eşit aralık, elle eşik) ve sıralı/ıraksak paletler.
// Sınıf sınırları b[0] < b[1] < … < b[k]; değer v, b[i] ≤ v < b[i+1] ise i. sınıftadır (son sınıf üstü kapalı).

// ColorBrewer (Cynthia Brewer, Apache 2.0) 9 sınıflık rampalar ve viridis örnekleri; k sınıf için eşit aralıklı seçilir.
export const SAYISAL_PALETLER = {
  'Mavi (sıralı)': { tur: 'sirali', renk: ['#f7fbff', '#deebf7', '#c6dbef', '#9ecae1', '#6baed6', '#4292c6', '#2171b5', '#08519c', '#08306b'] },
  'Yeşil (sıralı)': { tur: 'sirali', renk: ['#f7fcf5', '#e5f5e0', '#c7e9c0', '#a1d99b', '#74c476', '#41ab5d', '#238b45', '#006d2c', '#00441b'] },
  'Kırmızı (sıralı)': { tur: 'sirali', renk: ['#fff5f0', '#fee0d2', '#fcbba1', '#fc9272', '#fb6a4a', '#ef3b2c', '#cb181d', '#a50f15', '#67000d'] },
  'Sarı–turuncu–kırmızı': { tur: 'sirali', renk: ['#ffffcc', '#ffeda0', '#fed976', '#feb24c', '#fd8d3c', '#fc4e2a', '#e31a1c', '#bd0026', '#800026'] },
  'Mor (sıralı)': { tur: 'sirali', renk: ['#fcfbfd', '#efedf5', '#dadaeb', '#bcbddc', '#9e9ac8', '#807dba', '#6a51a3', '#54278f', '#3f007d'] },
  'Gri (sıralı, siyah-beyaz baskı)': { tur: 'sirali', renk: ['#ffffff', '#f0f0f0', '#d9d9d9', '#bdbdbd', '#969696', '#737373', '#525252', '#252525', '#000000'] },
  'Viridis (algısal düzgün)': { tur: 'sirali', renk: ['#fde725', '#b5de2b', '#6ece58', '#35b779', '#1f9e89', '#26828e', '#31688e', '#3e4989', '#482878'] },
  'Kırmızı–mavi (ıraksak)': { tur: 'iraksak', renk: ['#b2182b', '#d6604d', '#f4a582', '#fddbc7', '#f7f7f7', '#d1e5f0', '#92c5de', '#4393c3', '#2166ac'] },
  'Kahve–yeşil (ıraksak)': { tur: 'iraksak', renk: ['#8c510a', '#bf812d', '#dfc27d', '#f6e8c3', '#f5f5f5', '#c7eae5', '#80cdc1', '#35978f', '#01665e'] },
  'Mor–yeşil (ıraksak)': { tur: 'iraksak', renk: ['#762a83', '#9970ab', '#c2a5cf', '#e7d4e8', '#f7f7f7', '#d9f0d3', '#a6dba0', '#5aae61', '#1b7837'] },
};
export const SINIF_YONTEMLERI = { jenks: 'Doğal kırılmalar (Jenks)', quantile: 'Eşit sayılı dilim (quantile)', esit: 'Eşit aralık', esik: 'Elle eşikler' };

// k renk: 9'luk rampadan eşit aralıklı; ıraksakta k tekse orta renk (beyaza yakın) korunur
export function paletRenkleri(ad, k, ters = false) {
  const p = SAYISAL_PALETLER[ad] || SAYISAL_PALETLER['Mavi (sıralı)'];
  const r = p.renk;
  let out;
  if (k <= 1) out = [r[Math.floor(r.length / 2)]];
  else if (p.tur === 'sirali') {
    // en açık ton çoğu kez beyaza çok yakın (boş birimle karışır): rampanın %12'sinden başla
    const bas = k < 7 ? 1 : 0;
    out = Array.from({ length: k }, (_, i) => r[Math.round(bas + (i * (r.length - 1 - bas)) / (k - 1))]);
  } else out = Array.from({ length: k }, (_, i) => r[Math.round((i * (r.length - 1)) / (k - 1))]);
  return ters ? out.reverse() : out;
}

// Fisher–Jenks (dinamik programlama): sınıf içi kareler toplamını en aza indiren k sınıf. n ≤ birkaç bin için yeterince hızlı.
function jenks(sirali, k) {
  const n = sirali.length;
  const mat1 = Array.from({ length: n + 1 }, () => new Float64Array(k + 1));
  const mat2 = Array.from({ length: n + 1 }, () => new Float64Array(k + 1));
  for (let j = 1; j <= k; j++) { mat1[1][j] = 1; for (let i = 2; i <= n; i++) mat2[i][j] = Infinity; }
  for (let l = 2; l <= n; l++) {
    let s1 = 0, s2 = 0, w = 0, v = 0;
    for (let m = 1; m <= l; m++) {
      const i3 = l - m + 1, val = sirali[i3 - 1];
      s2 += val * val; s1 += val; w++;
      v = s2 - (s1 * s1) / w;
      const i4 = i3 - 1;
      if (i4 !== 0) for (let j = 2; j <= k; j++) if (mat2[l][j] >= v + mat2[i4][j - 1]) { mat1[l][j] = i3; mat2[l][j] = v + mat2[i4][j - 1]; }
    }
    mat1[l][1] = 1; mat2[l][1] = v;
  }
  const b = new Array(k + 1);
  b[k] = sirali[n - 1]; b[0] = sirali[0];
  let kk = n;
  for (let j = k; j >= 2; j--) { const id = mat1[kk][j] - 2; b[j - 1] = sirali[id + 1]; kk = mat1[kk][j] - 1; }
  return b;
}

function quantile(sirali, k) {
  const n = sirali.length;
  const b = [sirali[0]];
  // en küçük değer çok yinelenirse (ör. sıfırı bol veri) sınır ona denk gelir ve sınıf kaybolur: bir sonraki değere kaydır
  const sonraki = sirali.find((x) => x > sirali[0]) ?? sirali[0];
  for (let i = 1; i < k; i++) b.push(Math.max(sonraki, sirali[Math.min(n - 1, Math.round((i * n) / k))]));
  b.push(sirali[n - 1]);
  return b;
}

// "Güzel" sayıya yuvarla (eşit aralık için): 1, 2, 2.5, 5 × 10^n adımı
function guzelAdim(ham) {
  const us = Math.pow(10, Math.floor(Math.log10(ham)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * us >= ham) return m * us;
  return 10 * us;
}

const _bellek = new Map();
// degerler: sayı dizisi (birimlerin değerleri). Döner: { sinirlar, renkler, k, uyari }
export function siniflandir(degerler, ay) {
  const vs = degerler.filter(Number.isFinite);
  const anahtar = [ay.yontem, ay.sinif, ay.esikler.join('|'), ay.palet, ay.ters, ay.orta, vs.join(',')].join('#');
  if (_bellek.has(anahtar)) return _bellek.get(anahtar);
  const sirali = [...vs].sort((a, b) => a - b);
  let b, uyari = '', beklenen = 0;
  if (!sirali.length) b = [];
  else if (ay.yontem === 'esik') {
    const ic = ay.esikler.filter((x) => x > sirali[0] && x <= sirali.at(-1)).sort((a, c) => a - c);
    b = [sirali[0], ...ic, sirali.at(-1)];
    if (ic.length < ay.esikler.length) uyari = 'Bazı eşikler değer aralığının dışında kaldı; o sınıflar boş olacağı için atlandı.';
  } else {
    const farkli = new Set(sirali).size;
    const k = Math.max(1, Math.min(ay.sinif, farkli));
    if (k < ay.sinif) uyari = `Yalnız ${farkli} farklı değer var; sınıf sayısı ${k} oldu.`;
    if (ay.yontem !== 'esit') beklenen = k;
    if (ay.yontem === 'quantile') b = quantile(sirali, k);
    else if (ay.yontem === 'esit') {
      const adim = guzelAdim((sirali.at(-1) - sirali[0]) / k || 1);
      const bas = Math.floor(sirali[0] / adim) * adim;
      b = Array.from({ length: k + 1 }, (_, i) => +(bas + i * adim).toPrecision(12));
      while (b.length > 2 && b.at(-2) >= sirali.at(-1)) b.pop();
      if (b.at(-1) < sirali.at(-1)) b.push(+(b.at(-1) + adim).toPrecision(12));
      if (b.length - 1 !== k && !uyari) uyari = `Eşit aralıkta yuvarlak sınırlar için sınıf sayısı ${b.length - 1} oldu.`;
    } else b = k > 1 ? jenks(sirali, k) : [sirali[0], sirali.at(-1)];
  }
  // ıraksak palette orta nokta bir sınıf sınırı olur: altı ve üstü aynı sınıfa düşmez
  if (sirali.length && Number.isFinite(ay.orta) && ay.orta > sirali[0] && ay.orta < sirali.at(-1) && !b.includes(ay.orta)) {
    b = [...b, ay.orta].sort((x, y) => x - y);
  }
  // Yinelenen sınırlar elenir. Son sınır kalır: en üst sınıf tek bir değerden oluşuyorsa (tek aykırı il, 0/1 verisi)
  // alt ve üst sınırı eşittir; elenirse o birimler bir alttaki sınıfın rengini alır.
  b = b.filter((x, i) => i === 0 || x > b[i - 1] || (i === b.length - 1 && i > 1));
  if (b.length === 1) b = [b[0], b[0]];
  const k = Math.max(0, b.length - 1);
  if (k && k < beklenen) uyari = `Aynı değeri taşıyan birimler bölünemediği için ${ay.sinif} yerine ${k} sınıf oluştu.`;
  let renkler = paletRenkleri(ay.palet, k, ay.ters);
  // ıraksak palet + orta nokta: orta noktanın altındaki sınıflar bir uçtan, üstündekiler öbür uçtan renk alır
  // (sınıf sayıları eşit olmasa da açık tonlar orta noktaya bitişik kalır)
  const pal = SAYISAL_PALETLER[ay.palet];
  const oi = Number.isFinite(ay.orta) ? b.indexOf(ay.orta) : -1;
  if (pal?.tur === 'iraksak' && oi > 0 && oi < b.length - 1) {
    const r = ay.ters ? [...pal.renk].reverse() : pal.renk, m = (r.length - 1) / 2;
    const yari = (n, ic, dis) => Array.from({ length: n }, (_, i) => r[Math.round(n === 1 ? (ic + dis) / 2 : dis + ((ic - dis) * i) / (n - 1))]);
    renkler = [...yari(oi, m - 1, 0), ...yari(k - oi, m + 1, r.length - 1).reverse()];
  }
  const sonuc = { sinirlar: b, renkler, k, uyari, n: sirali.length };
  if (_bellek.size > 50) _bellek.clear();
  _bellek.set(anahtar, sonuc);
  return sonuc;
}

export function sinifBul(v, sinirlar) {
  if (!Number.isFinite(v) || sinirlar.length < 2) return -1;
  for (let i = 1; i < sinirlar.length - 1; i++) if (v < sinirlar[i]) return i - 1;
  return sinirlar.length - 2;
}

// Lejant etiketi: "a – b" (ondalık sayısı kullanıcıdan ya da sınırlardan), Türkçede ondalık virgül.
// En üst sınıf tek değerse etiketi o değerdir; bir alttaki sınıf o değeri içermediği için "a – <b" yazılır.
export function sinifEtiketleri(sinirlar, ondalik, ayirici = ',', birim = '') {
  let od = ondalik;
  if (od === null || od === undefined || od === '') {
    od = 0;
    for (const x of sinirlar) { const s = String(+x.toPrecision(6)); const i = s.indexOf('.'); if (i >= 0) od = Math.max(od, Math.min(3, s.length - i - 1)); }
  }
  const f = (x) => x.toFixed(od).replace('.', ayirici).replace(/^-/, '−');
  const out = [];
  const son = sinirlar.length - 2, tek = sinirlar[son] === sinirlar[son + 1];
  for (let i = 0; i <= son; i++) {
    const aralik = tek && i === son ? f(sinirlar[i]) : `${f(sinirlar[i])} – ${tek && i === son - 1 ? '<' : ''}${f(sinirlar[i + 1])}`;
    out.push(aralik + (birim ? ' ' + birim : ''));
  }
  return out;
}
