// Haritayı SVG metni olarak çizer. Aynı fonksiyon ekranda (ui=true: tıklanır/sürüklenir öğeler) ve
// dışa aktarmada (ui=false: temiz SVG) kullanılır.
import { VERI, birimler, turkiyeMi } from './veri.js?v=aa6f4bee0e';
import { siniflandir, sinifBul, sinifEtiketleri } from './sinif.js?v=aa6f4bee0e';
import { ARIMO } from './fontlar.js?v=aa6f4bee0e';
import { izdusum, yol, birlesikKutu, oranliYukseklik, kutularKesisir, dms, guzelAdim, dikdortgeneKirp, alanMerkez, cokgenIcinde } from './geo.js?v=aa6f4bee0e';

export const PT = 4 / 3;          // 1 pt = 4/3 px (96 dpi)
export const CM = 96 / 2.54;      // 1 cm kaç px
// Yazı tipi: Arimo (Arial ile aynı ölçülerde, OFL). Gömülünce şekil her bilgisayarda/her çıktıda aynı görünür;
// gömülmezse sistemdeki Arial kullanılır (Illustrator/Word'de yazı tipi uyarısı çıkmasın isteyenler için).
const FONT_GOMULU = 'Arimo, Arial, Helvetica, sans-serif';
const FONT_SISTEM = 'Arial, Helvetica, sans-serif';
const fontUrl = (y) => `url(data:font/woff2;base64,${y.veri}) format('woff2')`;
const FONT_CSS = ARIMO.map((y) => `@font-face{font-family:Arimo;font-weight:${y.agirlik};font-style:${y.stil};src:${fontUrl(y)}}`).join('');
// sayfaya da yükle: ekrandaki önizleme ve metin ölçümü dışa aktarılanla aynı yazı tipini kullansın
if (typeof document !== 'undefined' && typeof FontFace !== 'undefined') {
  for (const y of ARIMO) {
    const ff = new FontFace('Arimo', fontUrl(y), { weight: String(y.agirlik), style: y.stil });
    document.fonts.add(ff);
    ff.load().catch(() => {});
  }
}
const TR_KUTU = [25.6, 35.75, 44.9, 42.15];
const TR_PANEL = [25.4, 35.55, 45.1, 42.35];   // büyüteç düzeninde Türkiye panelinin kapsamı
const RAD = Math.PI / 180;

// Equal Earth izdüşümü (Šavrič, Patterson & Jenny 2018): eşit alanlı dünya haritası
const EE = { A1: 1.340264, A2: -0.081106, A3: 0.000893, A4: 0.003796, M: Math.sqrt(3) / 2 };
function equalEarth(lon, lat) {
  const t = Math.asin(EE.M * Math.sin(lat * RAD));
  const t2 = t * t, t6 = t2 * t2 * t2;
  const x = (2 * Math.sqrt(3) * lon * RAD * Math.cos(t)) / (3 * (9 * EE.A4 * t6 * t2 + 7 * EE.A3 * t6 + 3 * EE.A2 * t2 + EE.A1));
  const y = t * (EE.A1 + EE.A2 * t2 + t6 * (EE.A3 + EE.A4 * t2));
  return [x, y];
}
const DUNYA_ENLEM = [-58, 84];   // Antarktika ve kuzey kutbu boş alanı kırpılır
const EE_KAPSAM = { x0: equalEarth(-180, 0)[0], x1: equalEarth(180, 0)[0], y0: equalEarth(0, DUNYA_ENLEM[0])[1], y1: equalEarth(0, DUNYA_ENLEM[1])[1] };
const AR_DUNYA = (EE_KAPSAM.x1 - EE_KAPSAM.x0) / (EE_KAPSAM.y1 - EE_KAPSAM.y0);
const AR_TURKIYE = ((TR_PANEL[2] - TR_PANEL[0]) * Math.cos(((TR_PANEL[1] + TR_PANEL[3]) / 2) * RAD)) / (TR_PANEL[3] - TR_PANEL[1]);
const VURGU = '#b2182b';

// Şekil dili (arayüz dilinden bağımsız). Yer adları her iki dilde Türkçe yazımıyla kalır.
const SOZ = {
  tr: { ilSiniri: 'İl sınırı', ilceSiniri: 'İlçe sınırı', kuzey: 'K', ondalik: ',', natural: 'dünya ve komşu ülkeler: Natural Earth.', deniz: ['Karadeniz', 'Akdeniz', 'Ege'] },
  en: { ilSiniri: 'Provincial boundary', ilceSiniri: 'District boundary', kuzey: 'N', ondalik: '.', natural: 'world and neighbouring countries: Natural Earth.', deniz: ['Black Sea', 'Mediterranean Sea', 'Aegean'] },
};
const soz = (d) => SOZ[d.dil] || SOZ.tr;

const r = (v) => (Math.round(v * 100) / 100).toString();
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

let _olcCtx = null;
export function genislik(s, boyPx, kalin = false) {
  if (!_olcCtx) _olcCtx = document.createElement('canvas').getContext('2d');
  _olcCtx.font = `${kalin ? 'bold ' : ''}${boyPx}px ${FONT_GOMULU}`;   // Arimo ile Arial'in ölçüleri aynı
  return _olcCtx.measureText(String(s)).width;
}

// Hale (beyaz kontur) ayrı bir <text> olarak altta çizilir: Word/PowerPoint paint-order bilmez.
function metin(x, y, s, o = {}) {
  const { boy = 7, kalin = false, renk = '#222', hiza = 'middle', halo = false, italik = false } = o;
  const px = boy * PT;
  const anchor = hiza === 'middle' ? 'middle' : hiza === 'end' ? 'end' : 'start';
  const a = `x="${r(x)}" y="${r(y)}" font-size="${r(px)}" text-anchor="${anchor}"${kalin ? ' font-weight="bold"' : ''}${italik ? ' font-style="italic"' : ''}`;
  let out = '';
  if (halo) out += `<text ${a} fill="none" stroke="#ffffff" stroke-width="${r(px * 0.3)}" stroke-linejoin="round" stroke-opacity="0.9">${esc(s)}</text>`;
  return out + `<text ${a} fill="${renk}">${esc(s)}</text>`;
}

export function isaret(sekil, x, y, s, renk, kontur = '#ffffff', kw = 0.6) {
  const h = s / 2;
  const st = `fill="${renk}" stroke="${kontur}" stroke-width="${r(kw)}"`;
  if (sekil === 'kare') return `<rect x="${r(x - h * 0.9)}" y="${r(y - h * 0.9)}" width="${r(s * 0.9)}" height="${r(s * 0.9)}" ${st}/>`;
  if (sekil === 'ucgen') return `<path d="M${r(x)} ${r(y - h * 1.15)}L${r(x + h * 1.05)} ${r(y + h * 0.75)}L${r(x - h * 1.05)} ${r(y + h * 0.75)}Z" ${st}/>`;
  if (sekil === 'elmas') return `<path d="M${r(x)} ${r(y - h * 1.2)}L${r(x + h * 1.0)} ${r(y)}L${r(x)} ${r(y + h * 1.2)}L${r(x - h * 1.0)} ${r(y)}Z" ${st}/>`;
  return `<circle cx="${r(x)}" cy="${r(y)}" r="${r(h)}" ${st}/>`;
}

// ---------- yerleşim ----------
// Seçili illeri birbirine yakınlığa göre grupla. Gruplar birbirinden uzaksa (tek çerçevede alanın çoğu boş kalıyorsa)
// her grup kendi panelinde çizilir. Dönen her grubun il kodları ve sınır kutusu vardır.
const GRUP_PAYI = 0.15;   // derece: bu kadar yakın iller aynı gruba girer
export function alanGruplari(d) {
  if (turkiyeMi(d)) {
    if (!VERI.iller.length) return [];
    return [{ iller: VERI.iller.map((il) => il.kod), kutu: birlesikKutu(VERI.iller.map((il) => il.bbox)) }];
  }
  const iller = d.iller.filter((k) => VERI.ilKod[k]);
  if (!iller.length) return [];
  const tek = () => [{ iller, kutu: birlesikKutu(iller.map((k) => VERI.ilKod[k].bbox)) }];
  const mod = d.alanlar?.mod || 'oto';
  if (mod === 'tek' || iller.length === 1) return tek();
  const ata = iller.map((_, i) => i);
  const bul = (i) => (ata[i] === i ? i : (ata[i] = bul(ata[i])));
  const gen = (b) => [b[0] - GRUP_PAYI, b[1] - GRUP_PAYI, b[2] + GRUP_PAYI, b[3] + GRUP_PAYI];
  for (let i = 0; i < iller.length; i++) for (let j = i + 1; j < iller.length; j++) {
    if (kutularKesisir(gen(VERI.ilKod[iller[i]].bbox), VERI.ilKod[iller[j]].bbox)) ata[bul(i)] = bul(j);
  }
  const map = new Map();
  iller.forEach((k, i) => { const r0 = bul(i); if (!map.has(r0)) map.set(r0, []); map.get(r0).push(k); });
  const gruplar = [...map.values()].map((g) => ({ iller: g, kutu: birlesikKutu(g.map((k) => VERI.ilKod[k].bbox)) }));
  if (gruplar.length < 2 || gruplar.length > 4) return tek();
  if (mod === 'oto') {
    // grupların kapladığı alan birleşik kutunun %55'inden azsa tek çerçevenin çoğu boş kalır
    const alan = (b) => (b[2] - b[0]) * (b[3] - b[1]);
    const oran = gruplar.reduce((s, g) => s + alan(g.kutu), 0) / alan(birlesikKutu(gruplar.map((g) => g.kutu)));
    if (oran >= 0.55) return tek();
  }
  return gruplar;
}

const enBoy = (k) => ((k[2] - k[0]) * Math.cos(((k[1] + k[3]) / 2) * RAD)) / (k[3] - k[1]);   // genişlik / yükseklik

// Panelleri bölgeye diz. yan: aynı yükseklik, genişlikler en-boy oranıyla; alt: tam genişlik, yükseklikler oranla.
function panelDizilimi(d, gruplar, fs) {
  const kor = d.ogeler.koordinat;
  // çok panelde her panelin üstünde başlık ve/veya panel harfi satırı
  const baslikH = gruplar.length > 1 && (d.alanlar?.baslik !== false || d.panel_harfi !== 'yok') ? 12 * fs : 0;
  const araYan = kor ? 42 * fs : 10;
  const araAlt = (kor ? 15 * fs : 4) + 6;
  const a = gruplar.map((g) => enBoy(g.kutu));
  const k = gruplar.length;
  const yanH = (w) => baslikH + (w - (k - 1) * araYan) / a.reduce((s, x) => s + x, 0);
  const altH = (w) => a.reduce((s, x) => s + baslikH + w / x, 0) + (k - 1) * araAlt;
  let dizilim = d.alanlar?.dizilim || 'oto';
  if (k === 1) dizilim = 'yan';
  else if (dizilim === 'oto') {
    // yatay görünüme (en/boy ≈ 1,4) en yakın dizilim
    const w = 600, sapma = (h) => Math.abs(Math.log(w / h / 1.4));
    dizilim = sapma(yanH(w)) <= sapma(altH(w)) ? 'yan' : 'alt';
  }
  // gruplar batıdan doğuya (yan) ya da kuzeyden güneye (alt) sıralanır: büyüteç çizgileri kesişmesin
  const sirali = [...gruplar].sort((p, q) => (dizilim === 'yan' ? p.kutu[0] - q.kutu[0] : q.kutu[3] - p.kutu[3]));
  const as = sirali.map((g) => enBoy(g.kutu));
  return {
    dizilim, gruplar: sirali, baslikH,
    oranH: dizilim === 'yan' ? yanH : altH,
    // F bölgesi içinde her panelin dikdörtgeni
    yerlestir(F) {
      if (dizilim === 'yan') {
        const top = as.reduce((s, x) => s + x, 0);
        const wKul = F.w - (k - 1) * araYan;
        let x = F.x;
        return as.map((ai) => { const w = (wKul * ai) / top; const P = { x, y: F.y + baslikH, w, h: F.h - baslikH }; x += w + araYan; return P; });
      }
      const ters = as.map((ai) => 1 / ai), top = ters.reduce((s, x) => s + x, 0);
      const hKul = F.h - (k - 1) * araAlt - k * baslikH;
      let y = F.y;
      return ters.map((t) => { const h = (hKul * t) / top; const P = { x: F.x, y: y + baslikH, w: F.w, h }; y += baslikH + h + araAlt; return P; });
    },
  };
}

// bantH: haritanın altına alınan öğeler (lejant, konum eki, ölçek) için ayrılan şeridin yüksekliği
export function yerlesimHesapla(d, bantH = 0) {
  const fs = d.yazi;
  const W = d.boyut.gen * CM;
  const kor = d.ogeler.koordinat;
  const ml = kor ? 40 * fs : 3, mr = kor ? 8 : 3, mt = kor ? 8 : 3;
  const duzenAd = turkiyeMi(d) ? 'tek' : d.duzen || 'tek';
  const kaynakX = duzenAd.endsWith('_yatay') && VERI.dunya && d.iller.length ? 4 : ml;
  // kaynak satırı sığmazsa kelime sınırından alt satıra geçer; yer, Natural Earth eki eklenebileceği varsayılarak ayrılır
  const kaynakSatir = kaynakSatirlari(kaynakMetni(d, !!VERI.dunya), W - kaynakX - 4, fs);
  const kaynakH = kaynakSatir.length ? 13 * fs + (kaynakSatir.length - 1) * KAYNAK_SATIR_H * fs : 0;
  const altBosluk = kor ? 15 * fs : 3;
  const mb = altBosluk + (bantH ? bantH + 10 : 0) + kaynakH;
  const gruplar = alanGruplari(d);
  const kutu = gruplar.length ? birlesikKutu(gruplar.map((g) => g.kutu)) : null;
  const dz = gruplar.length ? panelDizilimi(d, gruplar, fs) : null;
  const duzen = kutu && VERI.dunya ? duzenAd : 'tek';
  const anaYukseklik = (w, bosluk) => {
    if (d.boyut.oto && dz) return Math.max(4 * CM, Math.min(24 * CM, dz.oranH(w)));
    return Math.max(3 * CM, d.boyut.yuk * CM - bosluk);
  };
  const sonuc = (H, c, paneller) => {
    const P = dz ? dz.yerlestir(c) : [];
    return {
      W, H, cerceve: c, kutu, kaynakY: H - 4 * fs, kaynakX, bantY: c.y + c.h + altBosluk + 6, paneller,
      alanlar: dz ? dz.gruplar.map((g, i) => ({ ...g, F: P[i] })) : [], dizilim: dz?.dizilim, baslikH: dz?.baslikH || 0,
    };
  };
  if (duzen === 'tek') {
    const fw = W - ml - mr;
    const fh = anaYukseklik(fw, mt + mb);
    return sonuc(fh + mt + mb, { x: ml, y: mt, w: fw, h: fh }, null);
  }
  // büyüteç düzeni: a dünya (yalnız dünyalı düzenlerde), b Türkiye, c çalışma alanı
  const harfH = d.panel_harfi === 'yok' ? 2 : 12 * fs;
  const ust = mt + harfH;
  const dunyali = !duzen.includes('_tr_');
  let a = null, b, c;
  if (duzen.endsWith('_dikey')) {
    const bosluk = 8;
    const wAll = W - ml - mr;
    let hT;
    if (dunyali) {
      hT = (wAll - bosluk) / (AR_DUNYA + AR_TURKIYE);
      a = { x: ml, y: ust, w: hT * AR_DUNYA, h: hT };
      b = { x: ml + a.w + bosluk, y: ust, w: hT * AR_TURKIYE, h: hT };
    } else {
      // Türkiye paneli tek başına: dar şekilde genişliğin çoğunu, geniş şekilde yaklaşık yarısını alır
      const bw = wAll * (W < 12 * CM ? 0.8 : 0.58);
      hT = bw / AR_TURKIYE;
      b = { x: ml, y: ust, w: bw, h: hT };
    }
    const cy = ust + hT + 14 * fs + harfH;
    c = { x: ml, y: cy, w: wAll, h: anaYukseklik(wAll, cy + mb) };
  } else {
    const solX = 4, araX = (kor ? 44 : 14) * fs;
    const solW = (W - solX - mr - araX) * 0.36;
    if (dunyali) {
      a = { x: solX, y: ust, w: solW, h: solW / AR_DUNYA };
      b = { x: solX, y: a.y + a.h + 14 * fs + harfH, w: solW, h: solW / AR_TURKIYE };
    } else b = { x: solX, y: ust, w: solW, h: solW / AR_TURKIYE };
    const cx = solX + solW + araX;
    const cw = W - cx - mr;
    c = { x: cx, y: ust, w: cw, h: Math.max(anaYukseklik(cw, ust + mb), b.y + b.h - ust) };
  }
  return sonuc(c.y + c.h + mb, c, { duzen, a, b });
}

const kutuCakisir = (a, b, pay = 0) => a[0] < b[2] + pay && a[2] > b[0] - pay && a[1] < b[3] + pay && a[3] > b[1] - pay;
const KOSE_SIRASI = {
  lejant: ['UL', 'UR', 'AL', 'AR'], inset: ['AR', 'AL', 'UR', 'UL'], olcek: ['AL', 'AR', 'UL', 'UR'], kuzey: ['UR', 'UL', 'AR', 'AL'],
};
// içeride kalabilmek için öğenin kapladığı çalışma alanı payı en çok bu kadar olabilir (otomatik kipte)
const ORTU_ESIK = { lejant: 0.03, inset: 0.03, olcek: 0.08 };
const tur = (ad) => ad.split(':')[0];   // 'olcek:1' → 'olcek' (çok panelde her panelin kendi ölçeği)

function koseKonum(F, k, w, h, pad = 6) {
  return {
    UL: [F.x + pad, F.y + pad], UR: [F.x + F.w - w - pad, F.y + pad],
    AL: [F.x + pad, F.y + F.h - h - pad], AR: [F.x + F.w - w - pad, F.y + F.h - h - pad],
  }[k];
}

// Her öğe için karar: { i: panel, k: köşe } | 'elle' (kullanıcı taşıdı) | { i, k: 'yanina' } (köşeler dolu) | 'bant' (haritanın altı).
// Otomatik kipte lejant/konum eki/ölçek çalışma alanını örtecekse alta alınır; kuzey oku ve çok paneldeki ölçekler içeride kalır.
// alanlar: [{ F, f, iller }]; R: tüm panelleri kapsayan bölge (elle konumlar buna göre saklanır)
function ogeKarar(d, alanlar, R, boyut) {
  const mod = d.ogeler.yerlesim || 'oto';
  const cok = alanlar.length > 1;
  const doluluk = (A, x, y, w, h) => {
    const il = A.iller.map((k) => VERI.ilKod[k]);
    let ic = 0;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const [lo, la] = A.f.ters(x + ((i + 0.5) / 8) * w, y + ((j + 0.5) / 8) * h);
      if (il.some((x0) => lo >= x0.bbox[0] && lo <= x0.bbox[2] && la >= x0.bbox[1] && la <= x0.bbox[3] && cokgenIcinde(lo, la, x0.g))) ic++;
    }
    return ic / 64;
  };
  const karar = {}, dolu = alanlar.map(() => ({}));
  for (const [ad, o] of Object.entries(boyut)) {
    const p = !ad.includes(':') && d.yerlesim[ad];
    if (!p) continue;
    karar[ad] = 'elle';
    const x = R.x + p[0] * R.w, y = R.y + p[1] * R.h;
    const i = Math.max(0, alanlar.findIndex((A) => x + o.w / 2 >= A.F.x && x + o.w / 2 <= A.F.x + A.F.w && y + o.h / 2 >= A.F.y && y + o.h / 2 <= A.F.y + A.F.h));
    const F = alanlar[i].F;
    dolu[i][(y + o.h / 2 < F.y + F.h / 2 ? 'U' : 'A') + (x + o.w / 2 < F.x + F.w / 2 ? 'L' : 'R')] = ad;
  }
  const sira = ['inset', 'lejant', ...Object.keys(boyut).filter((a) => tur(a) === 'olcek'), 'kuzey'];
  for (const ad of sira) {
    const o = boyut[ad];
    if (!o || karar[ad]) continue;
    const t = tur(ad);
    const icZorunlu = t === 'kuzey' || (t === 'olcek' && cok);
    if (mod === 'dis' && !icZorunlu) { karar[ad] = 'bant'; continue; }
    // aday paneller: çok panelde ölçek kendi panelinde, kuzey oku ilk panelde; lejant ve konum eki herhangi birinde
    const adaylar = t === 'olcek' && cok ? [+ad.split(':')[1]] : t === 'kuzey' ? [0] : alanlar.map((_, i) => i);
    let en = null;
    for (const i of adaylar) {
      const F = alanlar[i].F;
      if (o.w > F.w - 12 || o.h > F.h - 12) continue;
      KOSE_SIRASI[t].forEach((k, s) => {
        if (dolu[i][k]) return;
        const [x, y] = koseKonum(F, k, o.w, o.h);
        const puan = doluluk(alanlar[i], x, y, o.w, o.h) + s * 0.001 + i * 0.0005;
        if (!en || puan < en.puan) en = { i, k, puan };
      });
    }
    if (mod === 'oto' && !icZorunlu && (!en || en.puan > ORTU_ESIK[t] + 0.01)) { karar[ad] = 'bant'; continue; }
    if (en) { karar[ad] = { i: en.i, k: en.k }; dolu[en.i][en.k] = ad; } else karar[ad] = { i: adaylar[0], k: 'yanina' };
  }
  return { karar, dolu };
}

// İçerideki öğelerin son konumu (köşe, elle ya da dolu köşedeki komşu öğenin yanı)
function icKonumlar(d, ogeler, karar, dolu, alanlar, R) {
  const sonuc = {};
  for (const [ad, o] of Object.entries(ogeler)) {
    const kr = karar[ad];
    if (kr === 'elle') sonuc[ad] = [R.x + d.yerlesim[ad][0] * R.w, R.y + d.yerlesim[ad][1] * R.h];
    else if (kr && /^[UA][LR]$/.test(kr.k)) {
      const [x, y] = koseKonum(alanlar[kr.i].F, kr.k, o.w, o.h);
      const ince = tur(ad) === 'kuzey' || tur(ad) === 'olcek';   // küçük öğeler köşeden biraz içeride dursun
      sonuc[ad] = ince ? [x + (kr.k.endsWith('L') ? 4 : -4), y + (kr.k.startsWith('U') ? 2 : 0)] : [x, y];
    }
  }
  for (const [ad, o] of Object.entries(ogeler)) {
    const kr = karar[ad];
    if (!kr || kr.k !== 'yanina') continue;
    const F = alanlar[kr.i].F;
    const k = KOSE_SIRASI[tur(ad)][0], komsuAd = dolu[kr.i][k], komsu = ogeler[komsuAd], kp = sonuc[komsuAd];
    if (!komsu || !kp) { sonuc[ad] = koseKonum(F, k, o.w, o.h); continue; }
    if (tur(ad) === 'kuzey') sonuc[ad] = [k.endsWith('R') ? kp[0] - o.w - 8 : kp[0] + komsu.w + 8, koseKonum(F, k, o.w, o.h)[1] + 2];
    else sonuc[ad] = [koseKonum(F, k, o.w, o.h)[0] + 4, k.startsWith('A') ? kp[1] - o.h - 8 : kp[1] + komsu.h + 8];
  }
  return sonuc;
}

// Haritanın altındaki şerit: lejant (gerekirse çok sütunlu, çerçevesiz), konum eki, ölçek (sağa yaslı)
function bantYerlesim(d, adlar, L, A0, ilceler, fs) {
  const F = L.cerceve;
  const x0 = L.kaynakX, maxX = L.W - 4, ara = 14;
  const digerleri = [];
  if (adlar.includes('inset')) digerleri.push(['inset', inset(d, Math.min(F.w * d.inset_gen, (maxX - x0) * 0.32), fs)]);
  if (adlar.includes('olcek')) digerleri.push(['olcek', olcek(d, A0.f, A0.F, fs)]);
  const ogeler = {}, yer = {};
  if (adlar.includes('lejant')) {
    const butce = maxX - x0 - digerleri.reduce((s, [, o]) => s + o.w + ara, 0);
    let lj = lejant(d, ilceler, fs, { maxW: butce, serbest: true });
    if (lj.w > butce) lj = lejant(d, ilceler, fs, { maxW: maxX - x0, serbest: true });
    ogeler.lejant = lj;
  }
  for (const [ad, o] of digerleri) ogeler[ad] = o;
  let x = x0, y = 0, satirH = 0;
  for (const ad of ['lejant', 'inset', 'olcek']) {
    const o = ogeler[ad];
    if (!o) continue;
    if (x > x0 && x + o.w > maxX) { x = x0; y += satirH + 8; satirH = 0; }
    const ox = ad === 'olcek' ? Math.max(x, maxX - o.w) : x;
    yer[ad] = [ox, y];
    x = ox + o.w + ara;
    satirH = Math.max(satirH, o.h);
  }
  return { h: y + satirH, ogeler, yer };
}

// İlçe adlarını çakışmadan yerleştir. Öncelik: elle taşınanlar, örneklenen ilçeler, büyük ilçeler.
// Ad önce ilçenin temsil noktasına, olmazsa ilçe içinde kaydırılarak konur; örneklenen ilçenin adı yine sığmazsa
// kılavuz çizgisiyle haritadaki birimlerin dışına (deniz, komşu ülke/il) taşınır, orada da yer yoksa gizlenir (rapor
// edilir). Başka bir birimin üstüne asla konmaz: "Bursa n = 6" Kütahya'nın üstünde yanlış okunur.
const ICERI_KAYMA = [[0, 0], [0, -0.6], [0, 0.6], [-0.55, 0], [0.55, 0], [-0.5, -0.55], [0.5, -0.55], [-0.5, 0.55], [0.5, 0.55], [0, -1.1], [0, 1.1], [-1, 0], [1, 0]];
function ilceEtiketleri(d, ilceler, f, F, fs, engeller, ui) {
  const da = (s) => (ui ? ` ${s}` : '');
  const mod = d.ogeler.ilce_adlari;
  const sonuc = { kilavuz: [], etiketler: [], kutular: [], gizli: [], tasinan: [] };
  if (mod === 'yok') return sonuc;
  const cakisma = d.ogeler.cakisma !== false;
  const boy = 6.6 * fs, satirH = boy * PT * 1.1;
  const liste = [];
  for (const c of ilceler) {
    const e = d.ilceler[c.anahtar] || {};
    const ornekli = degerMi(d) ? Number.isFinite(e.deger) : !!e.tabaka;
    if (mod === 'ornekli' && !ornekli) continue;
    const ad = e.etiket || c.ad;
    const satirlar = ad.split('\n');
    const nVar = d.ogeler.n_etiketi && e.n !== undefined && e.n !== null && e.n !== '';
    const topH = satirH * (satirlar.length + (nVar ? 1 : 0));
    const w = Math.max(...satirlar.map((s) => genislik(s, boy * PT, ornekli)), nVar ? genislik(`n = ${e.n}`, boy * 0.9 * PT) : 0) + 2;
    const alan = (c.kutu[2] - c.kutu[0]) * (c.kutu[3] - c.kutu[1]);
    liste.push({ c, e, ornekli, satirlar, nVar, topH, w, oncelik: (e.konum ? 2e9 : 0) + (ornekli ? 1e9 : 0) + alan });
  }
  liste.sort((a, b) => b.oncelik - a.oncelik);
  const yerlesen = [...engeller];
  const m = 1;
  const kutuAl = (x, y, it) => [x - it.w / 2, y - it.topH / 2, x + it.w / 2, y + it.topH / 2];
  // kutu, c dışındaki bir birimin üstüne geliyor mu? (kutunun 5 × 3 noktası sınanır)
  const baskaBirimde = (k, c) => {
    const [bati, kuzey] = f.ters(k[0], k[1]), [dogu, guney] = f.ters(k[2], k[3]);
    const yakin = ilceler.filter((b) => b !== c && kutularKesisir(b.kutu, [bati, guney, dogu, kuzey]));
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
      const lon = bati + ((dogu - bati) * i) / 4, lat = guney + ((kuzey - guney) * j) / 2;
      if (yakin.some((b) => cokgenIcinde(lon, lat, b.g))) return true;
    }
    return false;
  };
  // ad merkezi birimin içinde mi? (sınırın tam üstüne gelmesin diye 1,5 px payla)
  const kendiIcinde = (x, y, c) => [[0, 0], [-1.5, 0], [1.5, 0], [0, -1.5], [0, 1.5]].every(([dx, dy]) => { const ll = f.ters(x + dx, y + dy); return cokgenIcinde(ll[0], ll[1], c.g); });
  const serbest = (k) => k[0] >= F.x + m && k[2] <= F.x + F.w - m && k[1] >= F.y + m && k[3] <= F.y + F.h - m && !yerlesen.some((b) => kutuCakisir(k, b, 1));
  for (const it of liste) {
    const { c, e } = it;
    const [px, py] = f(c.p[0], c.p[1]);
    let x, y, tasindi = false;
    if (e.konum) [x, y] = f(e.konum[0], e.konum[1]);
    else if (!cakisma) [x, y] = [px, py];
    else {
      for (const [dx, dy] of ICERI_KAYMA) {
        const cx = px + dx * it.w, cy = py + dy * it.topH;
        if (!serbest(kutuAl(cx, cy, it))) continue;
        if ((dx || dy) && !kendiIcinde(cx, cy, c)) continue;
        [x, y] = [cx, cy];
        break;
      }
      if (x === undefined && it.ornekli) {
        // birimin içini sık ızgarayla tara: temsil noktasına en yakın boş yer
        const [x0, y1] = f(c.kutu[0], c.kutu[1]), [x1, y0] = f(c.kutu[2], c.kutu[3]);
        const adim = Math.max(2, satirH / 3), aday = [];
        for (let cx = x0 + adim / 2; cx < x1; cx += adim) for (let cy = y0 + adim / 2; cy < y1; cy += adim) aday.push([cx, cy, Math.hypot(cx - px, cy - py)]);
        aday.sort((a, b) => a[2] - b[2]);
        for (const [cx, cy] of aday) {
          if (!serbest(kutuAl(cx, cy, it))) continue;
          if (kendiIcinde(cx, cy, c)) { [x, y] = [cx, cy]; break; }
        }
      }
      if (x === undefined && it.ornekli) {
        const R0 = Math.max(it.w, it.topH);
        dis: for (const kat of [0.9, 1.3, 1.8, 2.5, 3.4]) {
          for (let a = 0; a < 24; a++) {
            const t = (a / 24) * 2 * Math.PI - Math.PI / 2;
            const cx = px + Math.cos(t) * R0 * kat, cy = py + Math.sin(t) * R0 * kat * 0.7;
            const k = kutuAl(cx, cy, it);
            if (serbest(k) && !baskaBirimde(k, c)) { [x, y] = [cx, cy]; tasindi = true; break dis; }
          }
        }
      }
      // seçili ilçenin adı gizlenmez: kullanıcı sürükleyip yerini belirleyebilsin
      if (x === undefined && ui?.secili === c.anahtar) [x, y] = [px, py];
      if (x === undefined) { sonuc.gizli.push(c.ad); continue; }
    }
    const kutu = kutuAl(x, y, it);
    yerlesen.push(kutu);
    sonuc.kutular.push(kutu);
    if (tasindi) sonuc.tasinan.push(c.ad);
    let ic = '';
    let yy = -it.topH / 2 + satirH * 0.78;
    for (const s of it.satirlar) {
      ic += metin(0, yy, s, { boy, kalin: it.ornekli, renk: it.ornekli ? '#1a1a1a' : '#555', halo: true });
      yy += satirH;
    }
    if (it.nVar) ic += metin(0, yy, `n = ${e.n}`, { boy: boy * 0.9, renk: '#1a1a1a', halo: true });
    // kılavuz: ad ilçenin temsil noktasından uzaklaştıysa (elle ya da otomatik), çizgi adın kenarında biter
    const dist = Math.hypot(px - x, py - y);
    if ((e.konum || tasindi) && d.ogeler.kilavuz && dist > 16 * fs) {
      const tw = it.w / 2 + 1, th = it.topH / 2 + 1;
      const ux = (px - x) / dist, uy = (py - y) / dist;
      const t = Math.min(tw / Math.abs(ux || 1e-9), th / Math.abs(uy || 1e-9));
      sonuc.kilavuz.push(`<path d="M${r(px)} ${r(py)}L${r(x + ux * t)} ${r(y + uy * t)}" stroke="#444" stroke-width="0.6" fill="none"/><circle cx="${r(px)}" cy="${r(py)}" r="1.1" fill="#444"/>`);
    }
    sonuc.etiketler.push(`<g transform="translate(${r(x)},${r(y)})"${da(`data-surukle="etiket:${esc(c.anahtar)}" class="suruklenir"`)}>${ic}</g>`);
  }
  return sonuc;
}

// ---------- boyama: tabaka (kategorik) ya da sayısal değer (sınıflı koroplet) ----------
const degerMi = (d) => d.boyama === 'deger';
export function boyaHazirla(d, ilceler) {
  if (degerMi(d)) {
    const s = siniflandir(ilceler.map((c) => d.ilceler[c.anahtar]?.deger).filter(Number.isFinite), d.sayisal);
    return { sinif: s, renk: (e) => { const i = sinifBul(e?.deger, s.sinirlar); return i >= 0 ? s.renkler[i] : d.renk.bos; } };
  }
  const tabakaRenk = Object.fromEntries(d.tabakalar.map((t) => [t.ad, t.renk]));
  return { sinif: null, renk: (e) => (e?.tabaka && tabakaRenk[e.tabaka]) || d.renk.bos };
}

// ---------- ana çizim ----------
// Bir panelin haritası: zemin, komşu ülke/il, ilçeler, sınırlar, ızgara, adlar, noktalar, çerçeve, koordinatlar.
function panelCiz(d, ui, A, i, fs, engeller, renkAl) {
  const da = (s) => (ui ? ` ${s}` : '');
  const { F, f } = A;
  const gor = f.gorunum;
  const o = [];
  const tumSecili = new Set(d.iller);
  const seciliKod = new Set(A.iller);
  const tr = turkiyeMi(d);
  const ilceler = tr ? birimler(d) : birimler({ ...d, iller: A.iller });
  o.push(`<defs><clipPath id="cerceve-${i}"><rect x="${r(F.x)}" y="${r(F.y)}" width="${r(F.w)}" height="${r(F.h)}"/></clipPath></defs>`);
  o.push(`<g clip-path="url(#cerceve-${i})"${da(`data-harita="${i}"`)}>`);
  o.push(`<rect x="${r(F.x)}" y="${r(F.y)}" width="${r(F.w)}" height="${r(F.h)}" fill="${d.renk.arka}"${da('data-zemin="1"')}/>`);
  // komşu ülkeler (Natural Earth); ince aynı renk kontur, Türkiye sınırıyla aradaki kıl payı boşlukları kapatır
  let yabanciYol = '';
  for (const u of VERI.dunya?.d50 || []) {
    if (u.a3 === 'TUR') continue;
    const p = yol(u.g, f, 1);
    if (p && kutularKesisir(u.kutu, gor)) yabanciYol += p;
  }
  if (yabanciYol) o.push(`<path d="${yabanciYol}" fill="${d.renk.yabanci}" stroke="${d.renk.yabanci}" stroke-width="2" stroke-linejoin="round"${da('data-zemin="1"')}/>`);
  // komşu iller (bu panelin illeri dışındaki her il)
  let komsuYol = '';
  for (const il of VERI.iller) {
    if (seciliKod.has(il.kod) || !kutularKesisir(il.bbox, gor)) continue;
    komsuYol += yol(il.g, f, 1);
  }
  if (komsuYol) o.push(`<path d="${komsuYol}" fill="${d.renk.komsu}" stroke="#b5b5b0" stroke-width="0.5" stroke-linejoin="round"${da('data-zemin="1"')}/>`);
  // Türkiye haritası: önce tüm iller kalın konturla çizilir, dolgular üstüne gelince yalnız dış sınırın dış yarısı
  // görünür kalır (ülke sınırı); iller arası sınırlar ince
  // 81 il tek şekilde: 1 basamak ve 0,4 px sadeleştirme dosyayı yarıya indirir (fark 0,1 mm altında)
  const bs = tr ? 1 : 2;
  if (tr) o.push(`<path d="${ilceler.map((c) => yol(c.g, f, bs)).join('')}" fill="none" stroke="${d.renk.il_sinir}" stroke-width="${r(d.il_sinir_w * 2)}" stroke-linejoin="round" pointer-events="none"/>`);
  // ilçeler (dolgu)
  for (const c of ilceler) {
    const e = d.ilceler[c.anahtar] || {};
    const renk = renkAl(e);
    const secili = ui && ui.secili === c.anahtar;
    o.push(`<path d="${yol(c.g, f, bs)}" fill="${renk}" stroke="${d.renk.ilce_sinir}" stroke-width="0.5" stroke-linejoin="round"${da(`data-ilce="${esc(c.anahtar)}" class="ilce${secili ? ' secili' : ''}"`)}/>`);
  }
  // il sınırları
  if (!tr) for (const k of A.iller) o.push(`<path d="${yol(VERI.ilKod[k].g, f, 2)}" fill="none" stroke="${ilSinirRengi(d, k)}" stroke-width="${r(d.il_sinir_w)}" stroke-linejoin="round" pointer-events="none"/>`);
  if (ui && ui.secili) {
    const c = ilceler.find((x) => x.anahtar === ui.secili);
    if (c) o.push(`<path d="${yol(c.g, f, 2)}" fill="none" stroke="#1f6fb2" stroke-width="2" stroke-dasharray="5 3" pointer-events="none"/>`);
  }
  // ızgara
  // çentik sayısı panel boyuna göre: dar panelde boylam yazıları birbirine girmesin
  const hedefX = Math.max(1, Math.min(4, Math.floor(F.w / (62 * fs)))), hedefY = Math.max(1, Math.min(4, Math.floor(F.h / (34 * fs))));
  const adimX = guzelAdim(gor[2] - gor[0], hedefX), adimY = guzelAdim(gor[3] - gor[1], hedefY);
  if (d.ogeler.koordinat && d.ogeler.izgara) {
    let g = '';
    for (let lon = Math.ceil(gor[0] / adimX) * adimX; lon <= gor[2]; lon += adimX) { const x = f(lon, 0)[0]; g += `M${r(x)} ${r(F.y)}V${r(F.y + F.h)}`; }
    for (let lat = Math.ceil(gor[1] / adimY) * adimY; lat <= gor[3]; lat += adimY) { const y = f(0, lat)[1]; g += `M${r(F.x)} ${r(y)}H${r(F.x + F.w)}`; }
    o.push(`<path d="${g}" stroke="#9a9a94" stroke-width="0.4" stroke-dasharray="2 2" fill="none" pointer-events="none"/>`);
  }
  // ilçe adları önce yerleşir (komşu il adları onlardan kaçar), çizimde noktaların üstünde kalır
  const etk = ilceEtiketleri(d, ilceler, f, F, fs, engeller, ui);
  // komşu il adları: içerideki öğelerin ya da ilçe adlarının altında kalacaksa yazılmaz
  if (d.ogeler.komsu_etiket) {
    const dolular = [...engeller, ...etk.kutular];
    for (const il of VERI.iller) {
      if (seciliKod.has(il.kod)) continue;
      const k = d.komsu[il.ad] || {};
      if (k.gizli) continue;
      if (!k.konum && !kutularKesisir(il.bbox, gor)) continue;
      const ad = il.ad.toLocaleUpperCase('tr');
      const tw = genislik(ad, 6.4 * fs * PT);
      let x, y;
      if (k.konum) {
        [x, y] = f(k.konum[0], k.konum[1]);
        if (x < F.x || x > F.x + F.w || y < F.y || y > F.y + F.h) continue;   // elle konan ad başka panelde
      } else {
        // ilin çerçevede görünen parçasının ağırlık merkezi; parça etiket için çok küçükse ad yazılmaz
        const m = F.w * 0.035;
        let en = null;
        for (const poly of il.g) {
          const px = poly[0].map(([lo, la]) => f(lo, la));
          const kirp = dikdortgeneKirp(px, F.x + m, F.y + m, F.x + F.w - m, F.y + F.h - m);
          if (kirp.length < 3) continue;
          const am = alanMerkez(kirp);
          if (!en || am.alan > en.alan) en = am;
        }
        if (!en || en.alan < tw * tw * 0.9) continue;
        const ll = f.ters(en.x, en.y);
        if (!cokgenIcinde(ll[0], ll[1], il.g)) continue;
        [x, y] = [en.x, en.y];
        const th = 6.4 * fs * PT;
        if (dolular.some((b) => kutuCakisir([x - tw / 2, y - th * 0.8, x + tw / 2, y + th * 0.3], b, 4))) continue;
      }
      // başka panelde seçili olan il gri komşu gibi görünür ama adı koyu yazılır
      const renk = tumSecili.has(il.kod) ? '#555' : '#8a8a84';
      o.push(`<g transform="translate(${r(x)},${r(y)})"${da(`data-surukle="komsu:${esc(il.ad)}" class="suruklenir"`)}>${metin(0, 0, ad, { boy: 6.4 * fs, renk, italik: false })}</g>`);
    }
  }
  // Türkiye haritasında deniz adları (öğelerin ve il adlarının altında kalırsa yazılmaz)
  if (tr && d.ogeler.deniz_adlari) {
    const dolular = [...engeller, ...etk.kutular];
    const [kd, ak, eg] = soz(d).deniz;
    for (const [lon, lat, t] of [[34.6, 42.55, kd], [32.2, 35.75, ak], [25.75, 39.0, eg]]) {
      const yw = genislik(t, 7 * fs * PT) / 2 + 2, th = 7 * fs * PT;
      const [x0, y0] = f(lon, lat);
      const x = Math.min(F.x + F.w - yw, Math.max(F.x + yw, x0)), y = Math.min(F.y + F.h - 3, Math.max(F.y + th, y0));
      if (dolular.some((b) => kutuCakisir([x - yw, y - th, x + yw, y + 2], b, 2))) continue;
      o.push(metin(x, y, t, { boy: 7 * fs, italik: true, renk: '#4f6f8f' }));
    }
  }
  // örnekleme noktaları
  const grupMap = Object.fromEntries(d.gruplar.map((g) => [g.ad, g]));
  d.noktalar.forEach((p, j) => {
    if (p.lon < gor[0] - 0.1 || p.lon > gor[2] + 0.1 || p.lat < gor[1] - 0.1 || p.lat > gor[3] + 0.1) return;
    const g = grupMap[p.grup] || d.gruplar[0];
    const [x, y] = f(p.lon, p.lat);
    const s = g.boyut * PT;
    const isr = isaret(g.sekil, x, y, s, g.renk, g.kontur || '#ffffff', 0.6);
    o.push(ui ? `<g data-surukle="nokta:${j}" class="suruklenir nokta">${isr}</g>` : isr);
    if (d.ogeler.nokta_etiketi && p.ad) o.push(metin(x + s * 0.7, y + s * 0.3, p.ad, { boy: 5.8 * fs, hiza: 'start', halo: true }));
  });
  o.push(`<g pointer-events="none">${etk.kilavuz.join('')}</g>`);
  o.push(etk.etiketler.join(''));
  o.push('</g>');

  // çerçeve
  o.push(`<rect x="${r(F.x)}" y="${r(F.y)}" width="${r(F.w)}" height="${r(F.h)}" fill="none" stroke="#333" stroke-width="0.8" pointer-events="none"/>`);
  // koordinat çentikleri
  if (d.ogeler.koordinat) {
    let cent = '';
    const yazi = [];
    for (let lon = Math.ceil(gor[0] / adimX - 1e-9) * adimX; lon <= gor[2] + 1e-9; lon += adimX) {
      const x = f(lon, 0)[0];
      if (x < F.x + 2 || x > F.x + F.w - 2) continue;
      cent += `M${r(x)} ${r(F.y + F.h)}v3M${r(x)} ${r(F.y)}v-3`;
      yazi.push(metin(x, F.y + F.h + 4 + 6 * PT * fs, dms(lon, 'lon', d.dil), { boy: 6 * fs, renk: '#333' }));
    }
    for (let lat = Math.ceil(gor[1] / adimY - 1e-9) * adimY; lat <= gor[3] + 1e-9; lat += adimY) {
      const y = f(0, lat)[1];
      if (y < F.y + 2 || y > F.y + F.h - 2) continue;
      cent += `M${r(F.x)} ${r(y)}h-3M${r(F.x + F.w)} ${r(y)}h3`;
      yazi.push(metin(F.x - 5, y + 2.2 * fs, dms(lat, 'lat', d.dil), { boy: 6 * fs, renk: '#333', hiza: 'end' }));
    }
    o.push(`<path d="${cent}" stroke="#333" stroke-width="0.6" fill="none"/>`, ...yazi);
  }
  return { svg: o.join(''), etk, yabanci: !!yabanciYol };
}

export function ciz(d, ui = null) {
  const fs = d.yazi;
  const da = (s) => (ui ? ` ${s}` : '');
  let L = yerlesimHesapla(d);

  if (!L.kutu) {
    const { W, H, cerceve: F } = L;
    const o = [`<rect x="0" y="0" width="${r(W)}" height="${r(H)}" fill="#ffffff"/>`];
    o.push(`<rect x="${r(F.x)}" y="${r(F.y)}" width="${r(F.w)}" height="${r(F.h)}" fill="${d.renk.arka}" stroke="#999" stroke-dasharray="4 3"/>`);
    o.push(metin(W / 2, H / 2, 'Soldan bir il seçin', { boy: 10, renk: '#777' }));
    return { svg: sar(o, W, H, d, ui), W, H, f: null, alanlar: [], L, rapor: { gizli: [], tasinan: [], bant: [] } };
  }

  const ilceler = birimler(d);
  const cok = () => L.alanlar.length > 1;
  // panel başına izdüşüm; kaydırma (ofset) yalnız tek panelde
  const projeksiyon = () => L.alanlar.map((A) => ({ ...A, f: izdusum(A.kutu, A.F, d.gorunum.pay, cok() ? [0, 0] : d.gorunum.ofset) }));
  // --- yüzen öğeler: önce boyutlar ve yer kararı; alta alınacak öğe varsa şerit için yer açılıp yerleşim yeniden hesaplanır ---
  const boyutlar = (alanlar) => {
    const b = {};
    if (d.lejant.acik) b.lejant = lejant(d, ilceler, fs);
    if (d.ogeler.inset && !L.paneller && !turkiyeMi(d)) b.inset = inset(d, L.cerceve.w * d.inset_gen * (cok() ? 0.6 : 1), fs);
    if (d.ogeler.olcek) {
      if (alanlar.length > 1) alanlar.forEach((A, i) => (b[`olcek:${i}`] = olcek(d, A.f, A.F, fs)));
      else b.olcek = olcek(d, alanlar[0].f, alanlar[0].F, fs);
    }
    if (d.ogeler.kuzey) b.kuzey = kuzey(d, fs);
    return b;
  };
  let alanlar = projeksiyon();
  const { karar, dolu } = ogeKarar(d, alanlar, L.cerceve, boyutlar(alanlar));
  const bantAdlar = ['lejant', 'inset', 'olcek'].filter((a) => karar[a] === 'bant');
  if (bantAdlar.length) {
    const b0 = bantYerlesim(d, bantAdlar, L, alanlar[0], ilceler, fs);
    L = yerlesimHesapla(d, b0.h);
    alanlar = projeksiyon();
  }
  const { W, H, cerceve: R } = L;
  const icOgeler = Object.fromEntries(Object.entries(boyutlar(alanlar)).filter(([ad]) => karar[ad] !== 'bant'));
  const icYer = icKonumlar(d, icOgeler, karar, dolu, alanlar, R);
  const bant = bantAdlar.length ? bantYerlesim(d, bantAdlar, L, alanlar[0], ilceler, fs) : null;
  // içerideki öğeler etiketler için engeldir
  const engeller = Object.entries(icOgeler).map(([ad, o]) => [icYer[ad][0], icYer[ad][1], icYer[ad][0] + o.w, icYer[ad][1] + o.h]);

  const o = [];
  o.push(`<rect x="0" y="0" width="${r(W)}" height="${r(H)}" fill="#ffffff"/>`);
  const { renk: renkAl } = boyaHazirla(d, ilceler);
  const rapor = { gizli: [], tasinan: [], bant: bantAdlar };
  let yabanci = false;
  alanlar.forEach((A, i) => {
    const p = panelCiz(d, ui, A, i, fs, engeller, renkAl);
    o.push(p.svg);
    rapor.gizli.push(...p.etk.gizli);
    rapor.tasinan.push(...p.etk.tasinan);
    yabanci ||= p.yabanci;
    // panel harfi (büyüteçte ya da çok panelde) ve başlık: o paneldeki illerin adları
    const harfVar = d.panel_harfi !== 'yok' && (L.paneller || cok());
    const ilkHarf = L.paneller ? (L.paneller.a ? 2 : 1) : 0;
    if (harfVar) o.push(panelHarfi(d, A.F, ilkHarf + i, fs));
    if (L.baslikH && d.alanlar?.baslik !== false) {
      const bx = A.F.x + (harfVar ? genislik('m', 8 * fs * PT, true) + 3 : 0);
      o.push(metin(bx, A.F.y - 4 * fs, A.iller.map((k) => VERI.ilKod[k].ad).join(', '), { boy: 7 * fs, kalin: true, hiza: 'start', renk: '#1a1a1a' }));
    }
  });

  // --- yüzen öğeler ---
  for (const ad of Object.keys(icOgeler).sort((a, b) => ['inset', 'lejant', 'olcek', 'kuzey'].indexOf(tur(a)) - ['inset', 'lejant', 'olcek', 'kuzey'].indexOf(tur(b)))) {
    const [x, y] = icYer[ad];
    // çok paneldeki ölçekler sürüklenmez (her biri kendi panelinin ölçeği)
    const surukle = ad.includes(':') ? '' : da(`data-surukle="oge:${ad}" class="suruklenir"`);
    o.push(`<g transform="translate(${r(x)},${r(y)})"${surukle}>${icOgeler[ad].svg}</g>`);
  }
  if (bant) {
    for (const [ad, oge] of Object.entries(bant.ogeler)) {
      const [x, y] = bant.yer[ad];
      o.push(`<g transform="translate(${r(x)},${r(L.bantY + y)})"${da('data-bant="1"')}>${oge.svg}</g>`);
    }
  }
  if (L.paneller) o.push(buyutecPanelleri(d, L, alanlar, fs));
  const kaynak = kaynakSatirlari(kaynakMetni(d, !!L.paneller || yabanci), W - L.kaynakX - 4, fs);
  kaynak.forEach((s, i) => o.push(metin(L.kaynakX, L.kaynakY - (kaynak.length - 1 - i) * KAYNAK_SATIR_H * fs, s, { boy: 5.8 * fs, renk: '#555', hiza: 'start' })));

  return { svg: sar(o, W, H, d, ui), W, H, f: alanlar[0].f, alanlar: alanlar.map((A) => ({ f: A.f, F: A.F, iller: A.iller })), L, rapor };
}

const KAYNAK_SATIR_H = 5.8 * PT * 1.25;
function kaynakSatirlari(metinS, maxW, fs) {
  if (!metinS) return [];
  const px = 5.8 * fs * PT;
  const satirlar = [];
  let cur = '';
  for (const k of metinS.split(/\s+/)) {
    const aday = cur ? cur + ' ' + k : k;
    if (cur && genislik(aday, px) > maxW) { satirlar.push(cur); cur = k; } else cur = aday;
  }
  if (cur) satirlar.push(cur);
  return satirlar;
}

// Dünya ya da komşu ülke katmanı görünüyorsa Natural Earth atfı eklenir (kullanıcı metninde yoksa).
export function kaynakMetni(d, natural) {
  let k = d.kaynak || '';
  if (natural && k && !/Natural Earth/i.test(k)) k = k.replace(/\.?\s*$/, '') + '; ' + soz(d).natural;
  return k;
}

function panelHarfi(d, P, i, fs) {
  if (d.panel_harfi === 'yok') return '';
  const h = (d.panel_harfi === 'buyuk' ? 'ABCDEFG' : 'abcdefg')[i];
  return metin(P.x, P.y - 3.5 * fs, h, { boy: 8 * fs, kalin: true, hiza: 'start', renk: '#000' });
}

const kesik = (x1, y1, x2, y2) => `<path d="M${r(x1)} ${r(y1)}L${r(x2)} ${r(y2)}" stroke="${VURGU}" stroke-width="0.7" stroke-dasharray="3 2" fill="none"/>`;
const kutuKoseleri = (k) => ({ ul: [k.x, k.y], ur: [k.x + k.w, k.y], al: [k.x, k.y + k.h], ar: [k.x + k.w, k.y + k.h] });

// Kapsam kutusunun adı (Türkiye, il adları): kutunun üstüne, sığmazsa altına ya da yanına yazılır. Panelden taşmaz;
// öteki kutulara, adlara ve büyüteç çizgilerine en az değen yer seçilir. Üç satırı aşan il listesi yazılmaz
// (küçük panelde haritayı örter). engeller: [x0, y0, x1, y1] kutuları; yerleşen ad listeye eklenir.
function kutuAdi(adlar, K, P, engeller, fs) {
  const boy = 6 * fs, px = boy * PT, satirH = px * 1.12;
  const satirlar = [];
  for (const [i, ad] of adlar.entries()) {
    const parca = ad + (i < adlar.length - 1 ? ',' : '');
    const aday = satirlar.length ? satirlar.at(-1) + ' ' + parca : parca;
    if (satirlar.length && genislik(aday, px, true) <= Math.max(K.w, P.w * 0.45)) satirlar[satirlar.length - 1] = aday; else satirlar.push(parca);
  }
  const w = Math.max(0, ...satirlar.map((s) => genislik(s, px, true))) + 2, h = satirlar.length * satirH;
  if (!satirlar.length || satirlar.length > 3 || w > P.w - 4 || h > P.h - 4) return '';
  const ox = K.x + K.w / 2, oy = K.y + K.h / 2, ara = 2.5;
  let en = null;
  [[ox - w / 2, K.y - ara - h], [K.x, K.y - ara - h], [K.x + K.w - w, K.y - ara - h],
    [ox - w / 2, K.y + K.h + ara], [K.x - ara - w, oy - h / 2], [K.x + K.w + ara, oy - h / 2]].forEach(([x0, y], s) => {
    const x = s < 4 ? Math.min(P.x + P.w - w - 2, Math.max(P.x + 2, x0)) : x0;
    if (x < P.x + 1 || x + w > P.x + P.w - 1 || y < P.y + 1 || y + h > P.y + P.h - 1) return;
    const puan = engeller.filter((e) => kutuCakisir([x, y, x + w, y + h], e)).length + s * 0.01;
    if (!en || puan < en.puan) en = { x, y, puan };
  });
  if (!en) return '';
  engeller.push([en.x, en.y, en.x + w, en.y + h]);
  return satirlar.map((s, i) => metin(en.x + w / 2, en.y + satirH * i + px * 0.85, s, { boy, kalin: true, renk: VURGU, halo: true })).join('');
}
const kutuSinir = (k) => [k.x, k.y, k.x + k.w, k.y + k.h];
// büyüteç çizgisi boyunca küçük kutular: ad çizginin üstüne gelmesin
const cizgiKutulari = ([x1, y1], [x2, y2]) => Array.from({ length: 41 }, (_, i) => { const x = x1 + ((x2 - x1) * i) / 40, y = y1 + ((y2 - y1) * i) / 40; return [x - 1, y - 1, x + 1, y + 1]; });

// a: dünya (Equal Earth; Türkiye büyüteçlerinde yok), b: Türkiye (il sınırları, komşu ülkeler, deniz), büyüteç çizgileri a→b→c
function buyutecPanelleri(d, L, alanlar, fs) {
  const { a, b, duzen } = L.paneller;
  const o = [];
  const deniz = d.renk.arka, kara = d.renk.yabanci;
  o.push(`<defs><clipPath id="panel-b"><rect x="${r(b.x)}" y="${r(b.y)}" width="${r(b.w)}" height="${r(b.h)}"/></clipPath></defs>`);

  // --- a: dünya ---
  let trK = null;
  if (a) {
    o.push(`<defs><clipPath id="panel-a"><rect x="${r(a.x)}" y="${r(a.y)}" width="${r(a.w)}" height="${r(a.h)}"/></clipPath></defs>`);
    const s = a.w / (EE_KAPSAM.x1 - EE_KAPSAM.x0);
    const fa = (lon, lat) => { const [x, y] = equalEarth(lon, lat); return [a.x + (x - EE_KAPSAM.x0) * s, a.y + (EE_KAPSAM.y1 - y) * s]; };
    let dunya = '', tr = '';
    for (const u of VERI.dunya.d110) { const p = yol(u.g, fa, 1); if (u.a3 === 'TUR') tr += p; else dunya += p; }
    let izgara = '';
    for (let lon = -180; lon <= 180; lon += 60) { let q = ''; for (let lat = DUNYA_ENLEM[0]; lat <= DUNYA_ENLEM[1]; lat += 2) { const [x, y] = fa(lon, lat); q += (q ? 'L' : 'M') + r(x) + ' ' + r(y); } izgara += q; }
    for (let lat = -30; lat <= 60; lat += 30) { const [x0, y] = fa(-180, lat), [x1] = fa(180, lat); izgara += `M${r(x0)} ${r(y)}L${r(x1)} ${r(y)}`; }
    o.push(`<g clip-path="url(#panel-a)"><rect x="${r(a.x)}" y="${r(a.y)}" width="${r(a.w)}" height="${r(a.h)}" fill="${deniz}"/>`);
    o.push(`<path d="${izgara}" stroke="#ffffff" stroke-width="0.4" fill="none" opacity="0.8"/>`);
    o.push(`<path d="${dunya}" fill="${kara}" stroke="#ffffff" stroke-width="0.25" stroke-linejoin="round"/><path d="${tr}" fill="${VURGU}" stroke="${VURGU}" stroke-width="0.3"/></g>`);
    o.push(`<rect x="${r(a.x)}" y="${r(a.y)}" width="${r(a.w)}" height="${r(a.h)}" fill="none" stroke="#555" stroke-width="0.6"/>`);
    const p1 = fa(TR_PANEL[0], TR_PANEL[3]), p2 = fa(TR_PANEL[2], TR_PANEL[1]);
    trK = { x: p1[0] - 1.5, y: p1[1] - 1.5, w: p2[0] - p1[0] + 3, h: p2[1] - p1[1] + 3 };
    o.push(`<rect x="${r(trK.x)}" y="${r(trK.y)}" width="${r(trK.w)}" height="${r(trK.h)}" fill="none" stroke="${VURGU}" stroke-width="0.9"/>`);
  }

  // --- b: Türkiye ---
  const fb = izdusum(TR_PANEL, b, 0, [0, 0]);
  // her panelin kapsam kutusu ve kutudan panele giden büyüteç çizgileri
  const dikey = duzen.endsWith('_dikey');
  const kapsamlar = alanlar.map((A) => {
    const gor = A.f.gorunum;
    const q1 = fb(gor[0], gor[3]), q2 = fb(gor[2], gor[1]);
    const K = { x: q1[0], y: q1[1], w: q2[0] - q1[0], h: q2[1] - q1[1] };
    // çizgi panelin başlık satırının üstünde biter, başlığın içinden geçmesin
    const k = kutuKoseleri(K), C = kutuKoseleri({ ...A.F, y: A.F.y - L.baslikH, h: A.F.h + L.baslikH });
    return { A, K, cizgiler: dikey ? [[k.al, C.ul], [k.ar, C.ur]] : [[k.ur, C.ul], [k.ar, C.al]] };   // dikey: b üstte; yatay: b solda
  });
  const adEngel = kapsamlar.flatMap(({ K, cizgiler }) => [kutuSinir(K), ...cizgiler.flatMap((c) => cizgiKutulari(...c))]);
  const ilAdlari = d.ogeler.kutu_adlari ? kapsamlar.map(({ A, K }) => kutuAdi(A.iller.map((k) => VERI.ilKod[k].ad), K, b, adEngel, fs)).join('') : '';
  const sec = new Set(d.iller);
  let komsuU = '', il = '', secili = '';
  for (const u of VERI.dunya.d50) if (u.a3 !== 'TUR') komsuU += yol(u.g, fb, 1);
  for (const x of VERI.iller) { const p = yol(x.gk, fb, 1); if (!sec.has(x.kod)) il += p; }
  secili = seciliIlYollari(d, fb);
  o.push(`<g clip-path="url(#panel-b)"><rect x="${r(b.x)}" y="${r(b.y)}" width="${r(b.w)}" height="${r(b.h)}" fill="${deniz}"/>`);
  o.push(`<path d="${komsuU}" fill="${kara}" stroke="${kara}" stroke-width="1" stroke-linejoin="round"/>`);
  o.push(`<path d="${il}" fill="${d.renk.komsu}" stroke="#ffffff" stroke-width="0.35" stroke-linejoin="round"/>`);
  o.push(secili);
  o.push(`<path d="${yol(VERI.ulke, fb, 1)}" fill="none" stroke="#7d7d77" stroke-width="0.5" stroke-linejoin="round"/>`);
  if (d.ogeler.deniz_adlari && b.w >= 150) {   // panel çok darsa deniz adları kenardan taşar
    // ad panelden taşmasın: yazı genişliğine göre panelin içine çekilir
    const dz = (lon, lat, t) => {
      const [x0, y] = fb(lon, lat);
      const yw = genislik(t, 5.8 * fs * PT) / 2 + 2;
      const x = Math.min(b.x + b.w - yw, Math.max(b.x + yw, x0));
      if (ilAdlari && adEngel.some((e) => kutuCakisir([x - yw, y - 5.8 * fs * PT, x + yw, y + 2], e))) return '';   // il adının altında kalmasın
      return metin(x, y, t, { boy: 5.8 * fs, italik: true, renk: '#4f6f8f' });
    };
    const [kd, ak, eg] = soz(d).deniz;
    o.push(dz(31.4, 41.95, kd), dz(30.9, 35.8, ak), dz(25.85, 39.55, eg));
  }
  o.push('</g>');
  o.push(`<rect x="${r(b.x)}" y="${r(b.y)}" width="${r(b.w)}" height="${r(b.h)}" fill="none" stroke="#555" stroke-width="0.6"/>`);
  // a'daki Türkiye kutusundan b'ye çizgiler
  const B = kutuKoseleri(b);
  const K1 = trK && kutuKoseleri(trK);
  if (K1) {
    const cz = dikey ? [[K1.ur, B.ul], [K1.ar, B.al]] : [[K1.al, B.ul], [K1.ar, B.ur]];   // dikey: a solda; yatay: a üstte
    for (const [p, q] of cz) o.push(kesik(...p, ...q));
    if (d.ogeler.kutu_adlari) o.push(kutuAdi(['Türkiye'], trK, a, cz.flatMap((c) => cizgiKutulari(...c)), fs));
  }
  for (const { K, cizgiler } of kapsamlar) {
    o.push(`<rect x="${r(K.x)}" y="${r(K.y)}" width="${r(K.w)}" height="${r(K.h)}" fill="none" stroke="${VURGU}" stroke-width="0.9"/>`);
    for (const [p, q] of cizgiler) o.push(kesik(...p, ...q));
  }
  o.push(ilAdlari);
  if (a) o.push(panelHarfi(d, a, 0, fs));
  o.push(panelHarfi(d, b, a ? 1 : 0, fs));
  return o.join('');
}

function sar(o, W, H, d, ui) {
  // cm birimi: Illustrator birimsiz değeri 72 dpi sayıp şekli büyük açar; Inkscape/Word cm'yi doğru okur
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${(W / CM).toFixed(3)}cm" height="${(H / CM).toFixed(3)}cm" viewBox="0 0 ${r(W)} ${r(H)}" font-family="${d.yazi_gom ? FONT_GOMULU : FONT_SISTEM}">${d.yazi_gom && !ui ? `<style>${FONT_CSS}</style>` : ''}${o.join('')}</svg>`;
}

// ---------- lejant ----------
// serbest: haritanın altındaki şeritte çerçevesiz, maxW'ye sığacak kadar sütunlu
function lejant(d, ilceler, fs, { maxW = Infinity, serbest = false } = {}) {
  const boy = 6.6 * fs, px = boy * PT;
  const satirH = px * 1.55;
  const kutuW = px * 1.6, kutuH = px * 0.95;
  const toplam = {};
  for (const c of ilceler) {
    const e = d.ilceler[c.anahtar];
    if (e?.tabaka) toplam[e.tabaka] = (toplam[e.tabaka] || 0) + (Number(e.n) || 0);
  }
  const satirlar = [];
  const deger = degerMi(d);
  const baslik = deger ? d.sayisal.baslik : d.lejant.baslik;   // aşağıda başlık olarak bu kullanılır
  if (deger) {
    // sınıflar küçükten büyüğe; boş birim "veri yok" satırıyla
    const s = boyaHazirla(d, ilceler).sinif;
    const etiket = sinifEtiketleri(s.sinirlar, d.sayisal.ondalik, soz(d).ondalik, d.sayisal.birim);
    etiket.forEach((ad, i) => satirlar.push({ tip: 'kutu', renk: s.renkler[i], ad }));
    if (d.sayisal.veri_yok && ilceler.some((c) => !Number.isFinite(d.ilceler[c.anahtar]?.deger))) satirlar.push({ tip: 'kutu', renk: d.renk.bos, ad: d.sayisal.veri_yok });
  } else {
    const kullanilan = new Set(ilceler.map((c) => d.ilceler[c.anahtar]?.tabaka).filter(Boolean));
    for (const t of d.tabakalar) {
      if (!d.lejant.kullanilmayan && !kullanilan.has(t.ad)) continue;
      const n = toplam[t.ad];
      satirlar.push({ tip: 'kutu', renk: t.renk, ad: t.ad + (d.lejant.n && n ? ` (n = ${n})` : '') });
    }
    if (d.lejant.bos) satirlar.push({ tip: 'kutu', renk: d.renk.bos, ad: d.lejant.bos });
  }
  const sayi = {};
  for (const p of d.noktalar) sayi[p.grup] = (sayi[p.grup] || 0) + 1;
  for (const g of d.gruplar) if (sayi[g.ad]) satirlar.push({ tip: 'nokta', g, ad: g.ad + (d.lejant.n ? ` (n = ${sayi[g.ad]})` : '') });
  if (d.lejant.sinirlar && turkiyeMi(d)) satirlar.push({ tip: 'cizgi', w: 0.5, renk: d.renk.ilce_sinir, ad: soz(d).ilSiniri });
  else if (d.lejant.sinirlar) {
    // tüm iller aynı renkteyse tek satır, değilse her renk için il adlarıyla bir satır
    const renkIller = new Map();
    for (const k of d.iller) {
      const rk = ilSinirRengi(d, k).toLowerCase();
      if (!renkIller.has(rk)) renkIller.set(rk, []);
      renkIller.get(rk).push(VERI.ilKod[k].ad);
    }
    if (renkIller.size <= 1) satirlar.push({ tip: 'cizgi', w: d.il_sinir_w, renk: [...renkIller.keys()][0] || d.renk.il_sinir, ad: soz(d).ilSiniri });
    else for (const [rk, adlar] of renkIller) satirlar.push({ tip: 'cizgi', w: d.il_sinir_w, renk: rk, ad: `${soz(d).ilSiniri} (${adlar.join(', ')})` });
    satirlar.push({ tip: 'cizgi', w: 0.5, renk: d.renk.ilce_sinir, ad: soz(d).ilceSiniri });
  }
  const pad = serbest ? 0 : 5;
  const baslikPx = px * 1.04;
  const baslikW = baslik ? genislik(baslik, baslikPx, true) : 0;
  const sutunW = Math.max(0, ...satirlar.map((s) => genislik(s.ad, px))) + kutuW + 5;
  const sutunAra = 14;
  let ns = 1;
  if (serbest && satirlar.length > 1) {
    ns = Math.max(1, Math.min(satirlar.length, Math.floor((maxW + sutunAra) / (sutunW + sutunAra))));
    ns = Math.ceil(satirlar.length / Math.ceil(satirlar.length / ns));   // sütunlar dengeli dolsun
  }
  const nr = Math.ceil(satirlar.length / ns);
  const w = Math.max(baslikW, ns * sutunW + (ns - 1) * sutunAra) + pad * 2;
  let y0 = pad;
  const o = [];
  if (baslik) { o.push(metin(pad, y0 + baslikPx * 0.8, baslik, { boy: boy * 1.04, kalin: true, hiza: 'start', renk: '#1a1a1a' })); y0 += baslikPx * 1.5; }
  satirlar.forEach((s, i) => {
    const x = pad + Math.floor(i / nr) * (sutunW + sutunAra);
    const cy = y0 + (i % nr) * satirH + satirH / 2 - 1;
    if (s.tip === 'kutu') o.push(`<rect x="${r(x)}" y="${r(cy - kutuH / 2)}" width="${r(kutuW)}" height="${r(kutuH)}" fill="${s.renk}" stroke="#8a8a8a" stroke-width="0.5"/>`);
    else if (s.tip === 'nokta') o.push(isaret(s.g.sekil, x + kutuW / 2, cy, s.g.boyut * PT, s.g.renk, s.g.kontur || '#ffffff', 0.6));
    else o.push(`<path d="M${r(x)} ${r(cy)}h${r(kutuW)}" stroke="${s.renk}" stroke-width="${s.w}"/>`);
    o.push(metin(x + kutuW + 5, cy + px * 0.36, s.ad, { boy, hiza: 'start', renk: '#1a1a1a' }));
  });
  const h = y0 + nr * satirH + (serbest ? 0 : pad - 2);
  const zemin = serbest ? '' : `<rect x="0" y="0" width="${r(w)}" height="${r(h)}" fill="#ffffff" fill-opacity="0.94" stroke="#9a9a94" stroke-width="0.6"/>`;
  return { w, h, svg: zemin + o.join('') };
}

// Konum eki ve Türkiye panelinde seçili iller: iller farklı sınır renkleri almışsa her il kendi renginde, yoksa vurgu renginde
function seciliIlYollari(d, f, kw = 0.35) {
  const renkler = new Set(d.iller.map((k) => ilSinirRengi(d, k).toLowerCase()));
  if (renkler.size <= 1) {
    const p = d.iller.map((k) => yol(VERI.ilKod[k].gk, f, 1)).join('');
    return `<path d="${p}" fill="${VURGU}" stroke="#ffffff" stroke-width="${kw}" stroke-linejoin="round"/>`;
  }
  return d.iller.map((k) => `<path d="${yol(VERI.ilKod[k].gk, f, 1)}" fill="${ilSinirRengi(d, k)}" stroke="#ffffff" stroke-width="${kw}" stroke-linejoin="round"/>`).join('');
}

export function ilSinirRengi(d, kod) {
  return d.il_sinir_renk?.[kod] || d.renk.il_sinir || '#222222';
}

// ---------- konum eki (Türkiye) ----------
function inset(d, w, fs) {
  const c = Math.cos((39 * Math.PI) / 180);
  const kw = TR_KUTU[2] - TR_KUTU[0], kh = TR_KUTU[3] - TR_KUTU[1];
  const pad = 4;
  const iw = w - pad * 2;
  const k = iw / (kw * c);
  const ih = kh * k;
  const bas = d.ogeler.inset_baslik ? 6 * fs * PT * 1.3 : 0;
  const f = (lon, lat) => [pad + (lon - TR_KUTU[0]) * c * k, bas + pad + (TR_KUTU[3] - lat) * k];
  const sec = new Set(d.iller);
  let gri = '';
  for (const il of VERI.iller) if (!sec.has(il.kod)) gri += yol(il.gk, f, 1);
  const h = ih + pad * 2 + bas;
  let s = `<rect x="0" y="0" width="${r(w)}" height="${r(h)}" fill="#ffffff" stroke="#555" stroke-width="0.6"/>`;
  s += `<path d="${gri}" fill="#e2e2dd" stroke="#ffffff" stroke-width="0.25"/>`;
  s += `<path d="${yol(VERI.ulke, f, 1)}" fill="none" stroke="#8a8a84" stroke-width="0.5"/>`;
  s += seciliIlYollari(d, f, 0.4);
  if (d.ogeler.inset_baslik) s += metin(pad + 1, pad + 6 * fs * PT * 0.9, d.ogeler.inset_baslik, { boy: 6 * fs, kalin: true, hiza: 'start', renk: '#444' });
  return { w, h, svg: s };
}

// ---------- ölçek çubuğu ----------
const GUZEL_KM = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500];
function olcek(d, f, F, fs) {
  const boy = 6 * fs, px = boy * PT;
  const fmt = (v) => (Number.isInteger(v) ? String(v) : String(v).replace('.', soz(d).ondalik));
  // çubuğun yarısı, orta ve uç sayılarının yan yana sığacağı kadar uzun olmalı
  const sigar = (v) => (v * f.kmPx) / 2 >= (genislik(fmt(v / 2), px) + genislik(fmt(v), px)) / 2 + 4;
  let km = d.ogeler.olcek_km;
  if (!km) {
    const hedef = (F.w * 0.2) / f.kmPx;
    const adaylar = GUZEL_KM.filter(sigar);
    km = (adaylar.length ? adaylar : GUZEL_KM).reduce((a, b) => (Math.abs(b - hedef) < Math.abs(a - hedef) ? b : a));
  }
  const L = km * f.kmPx;
  const ortaYaz = sigar(km);
  const bh = 3.2;
  const top = px + 2;
  let s = '';
  const parca = 4;
  for (let i = 0; i < parca; i++) s += `<rect x="${r((L * i) / parca)}" y="${r(top)}" width="${r(L / parca)}" height="${bh}" fill="${i % 2 ? '#ffffff' : '#222'}" stroke="#222" stroke-width="0.5"/>`;
  s += metin(0, px, '0', { boy, renk: '#222' });
  if (ortaYaz) s += metin(L / 2, px, fmt(km / 2), { boy, renk: '#222' });
  s += metin(L, px, fmt(km), { boy, renk: '#222' });
  s += metin(L + genislik(fmt(km), px) / 2 + 3, top + bh, 'km', { boy, renk: '#222', hiza: 'start' });
  return { w: L + 20, h: top + bh + 1, svg: s };
}

// ---------- kuzey oku ----------
function kuzey(d, fs) {
  const w = 12 * fs, h = 20 * fs;
  const px = 8 * fs * PT;
  const ty = px * 0.95;
  const top = ty + 2;
  const s =
    metin(w / 2, ty, soz(d).kuzey, { boy: 8 * fs, kalin: true, renk: '#222' }) +
    `<path d="M${r(w / 2)} ${r(top)}L${r(w)} ${r(top + h)}L${r(w / 2)} ${r(top + h * 0.72)}Z" fill="#ffffff" stroke="#222" stroke-width="0.7" stroke-linejoin="round"/>` +
    `<path d="M${r(w / 2)} ${r(top)}L0 ${r(top + h)}L${r(w / 2)} ${r(top + h * 0.72)}Z" fill="#222" stroke="#222" stroke-width="0.7" stroke-linejoin="round"/>`;
  return { w, h: top + h, svg: s };
}
