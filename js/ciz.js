// Haritayı SVG metni olarak çizer. Aynı fonksiyon ekranda (ui=true: tıklanır/sürüklenir öğeler) ve
// dışa aktarmada (ui=false: temiz SVG) kullanılır.
import { VERI, seciliIlceler } from './veri.js';
import { izdusum, yol, birlesikKutu, oranliYukseklik, kutularKesisir, dms, guzelAdim, dikdortgeneKirp, alanMerkez, cokgenIcinde } from './geo.js';

export const PT = 4 / 3;          // 1 pt = 4/3 px (96 dpi)
export const CM = 96 / 2.54;      // 1 cm kaç px
const FONT = 'Arial, Helvetica, sans-serif';
const TR_KUTU = [25.6, 35.75, 44.9, 42.15];

const r = (v) => (Math.round(v * 100) / 100).toString();
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

let _olcCtx = null;
export function genislik(s, boyPx, kalin = false) {
  if (!_olcCtx) _olcCtx = document.createElement('canvas').getContext('2d');
  _olcCtx.font = `${kalin ? 'bold ' : ''}${boyPx}px Arial, Helvetica, sans-serif`;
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
export function yerlesimHesapla(d) {
  const fs = d.yazi;
  const W = d.boyut.gen * CM;
  const kor = d.ogeler.koordinat;
  const ml = kor ? 40 * fs : 3, mr = kor ? 8 : 3, mt = kor ? 8 : 3;
  const kaynakH = d.kaynak ? 13 * fs : 0;
  const mb = (kor ? 15 * fs : 3) + kaynakH;
  const kutular = d.iller.map((k) => VERI.ilKod[k]?.bbox).filter(Boolean);
  const kutu = birlesikKutu(kutular);
  const fw = W - ml - mr;
  let H;
  if (d.boyut.oto && kutu) {
    let fh = oranliYukseklik(kutu, fw, d.gorunum.pay);
    fh = Math.max(5 * CM, Math.min(24 * CM, fh));
    H = fh + mt + mb;
  } else H = d.boyut.yuk * CM;
  const cerceve = { x: ml, y: mt, w: fw, h: H - mt - mb };
  return { W, H, cerceve, kutu, kaynakY: H - 4 * fs };
}

// ---------- ana çizim ----------
export function ciz(d, ui = null) {
  const L = yerlesimHesapla(d);
  const { W, H, cerceve: F } = L;
  const fs = d.yazi;
  const da = (s) => (ui ? ` ${s}` : '');
  const o = [];
  o.push(`<rect x="0" y="0" width="${r(W)}" height="${r(H)}" fill="#ffffff"/>`);
  o.push(`<defs><clipPath id="cerceve"><rect x="${r(F.x)}" y="${r(F.y)}" width="${r(F.w)}" height="${r(F.h)}"/></clipPath></defs>`);

  if (!L.kutu) {
    o.push(`<rect x="${r(F.x)}" y="${r(F.y)}" width="${r(F.w)}" height="${r(F.h)}" fill="${d.renk.arka}" stroke="#999" stroke-dasharray="4 3"/>`);
    o.push(metin(W / 2, H / 2, 'Soldan bir il seçin', { boy: 10, renk: '#777' }));
    return { svg: sar(o, W, H), W, H, f: null, L };
  }

  const f = izdusum(L.kutu, F, d.gorunum.pay, d.gorunum.ofset);
  const gor = f.gorunum;
  const seciliKod = new Set(d.iller);
  const ilceler = seciliIlceler(d.iller);
  const tabakaRenk = Object.fromEntries(d.tabakalar.map((t) => [t.ad, t.renk]));

  // --- harita gövdesi (çerçeveye kırpılmış) ---
  o.push(`<g clip-path="url(#cerceve)"${da('data-harita="1"')}>`);
  o.push(`<rect x="${r(F.x)}" y="${r(F.y)}" width="${r(F.w)}" height="${r(F.h)}" fill="${d.renk.arka}"${da('data-zemin="1"')}/>`);
  // komşu iller
  let komsuYol = '';
  for (const il of VERI.iller) {
    if (seciliKod.has(il.kod) || !kutularKesisir(il.bbox, gor)) continue;
    komsuYol += yol(il.g, f, 1);
  }
  if (komsuYol) o.push(`<path d="${komsuYol}" fill="${d.renk.komsu}" stroke="#b5b5b0" stroke-width="0.5" stroke-linejoin="round"${da('data-zemin="1"')}/>`);
  // ilçeler (dolgu)
  for (const c of ilceler) {
    const e = d.ilceler[c.anahtar] || {};
    const renk = (e.tabaka && tabakaRenk[e.tabaka]) || d.renk.bos;
    const secili = ui && ui.secili === c.anahtar;
    o.push(`<path d="${yol(c.g, f, 2)}" fill="${renk}" stroke="#8a8a8a" stroke-width="0.5" stroke-linejoin="round"${da(`data-ilce="${esc(c.anahtar)}" class="ilce${secili ? ' secili' : ''}"`)}/>`);
  }
  // il sınırları
  for (const k of d.iller) o.push(`<path d="${yol(VERI.ilKod[k].g, f, 2)}" fill="none" stroke="#222" stroke-width="1.2" stroke-linejoin="round" pointer-events="none"/>`);
  if (ui && ui.secili) {
    const c = ilceler.find((x) => x.anahtar === ui.secili);
    if (c) o.push(`<path d="${yol(c.g, f, 2)}" fill="none" stroke="#1f6fb2" stroke-width="2" stroke-dasharray="5 3" pointer-events="none"/>`);
  }
  // ızgara
  const adimX = guzelAdim(gor[2] - gor[0], 4), adimY = guzelAdim(gor[3] - gor[1], 4);
  if (d.ogeler.koordinat && d.ogeler.izgara) {
    let g = '';
    for (let lon = Math.ceil(gor[0] / adimX) * adimX; lon <= gor[2]; lon += adimX) { const x = f(lon, 0)[0]; g += `M${r(x)} ${r(F.y)}V${r(F.y + F.h)}`; }
    for (let lat = Math.ceil(gor[1] / adimY) * adimY; lat <= gor[3]; lat += adimY) { const y = f(0, lat)[1]; g += `M${r(F.x)} ${r(y)}H${r(F.x + F.w)}`; }
    o.push(`<path d="${g}" stroke="#9a9a94" stroke-width="0.4" stroke-dasharray="2 2" fill="none" pointer-events="none"/>`);
  }
  // komşu il adları
  if (d.ogeler.komsu_etiket) {
    for (const il of VERI.iller) {
      if (seciliKod.has(il.kod)) continue;
      const k = d.komsu[il.ad] || {};
      if (k.gizli) continue;
      if (!k.konum && !kutularKesisir(il.bbox, gor)) continue;
      let x, y;
      if (k.konum) [x, y] = f(k.konum[0], k.konum[1]);
      else {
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
        const tw = genislik(il.ad.toLocaleUpperCase('tr'), 6.4 * fs * PT);
        if (!en || en.alan < tw * tw * 0.9) continue;
        const ll = f.ters(en.x, en.y);
        if (!cokgenIcinde(ll[0], ll[1], il.g)) continue;
        [x, y] = [en.x, en.y];
      }
      o.push(`<g transform="translate(${r(x)},${r(y)})"${da(`data-surukle="komsu:${esc(il.ad)}" class="suruklenir"`)}>${metin(0, 0, il.ad.toLocaleUpperCase('tr'), { boy: 6.4 * fs, renk: '#8a8a84', italik: false })}</g>`);
    }
  }
  // örnekleme noktaları
  const grupMap = Object.fromEntries(d.gruplar.map((g) => [g.ad, g]));
  d.noktalar.forEach((p, i) => {
    const g = grupMap[p.grup] || d.gruplar[0];
    const [x, y] = f(p.lon, p.lat);
    const s = g.boyut * PT;
    const isr = isaret(g.sekil, x, y, s, g.renk, g.kontur || '#ffffff', 0.6);
    o.push(ui ? `<g data-surukle="nokta:${i}" class="suruklenir nokta">${isr}</g>` : isr);
    if (d.ogeler.nokta_etiketi && p.ad) o.push(metin(x + s * 0.7, y + s * 0.3, p.ad, { boy: 5.4 * fs, hiza: 'start', halo: true }));
  });
  // ilçe etiketleri
  const mod = d.ogeler.ilce_adlari;
  if (mod !== 'yok') {
    const kilavuz = [], etiketler = [];
    for (const c of ilceler) {
      const e = d.ilceler[c.anahtar] || {};
      const ornekli = !!e.tabaka;
      if (mod === 'ornekli' && !ornekli) continue;
      const p = e.konum || c.p;
      const [x, y] = f(p[0], p[1]);
      const ad = e.etiket || c.ad;
      const nVar = d.ogeler.n_etiketi && e.n !== undefined && e.n !== null && e.n !== '';
      const satirlar = ad.split('\n');
      const boy = 6.6 * fs;
      const satirH = boy * PT * 1.1;
      const topH = satirH * (satirlar.length + (nVar ? 1 : 0));
      let ic = '';
      let yy = -topH / 2 + satirH * 0.78;
      for (const s of satirlar) {
        ic += metin(0, yy, s, { boy, kalin: ornekli, renk: ornekli ? '#1a1a1a' : '#555', halo: true });
        yy += satirH;
      }
      if (nVar) ic += metin(0, yy, `n = ${e.n}`, { boy: boy * 0.9, renk: '#1a1a1a', halo: true });
      if (e.konum && d.ogeler.kilavuz) {
        const [px, py] = f(c.p[0], c.p[1]);
        const dist = Math.hypot(px - x, py - y);
        if (dist > 16 * fs) {
          // çizgi etiketin kenarında bitsin
          const tw = Math.max(...satirlar.map((s) => genislik(s, boy * PT, ornekli))) / 2 + 2;
          const th = topH / 2 + 1;
          const ux = (px - x) / dist, uy = (py - y) / dist;
          const t = Math.min(tw / Math.abs(ux || 1e-9), th / Math.abs(uy || 1e-9));
          kilavuz.push(`<path d="M${r(px)} ${r(py)}L${r(x + ux * t)} ${r(y + uy * t)}" stroke="#444" stroke-width="0.6" fill="none"/><circle cx="${r(px)}" cy="${r(py)}" r="1.1" fill="#444"/>`);
        }
      }
      etiketler.push(`<g transform="translate(${r(x)},${r(y)})"${da(`data-surukle="etiket:${esc(c.anahtar)}" class="suruklenir"`)}>${ic}</g>`);
    }
    o.push(`<g pointer-events="none">${kilavuz.join('')}</g>`);
    o.push(etiketler.join(''));
  }
  o.push('</g>');

  // çerçeve
  o.push(`<rect x="${r(F.x)}" y="${r(F.y)}" width="${r(F.w)}" height="${r(F.h)}" fill="none" stroke="#333" stroke-width="0.8" pointer-events="none"/>`);
  // koordinat çentikleri
  if (d.ogeler.koordinat) {
    let cent = '';
    const etk = [];
    for (let lon = Math.ceil(gor[0] / adimX - 1e-9) * adimX; lon <= gor[2] + 1e-9; lon += adimX) {
      const x = f(lon, 0)[0];
      if (x < F.x + 2 || x > F.x + F.w - 2) continue;
      cent += `M${r(x)} ${r(F.y + F.h)}v3M${r(x)} ${r(F.y)}v-3`;
      etk.push(metin(x, F.y + F.h + 4 + 6 * PT * fs, dms(lon, 'lon'), { boy: 6 * fs, renk: '#333' }));
    }
    for (let lat = Math.ceil(gor[1] / adimY - 1e-9) * adimY; lat <= gor[3] + 1e-9; lat += adimY) {
      const y = f(0, lat)[1];
      if (y < F.y + 2 || y > F.y + F.h - 2) continue;
      cent += `M${r(F.x)} ${r(y)}h-3M${r(F.x + F.w)} ${r(y)}h3`;
      etk.push(metin(F.x - 5, y + 2.2 * fs, dms(lat, 'lat'), { boy: 6 * fs, renk: '#333', hiza: 'end' }));
    }
    o.push(`<path d="${cent}" stroke="#333" stroke-width="0.6" fill="none"/>`, ...etk);
  }

  // --- yüzen öğeler ---
  const ogeler = {};
  if (d.lejant.acik) ogeler.lejant = lejant(d, ilceler, fs);
  if (d.ogeler.inset) ogeler.inset = inset(d, F.w * d.inset_gen, fs);
  if (d.ogeler.olcek) ogeler.olcek = olcek(d, f, F, fs);
  if (d.ogeler.kuzey) ogeler.kuzey = kuzey(fs);
  const konum = yuzenYerlestir(d, ogeler, F, f);
  for (const ad of ['inset', 'lejant', 'olcek', 'kuzey']) {
    if (!ogeler[ad]) continue;
    const [x, y] = konum[ad];
    o.push(`<g transform="translate(${r(x)},${r(y)})"${da(`data-surukle="oge:${ad}" class="suruklenir"`)}>${ogeler[ad].svg}</g>`);
  }
  if (d.kaynak) o.push(metin(F.x, L.kaynakY, d.kaynak, { boy: 5.8 * fs, renk: '#555', hiza: 'start' }));

  return { svg: sar(o, W, H), W, H, f, L };
}

// Elle taşınmamış öğeleri köşelere yerleştir: lejant ve konum eki çalışma alanını en az örten köşeye,
// kuzey oku boş bir üst köşeye, ölçek boş bir alt köşeye (doluysa komşu öğenin yanına).
function yuzenYerlestir(d, ogeler, F, f) {
  const pad = 6;
  const kose = (ad, w, h) => ({
    UL: [F.x + pad, F.y + pad], UR: [F.x + F.w - w - pad, F.y + pad],
    AL: [F.x + pad, F.y + F.h - h - pad], AR: [F.x + F.w - w - pad, F.y + F.h - h - pad],
  }[ad]);
  const alan = d.iller.map((k) => VERI.ilKod[k].g);
  const doluluk = (x, y, w, h) => {
    let ic = 0, n = 0;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const ll = f.ters(x + ((i + 0.5) / 8) * w, y + ((j + 0.5) / 8) * h);
      if (alan.some((g) => cokgenIcinde(ll[0], ll[1], g))) ic++;
      n++;
    }
    return ic / n;
  };
  const sonuc = {}, dolu = {};
  // elle konmuş öğeler: bulunduğu köşeyi doldurur
  for (const [ad, o] of Object.entries(ogeler)) {
    const p = d.yerlesim[ad];
    if (!p) continue;
    const x = F.x + p[0] * F.w, y = F.y + p[1] * F.h;
    sonuc[ad] = [x, y];
    const k = (y + o.h / 2 < F.y + F.h / 2 ? 'U' : 'A') + (x + o.w / 2 < F.x + F.w / 2 ? 'L' : 'R');
    dolu[k] = ad;
  }
  for (const [ad, sira] of [['lejant', ['UL', 'UR', 'AL', 'AR']], ['inset', ['AR', 'AL', 'UR', 'UL']]]) {
    const o = ogeler[ad];
    if (!o || sonuc[ad]) continue;
    let en = null;
    for (const k of sira) {
      if (dolu[k]) continue;
      const [x, y] = kose(k, o.w, o.h);
      const s = doluluk(x, y, o.w, o.h) + sira.indexOf(k) * 0.01;
      if (!en || s < en.s) en = { k, s, p: [x, y] };
    }
    if (en) { sonuc[ad] = en.p; dolu[en.k] = ad; }
    else sonuc[ad] = kose(sira[0], o.w, o.h);
  }
  const yanina = (ad, tercih, yon) => {
    const o = ogeler[ad];
    if (!o || sonuc[ad]) return;
    const bos = tercih.find((k) => !dolu[k]);
    if (bos) { const [x, y] = kose(bos, o.w, o.h); sonuc[ad] = [x + (bos.endsWith('L') ? 4 : -4), y + (bos.startsWith('U') ? 2 : 0)]; dolu[bos] = ad; return; }
    const k = tercih[0], komsu = ogeler[dolu[k]], kp = sonuc[dolu[k]];
    if (yon === 'yatay') sonuc[ad] = [k.endsWith('R') ? kp[0] - o.w - 8 : kp[0] + komsu.w + 8, kose(k, o.w, o.h)[1] + 2];
    else sonuc[ad] = [kose(k, o.w, o.h)[0] + 4, k.startsWith('A') ? kp[1] - o.h - 8 : kp[1] + komsu.h + 8];
  };
  yanina('kuzey', ['UR', 'UL'], 'yatay');
  yanina('olcek', ['AL', 'AR'], 'dikey');
  return sonuc;
}

function sar(o, W, H) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${r(W)}" height="${r(H)}" viewBox="0 0 ${r(W)} ${r(H)}" font-family="${FONT}">${o.join('')}</svg>`;
}

// ---------- lejant ----------
function lejant(d, ilceler, fs) {
  const boy = 6.6 * fs, px = boy * PT;
  const satirH = px * 1.55;
  const kutuW = px * 1.6, kutuH = px * 0.95;
  const toplam = {};
  for (const c of ilceler) {
    const e = d.ilceler[c.anahtar];
    if (e?.tabaka) toplam[e.tabaka] = (toplam[e.tabaka] || 0) + (Number(e.n) || 0);
  }
  const satirlar = [];
  for (const t of d.tabakalar) {
    const n = toplam[t.ad];
    satirlar.push({ tip: 'kutu', renk: t.renk, ad: t.ad + (d.lejant.n && n ? ` (n = ${n})` : '') });
  }
  if (d.lejant.bos) satirlar.push({ tip: 'kutu', renk: d.renk.bos, ad: d.lejant.bos });
  const sayi = {};
  for (const p of d.noktalar) sayi[p.grup] = (sayi[p.grup] || 0) + 1;
  for (const g of d.gruplar) if (sayi[g.ad]) satirlar.push({ tip: 'nokta', g, ad: g.ad + (d.lejant.n ? ` (n = ${sayi[g.ad]})` : '') });
  if (d.lejant.sinirlar) {
    satirlar.push({ tip: 'cizgi', w: 1.2, renk: '#222', ad: 'İl sınırı' });
    satirlar.push({ tip: 'cizgi', w: 0.5, renk: '#8a8a8a', ad: 'İlçe sınırı' });
  }
  const pad = 5;
  const baslikPx = px * 1.04;
  const baslikW = d.lejant.baslik ? genislik(d.lejant.baslik, baslikPx, true) : 0;
  const satirW = Math.max(0, ...satirlar.map((s) => genislik(s.ad, px))) + kutuW + 5;
  const w = Math.max(baslikW, satirW) + pad * 2;
  let y = pad;
  const o = [];
  if (d.lejant.baslik) { o.push(metin(pad, y + baslikPx * 0.8, d.lejant.baslik, { boy: boy * 1.04, kalin: true, hiza: 'start', renk: '#1a1a1a' })); y += baslikPx * 1.5; }
  for (const s of satirlar) {
    const cy = y + satirH / 2 - 1;
    if (s.tip === 'kutu') o.push(`<rect x="${r(pad)}" y="${r(cy - kutuH / 2)}" width="${r(kutuW)}" height="${r(kutuH)}" fill="${s.renk}" stroke="#8a8a8a" stroke-width="0.5"/>`);
    else if (s.tip === 'nokta') o.push(isaret(s.g.sekil, pad + kutuW / 2, cy, s.g.boyut * PT, s.g.renk, s.g.kontur || '#ffffff', 0.6));
    else o.push(`<path d="M${r(pad)} ${r(cy)}h${r(kutuW)}" stroke="${s.renk}" stroke-width="${s.w}"/>`);
    o.push(metin(pad + kutuW + 5, cy + px * 0.36, s.ad, { boy, hiza: 'start', renk: '#1a1a1a' }));
    y += satirH;
  }
  const h = y + pad - 2;
  return { w, h, svg: `<rect x="0" y="0" width="${r(w)}" height="${r(h)}" fill="#ffffff" fill-opacity="0.94" stroke="#9a9a94" stroke-width="0.6"/>${o.join('')}` };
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
  let gri = '', kir = '';
  for (const il of VERI.iller) {
    const p = yol(il.gk, f, 1);
    if (sec.has(il.kod)) kir += p; else gri += p;
  }
  const h = ih + pad * 2 + bas;
  let s = `<rect x="0" y="0" width="${r(w)}" height="${r(h)}" fill="#ffffff" stroke="#555" stroke-width="0.6"/>`;
  s += `<path d="${gri}" fill="#e2e2dd" stroke="#ffffff" stroke-width="0.25"/>`;
  s += `<path d="${yol(VERI.ulke, f, 1)}" fill="none" stroke="#8a8a84" stroke-width="0.5"/>`;
  s += `<path d="${kir}" fill="#b2182b" stroke="#7a1020" stroke-width="0.4"/>`;
  if (d.ogeler.inset_baslik) s += metin(pad + 1, pad + 6 * fs * PT * 0.9, d.ogeler.inset_baslik, { boy: 6 * fs, kalin: true, hiza: 'start', renk: '#444' });
  return { w, h, svg: s };
}

// ---------- ölçek çubuğu ----------
const GUZEL_KM = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500];
function olcek(d, f, F, fs) {
  let km = d.ogeler.olcek_km;
  if (!km) {
    const hedef = (F.w * 0.2) / f.kmPx;
    km = GUZEL_KM.reduce((a, b) => (Math.abs(b - hedef) < Math.abs(a - hedef) ? b : a));
  }
  const L = km * f.kmPx;
  const boy = 6 * fs, px = boy * PT;
  const bh = 3.2;
  const top = px + 2;
  let s = '';
  const parca = 4;
  for (let i = 0; i < parca; i++) s += `<rect x="${r((L * i) / parca)}" y="${r(top)}" width="${r(L / parca)}" height="${bh}" fill="${i % 2 ? '#ffffff' : '#222'}" stroke="#222" stroke-width="0.5"/>`;
  const fmt = (v) => (Number.isInteger(v) ? String(v) : String(v).replace('.', ','));
  s += metin(0, px, '0', { boy, renk: '#222' });
  s += metin(L / 2, px, fmt(km / 2), { boy, renk: '#222' });
  s += metin(L, px, fmt(km), { boy, renk: '#222' });
  s += metin(L + genislik(fmt(km), px) / 2 + 3, top + bh, 'km', { boy, renk: '#222', hiza: 'start' });
  return { w: L + 20, h: top + bh + 1, svg: s };
}

// ---------- kuzey oku ----------
function kuzey(fs) {
  const w = 12 * fs, h = 20 * fs;
  const px = 8 * fs * PT;
  const ty = px * 0.95;
  const top = ty + 2;
  const s =
    metin(w / 2, ty, 'K', { boy: 8 * fs, kalin: true, renk: '#222' }) +
    `<path d="M${r(w / 2)} ${r(top)}L${r(w)} ${r(top + h)}L${r(w / 2)} ${r(top + h * 0.72)}Z" fill="#ffffff" stroke="#222" stroke-width="0.7" stroke-linejoin="round"/>` +
    `<path d="M${r(w / 2)} ${r(top)}L0 ${r(top + h)}L${r(w / 2)} ${r(top + h * 0.72)}Z" fill="#222" stroke="#222" stroke-width="0.7" stroke-linejoin="round"/>`;
  return { w, h: top + h, svg: s };
}
