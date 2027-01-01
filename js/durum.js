// Harita durumu: varsayılanlar, ayar dosyası (harita.py harita_ayar.json ile uyumlu) okuma/yazma.
import { SAYISAL_PALETLER } from './sinif.js?v=9c1b72e1c8';
import { VERI, ilBul, ilceAdaylari, ilceleriYukle, seciliIlceler, turkiyeMi, birimAnahtariMi, ilBirimleri } from './veri.js?v=9c1b72e1c8';

export const SURUM = '0.2.1';

export const PALETLER = {
  'Risk (kırmızı→mavi)': ['#b2182b', '#ef8a62', '#fddbc7', '#92c5de', '#4393c3'],
  'Sıralı (mavi)': ['#08519c', '#3182bd', '#6baed6', '#bdd7e7', '#eff3ff'],
  'Sıralı (yeşil)': ['#006d2c', '#31a354', '#74c476', '#bae4b3', '#edf8e9'],
  'Kategorik (Okabe-Ito)': ['#E69F00', '#56B4E9', '#009E73', '#F0E442', '#0072B2', '#D55E00', '#CC79A7'],
};

export const NOKTA_RENKLERI = ['#1d1d1b', '#0072B2', '#D55E00', '#009E73', '#CC79A7', '#E69F00', '#56B4E9'];
// il sınırları için ayırt edilebilir koyu renkler (Okabe-Ito'dan; renk körlüğüne dayanıklı)
export const SINIR_RENKLERI = ['#0072B2', '#D55E00', '#009E73', '#CC79A7', '#1d1d1b', '#E69F00', '#56B4E9'];
export const NOKTA_SEKILLERI = ['daire', 'ucgen', 'kare', 'elmas'];

export function varsayilan() {
  return {
    surum: SURUM,
    dil: 'tr',               // şekil dili: tr | en (arayüz Türkçe kalır)
    dergi: null,             // { id, gen } — js/kontrol.js DERGILER
    kapsam: 'ilce',          // ilce: seçili illerin ilçeleri | turkiye: Türkiye'nin tamamı, birim il
    iller: [],
    boyut: { gen: 16.5, yuk: 14, oto: true },
    duzen: 'tek',            // tek | buyutec_dikey | buyutec_yatay | buyutec_tr_dikey | buyutec_tr_yatay
    panel_harfi: 'kucuk',    // kucuk (a,b,c) | buyuk (A,B,C) | yok
    alanlar: { mod: 'oto', dizilim: 'oto', baslik: true },   // uzak iller: oto | tek | ayri; dizilim: oto | yan | alt
    gorunum: { pay: 0.06, ofset: [0, 0] },
    tabakalar: [
      { ad: 'Yüksek risk', renk: '#b2182b' },
      { ad: 'Orta risk', renk: '#ef8a62' },
      { ad: 'Düşük risk', renk: '#fddbc7' },
      { ad: 'Karşılaştırma', renk: '#92c5de' },
    ],
    boyama: 'tabaka',        // tabaka: kategorik (örnekleme tabakası) | deger: sayısal koroplet (birimlerin "deger" alanı)
    sayisal: { baslik: 'Değer', yontem: 'jenks', sinif: 5, esikler: [], palet: 'Mavi (sıralı)', ters: false, orta: null, ondalik: null, birim: '', veri_yok: 'Veri yok' },
    ilceler: {},
    gruplar: [{ ad: 'Örnekleme noktası', renk: '#1d1d1b', sekil: 'daire', boyut: 4 }],
    noktalar: [],
    komsu: {},
    lejant: { acik: true, baslik: 'Örnekleme tabakası (n = örnek sayısı)', bos: 'Örnekleme yapılmayan ilçe', n: true, sinirlar: true, kullanilmayan: false },
    ogeler: {
      olcek: true, olcek_km: null, kuzey: true, inset: true, inset_baslik: 'TÜRKİYE', koordinat: true, izgara: false,
      komsu_etiket: true, ilce_adlari: 'hepsi', n_etiketi: true, kilavuz: true, nokta_etiketi: false, deniz_adlari: true, kutu_adlari: true,
      yerlesim: 'oto',        // oto: haritayı örterse alta | ic | dis
      cakisma: true,          // çakışan ilçe adlarını kaydır, sığmayanları gizle
    },
    yerlesim: { lejant: null, olcek: null, kuzey: null, inset: null },
    inset_gen: 0.27,
    yazi: 1,
    renk: { arka: '#dfe8ef', komsu: '#e9e9e6', bos: '#ffffff', yabanci: '#d9d8d2', il_sinir: '#222222', ilce_sinir: '#8a8a8a' },
    il_sinir_renk: {},        // il koduna göre sınır rengi (yoksa renk.il_sinir)
    il_sinir_w: 1.2,          // il sınırı kalınlığı (px, 96 dpi; 1,2 px ≈ 0,9 pt)
    yazi_gom: true,           // Arimo yazı tipini çıktıya göm (her bilgisayarda aynı görünüm; OFL)
    kaynak: 'İl/ilçe sınırları: Harita Genel Komutanlığı, OCHA COD-AB Türkiye (HDX, CC BY-IGO).',
  };
}

// eksik alanları varsayılanla tamamla (eski kayıtlar bozulmasın)
// v0.2.0'a kadar yanlış yazılan ilçe adları; ad anahtarın parçası olduğu için eski kayıtlar yeni ada taşınır
const ESKI_ANAHTAR = {
  'canakkale/Ayvacik': 'canakkale/Ayvacık', 'nigde/Ulukisla': 'nigde/Ulukışla',
  'erzincan/Ilıç': 'erzincan/İliç', 'antalya/İbradi': 'antalya/İbradı',
};
const ESKI_KAYNAK = 'İl/ilçe sınırları: geoBoundaries (© OpenStreetMap katkıcıları, ODbL).';

export function tamamla(d) {
  d = d && typeof d === 'object' ? d : {};
  const v = varsayilan();
  const out = { ...v, ...d };
  for (const k of ['boyut', 'gorunum', 'lejant', 'ogeler', 'yerlesim', 'renk', 'alanlar', 'sayisal']) out[k] = { ...v[k], ...(d[k] && typeof d[k] === 'object' ? d[k] : {}) };
  // v0.1 varsayılan kaynak satırı (OSM sınırları) yeni veriye göre güncellenir; kullanıcının kendi metni korunur
  if (typeof out.kaynak === 'string' && out.kaynak.includes(ESKI_KAYNAK)) out.kaynak = out.kaynak.replace(ESKI_KAYNAK, v.kaynak);
  // v0.1'in gri zemini (deniz ayrımı yoktu) yeni deniz rengine geçer
  if (out.renk.arka === '#f4f4f2') out.renk.arka = v.renk.arka;
  if (out.ilceler && typeof out.ilceler === 'object') {
    out.ilceler = { ...out.ilceler };
    for (const [eski, yeni] of Object.entries(ESKI_ANAHTAR)) if (out.ilceler[eski]) {
      out.ilceler[yeni] ??= out.ilceler[eski];
      delete out.ilceler[eski];
    }
  }
  out.surum = SURUM;   // kayıt hangi sürümde açıldıysa o sürüme yükseltilmiş sayılır
  return temizle(out, v);
}

// Dışarıdan gelen (ayar dosyası, eski kayıt) değerleri doğrula: SVG'ye ham yazılan renkler ve sayılar
// yalnızca beklenen biçimde olabilir; aksi halde varsayılana döner.
const RENK = /^#[0-9a-f]{3}([0-9a-f]{3})?$/i;
const renkMi = (x) => typeof x === 'string' && RENK.test(x);
const sayi = (x, alt, ust, vars) => { const n = Number(x); return Number.isFinite(n) ? Math.min(ust, Math.max(alt, n)) : vars; };
const metinMi = (x, vars = '') => (typeof x === 'string' ? x : x === null || x === undefined ? vars : String(x));
const secenek = (x, izinli, vars) => (izinli.includes(x) ? x : vars);
const nokta2 = (p) => Array.isArray(p) && p.length === 2 && p.every((x) => Number.isFinite(Number(x))) ? [Number(p[0]), Number(p[1])] : null;

function temizle(d, v) {
  d.iller = Array.isArray(d.iller) ? [...new Set(d.iller.filter((k) => typeof k === 'string' && (!VERI.iller.length || VERI.ilKod[k])))] : [];
  d.boyut = { gen: sayi(d.boyut.gen, 6, 30, v.boyut.gen), yuk: sayi(d.boyut.yuk, 5, 30, v.boyut.yuk), oto: !!d.boyut.oto };
  d.dil = secenek(d.dil, ['tr', 'en'], 'tr');
  d.kapsam = secenek(d.kapsam, ['ilce', 'turkiye'], 'ilce');
  d.boyama = secenek(d.boyama, ['tabaka', 'deger'], 'tabaka');
  {
    const s = d.sayisal, vs = v.sayisal;
    const sonlu = (x) => x !== null && x !== '' && Number.isFinite(Number(x));
    d.sayisal = {
      baslik: metinMi(s.baslik, vs.baslik), birim: metinMi(s.birim), veri_yok: metinMi(s.veri_yok, vs.veri_yok),
      yontem: secenek(s.yontem, ['jenks', 'quantile', 'esit', 'esik'], vs.yontem),
      sinif: Math.round(sayi(s.sinif, 2, 9, vs.sinif)),
      esikler: (Array.isArray(s.esikler) ? s.esikler : []).filter(sonlu).map(Number).slice(0, 12),
      palet: SAYISAL_PALETLER[s.palet] ? s.palet : vs.palet,
      ters: !!s.ters,
      orta: sonlu(s.orta) ? Number(s.orta) : null,
      ondalik: sonlu(s.ondalik) ? Math.round(sayi(s.ondalik, 0, 4, 0)) : null,
    };
  }
  d.dergi = d.dergi && typeof d.dergi === 'object' && typeof d.dergi.id === 'string' ? { id: d.dergi.id, gen: sayi(d.dergi.gen, 6, 30, null) } : null;
  d.duzen = secenek(d.duzen, ['tek', 'buyutec_dikey', 'buyutec_yatay', 'buyutec_tr_dikey', 'buyutec_tr_yatay'], v.duzen);
  d.alanlar = { mod: secenek(d.alanlar.mod, ['oto', 'tek', 'ayri'], 'oto'), dizilim: secenek(d.alanlar.dizilim, ['oto', 'yan', 'alt'], 'oto'), baslik: d.alanlar.baslik !== false };
  d.panel_harfi = secenek(d.panel_harfi, ['kucuk', 'buyuk', 'yok'], v.panel_harfi);
  d.gorunum = { pay: sayi(d.gorunum.pay, 0, 0.6, v.gorunum.pay), ofset: nokta2(d.gorunum.ofset) || [0, 0] };
  d.yazi = sayi(d.yazi, 0.8, 1.5, v.yazi);
  d.il_sinir_w = sayi(d.il_sinir_w, 0.4, 4, v.il_sinir_w);
  d.yazi_gom = d.yazi_gom !== false;
  d.inset_gen = sayi(d.inset_gen, 0.15, 0.45, v.inset_gen);
  for (const k of Object.keys(v.renk)) if (!renkMi(d.renk[k])) d.renk[k] = v.renk[k];
  for (const k of Object.keys(d.renk)) if (!(k in v.renk)) delete d.renk[k];
  const ilRenk = {};
  if (d.il_sinir_renk && typeof d.il_sinir_renk === 'object') for (const [k, r] of Object.entries(d.il_sinir_renk)) if (renkMi(r)) ilRenk[k] = r;
  d.il_sinir_renk = ilRenk;
  const tabakalar = (Array.isArray(d.tabakalar) ? d.tabakalar : v.tabakalar)
    .filter((t) => t && typeof t === 'object')
    .map((t) => ({ ad: metinMi(t.ad).trim() || 'Tabaka', renk: renkMi(t.renk) ? t.renk : '#cccccc' }));
  d.tabakalar = tabakalar.filter((t, i) => tabakalar.findIndex((x) => x.ad === t.ad) === i);
  const gruplar = (Array.isArray(d.gruplar) ? d.gruplar : [])
    .filter((g) => g && typeof g === 'object')
    .map((g, i) => ({
      ad: metinMi(g.ad).trim() || `Grup ${i + 1}`,
      renk: renkMi(g.renk) ? g.renk : NOKTA_RENKLERI[i % NOKTA_RENKLERI.length],
      ...(renkMi(g.kontur) ? { kontur: g.kontur } : {}),
      sekil: secenek(g.sekil, NOKTA_SEKILLERI, 'daire'),
      boyut: sayi(g.boyut, 1.5, 12, 4),
    }));
  d.gruplar = gruplar.length ? gruplar : v.gruplar;
  d.noktalar = (Array.isArray(d.noktalar) ? d.noktalar : [])
    .filter((p) => p && Number.isFinite(Number(p.lon)) && Number.isFinite(Number(p.lat)))
    .map((p) => ({ lon: Number(p.lon), lat: Number(p.lat), grup: metinMi(p.grup, d.gruplar[0].ad), ...(p.ad ? { ad: metinMi(p.ad) } : {}) }));
  const ilceler = {};
  if (d.ilceler && typeof d.ilceler === 'object') {
    for (const [a, e] of Object.entries(d.ilceler)) {
      if (!e || typeof e !== 'object') continue;
      const o = {};
      if (e.tabaka) o.tabaka = metinMi(e.tabaka);
      if (e.n !== undefined && e.n !== null && e.n !== '' && Number.isFinite(Number(e.n))) o.n = Number(e.n);
      if (e.deger !== undefined && e.deger !== null && e.deger !== '' && Number.isFinite(Number(e.deger))) o.deger = Number(e.deger);
      if (nokta2(e.konum)) o.konum = nokta2(e.konum);
      if (e.etiket) o.etiket = metinMi(e.etiket);
      if (Object.keys(o).length) ilceler[a] = o;
    }
  }
  d.ilceler = ilceler;
  const komsu = {};
  if (d.komsu && typeof d.komsu === 'object') {
    for (const [a, k] of Object.entries(d.komsu)) {
      if (!k || typeof k !== 'object') continue;
      komsu[a] = { ...(k.gizli ? { gizli: true } : {}), ...(nokta2(k.konum) ? { konum: nokta2(k.konum) } : {}) };
    }
  }
  d.komsu = komsu;
  for (const k of Object.keys(v.yerlesim)) d.yerlesim[k] = nokta2(d.yerlesim[k]);
  d.ogeler.ilce_adlari = secenek(d.ogeler.ilce_adlari, ['hepsi', 'ornekli', 'yok'], 'hepsi');
  d.ogeler.yerlesim = secenek(d.ogeler.yerlesim, ['oto', 'ic', 'dis'], 'oto');
  d.ogeler.olcek_km = d.ogeler.olcek_km === null || d.ogeler.olcek_km === '' ? null : sayi(d.ogeler.olcek_km, 0.1, 2000, null);
  for (const k of ['olcek', 'kuzey', 'inset', 'koordinat', 'izgara', 'komsu_etiket', 'n_etiketi', 'kilavuz', 'nokta_etiketi', 'deniz_adlari', 'kutu_adlari', 'cakisma']) d.ogeler[k] = !!d.ogeler[k];
  d.ogeler.inset_baslik = metinMi(d.ogeler.inset_baslik);
  for (const k of ['acik', 'n', 'sinirlar', 'kullanilmayan']) d.lejant[k] = !!d.lejant[k];
  d.lejant.baslik = metinMi(d.lejant.baslik);
  d.lejant.bos = metinMi(d.lejant.bos);
  d.kaynak = metinMi(d.kaynak);
  return d;
}

// ---------- şekil dili ----------
// Varsayılan metinler dil değişince çevrilir; kullanıcının kendi yazdığı metinler olduğu gibi kalır.
const VARSAYILAN_METIN = [
  ['lejant.baslik', 'Örnekleme tabakası (n = örnek sayısı)', 'Sampling stratum (n = number of samples)'],
  ['lejant.bos', 'Örnekleme yapılmayan ilçe', 'District not sampled'],
  ['lejant.bos', 'Örnekleme yapılmayan il', 'Province not sampled'],
  ['sayisal.baslik', 'Değer', 'Value'],
  ['sayisal.veri_yok', 'Veri yok', 'No data'],
  ['kaynak', 'İl/ilçe sınırları: Harita Genel Komutanlığı, OCHA COD-AB Türkiye (HDX, CC BY-IGO).',
    'Province/district boundaries: General Command of Mapping (Türkiye), OCHA COD-AB Türkiye (HDX, CC BY-IGO).'],
];
const VARSAYILAN_TABAKA = [['Yüksek risk', 'High risk'], ['Orta risk', 'Medium risk'], ['Düşük risk', 'Low risk'], ['Karşılaştırma', 'Comparison']];
const VARSAYILAN_GRUP = [['Örnekleme noktası', 'Sampling site'], ['Kan örneği', 'Blood sample'], ['Dışkı örneği', 'Faecal sample']];

// Harita türünü değiştir: iki türün verisi ayrı anahtarlarla saklandığından kaybolmaz; yalnız varsayılan
// "boş birim" lejant satırı ilçe ↔ il olarak çevrilir.
const BOS_METIN = { ilce: { tr: 'Örnekleme yapılmayan ilçe', en: 'District not sampled' }, turkiye: { tr: 'Örnekleme yapılmayan il', en: 'Province not sampled' } };
export function kapsamUygula(d, kapsam) {
  if (d.kapsam === kapsam) return d;
  const eski = BOS_METIN[d.kapsam] || BOS_METIN.ilce, yeni = BOS_METIN[kapsam];
  for (const dil of ['tr', 'en']) if (d.lejant.bos === eski[dil]) d.lejant.bos = yeni[dil];
  d.kapsam = kapsam;
  d.gorunum.ofset = [0, 0];
  return d;
}

// Yeni harita / kurgusal örnek yalnız açık olan harita türünün yerine geçer: öteki türün birim verisi, illeri, kullandığı
// tabakalar (kendi renkleriyle) ve sayısal ayarı yeni duruma taşınır. Noktalar iki türde ortak olduğundan taşınmaz.
export function otekiTuruKoru(yeni, eski) {
  const oteki = Object.entries(eski.ilceler).filter(([a]) => !birimAnahtariMi(eski, a));
  for (const [a, e] of oteki) yeni.ilceler[a] = { ...e };
  if (turkiyeMi(eski)) { yeni.iller = [...eski.iller]; yeni.il_sinir_renk = { ...eski.il_sinir_renk }; }
  const kullanilan = new Set(oteki.map(([, e]) => e.tabaka).filter(Boolean));
  for (const t of eski.tabakalar) if (kullanilan.has(t.ad)) {
    const es = yeni.tabakalar.find((x) => x.ad === t.ad);
    if (es) es.renk = t.renk; else yeni.tabakalar.push({ ...t });
  }
  if (oteki.some(([, e]) => Number.isFinite(e.deger))) yeni.sayisal = { ...eski.sayisal, esikler: [...eski.sayisal.esikler] };
  return yeni;
}

// Açık haritanın yerine yenisi geçerse silinecek ve korunacak veri (onay metni için)
export function veriOzeti(d) {
  const ilceSayi = (on) => Object.keys(d.ilceler).filter((a) => birimAnahtariMi(d, a) === on).length;
  const tr = turkiyeMi(d), sil = [], koru = [];
  if (!tr && d.iller.length) sil.push(`${d.iller.length} il seçimi`);
  if (ilceSayi(true)) sil.push(`${ilceSayi(true)} ${tr ? 'ilin' : 'ilçenin'} verisi`);
  if (d.noktalar.length) sil.push(`${d.noktalar.length} örnekleme noktası`);
  if (tr && d.iller.length) koru.push(`${d.iller.length} il seçimi`);
  if (ilceSayi(false)) koru.push(`${ilceSayi(false)} ${tr ? 'ilçenin' : 'ilin'} verisi`);
  return { sil: sil.join(', '), koru: koru.join(', ') };
}

export function dilUygula(d, dil) {
  if (d.dil === dil) return d;
  const [ki, ka] = dil === 'en' ? [1, 2] : [2, 1];
  const al = (y) => y.split('.').reduce((a, k) => a?.[k], d);
  const yaz = (y, v) => { const p = y.split('.'); const son = p.pop(); p.reduce((a, k) => a[k], d)[son] = v; };
  for (const sat of VARSAYILAN_METIN) {
    const v = al(sat[0]);
    if (typeof v === 'string' && v.includes(sat[ki])) yaz(sat[0], v.replace(sat[ki], sat[ka]));
  }
  const ceviri = (tablo) => new Map(tablo.map(([tr, en]) => (dil === 'en' ? [tr, en] : [en, tr])));
  const tc = ceviri(VARSAYILAN_TABAKA);
  for (const t of d.tabakalar) {
    const yeni = tc.get(t.ad);
    if (!yeni || d.tabakalar.some((x) => x.ad === yeni)) continue;
    for (const e of Object.values(d.ilceler)) if (e.tabaka === t.ad) e.tabaka = yeni;
    t.ad = yeni;
  }
  const gc = ceviri(VARSAYILAN_GRUP);
  for (const g of d.gruplar) {
    const yeni = gc.get(g.ad);
    if (!yeni || d.gruplar.some((x) => x.ad === yeni)) continue;
    for (const p of d.noktalar) if (p.grup === g.ad) p.grup = yeni;
    g.ad = yeni;
  }
  d.dil = dil;
  return d;
}

// ---------- dışa: ayar dosyası ----------
export function ayarDosyasi(d) {
  if (turkiyeMi(d)) {
    // Türkiye haritası: il verisi il adıyla; tam durum "site" bloğunda
    const iller = {};
    for (const c of ilBirimleri()) {
      const e = d.ilceler[c.anahtar];
      if (!e) continue;
      const o = {};
      if (e.tabaka) o.tabaka = e.tabaka;
      if (e.n !== undefined && e.n !== null && e.n !== '') o.n = Number(e.n);
      if (Number.isFinite(e.deger)) o.deger = e.deger;
      if (e.konum) o.konum = e.konum;
      if (e.etiket) o.etiket = e.etiket;
      if (Object.keys(o).length) iller[c.ad] = o;
    }
    return {
      _aciklama: 'Şekil Stüdyosu Türkiye (il bazında) haritası ayarı. "iller" il verisidir; "site" bloğu editörün tam durumudur.',
      ulke: 'TUR',
      kapsam: 'turkiye',
      boyut_cm: [d.boyut.gen, Number(d.boyut.yuk.toFixed(2))],
      tabakalar: Object.fromEntries(d.tabakalar.map((t) => [t.ad, t.renk])),
      bos_il_etiketi: d.lejant.bos,
      lejant_basligi: d.lejant.baslik,
      iller,
      noktalar: d.noktalar.map((p) => ({ ...(p.ad ? { ad: p.ad } : {}), lon: p.lon, lat: p.lat, grup: p.grup })),
      nokta_gruplari: d.gruplar,
      kaynak: d.kaynak,
      site: d,
    };
  }
  const ilceler = seciliIlceler(d.iller);
  const sayac = {};
  for (const c of ilceler) sayac[c.ad] = (sayac[c.ad] || 0) + 1;
  const ad = (c) => (sayac[c.ad] > 1 ? `${c.ad} (${VERI.ilKod[c.kod].ad})` : c.ad);
  const ilceObj = {};
  for (const c of ilceler) {
    const e = d.ilceler[c.anahtar];
    if (!e) continue;
    const o = {};
    if (e.tabaka) o.tabaka = e.tabaka;
    if (e.n !== undefined && e.n !== null && e.n !== '') o.n = Number(e.n);
    if (Number.isFinite(e.deger)) o.deger = e.deger;
    if (e.konum) o.konum = e.konum;
    if (e.etiket) o.etiket = e.etiket;
    if (Object.keys(o).length) ilceObj[ad(c)] = o;
  }
  const iller = d.iller.map((k) => VERI.ilKod[k].ad);
  return {
    _aciklama: 'Şekil Stüdyosu çalışma alanı haritası ayarı. Üst düzey alanlar bilimsel-sekil-harita/harita.py ile uyumludur; "site" bloğu editörün tam durumudur.',
    ulke: 'TUR',
    il: iller.length === 1 ? iller[0] : iller,
    boyut_cm: [d.boyut.gen, Number(d.boyut.yuk.toFixed(2))],
    tabakalar: Object.fromEntries(d.tabakalar.map((t) => [t.ad, t.renk])),
    bos_ilce_etiketi: d.lejant.bos,
    lejant_basligi: d.lejant.baslik,
    ilceler: ilceObj,
    noktalar: d.noktalar.map((p) => ({ ...(p.ad ? { ad: p.ad } : {}), lon: p.lon, lat: p.lat, grup: p.grup })),
    nokta_gruplari: d.gruplar,
    olcek_km: d.ogeler.olcek ? d.ogeler.olcek_km : null,
    komsu_etiket: d.ogeler.komsu_etiket,
    inset: d.ogeler.inset,
    kaynak: d.kaynak,
    site: d,
  };
}

// ---------- içe: ayar dosyası (bizim ya da harita.py) ----------
export async function ayarOku(obj) {
  if (obj.site) {
    const d = tamamla(obj.site);
    for (const k of d.iller) await ilceleriYukle(k);
    return { durum: d, uyarilar: [] };
  }
  const uyarilar = [];
  const d = varsayilan();
  const ilAdlari = Array.isArray(obj.il) ? obj.il : obj.il ? [obj.il] : [];
  for (const a of ilAdlari) {
    const il = ilBul(a);
    if (il) d.iller.push(il.kod);
    else uyarilar.push(`İl bulunamadı: ${a}`);
  }
  for (const k of d.iller) await ilceleriYukle(k);
  if (obj.boyut_cm) { d.boyut.gen = obj.boyut_cm[0]; d.boyut.yuk = obj.boyut_cm[1]; }
  else if (obj.boyut) { d.boyut.gen = +(obj.boyut[0] * 2.54).toFixed(2); d.boyut.yuk = +(obj.boyut[1] * 2.54).toFixed(2); }
  if (obj.tabakalar) d.tabakalar = Object.entries(obj.tabakalar).map(([ad, renk]) => ({ ad, renk }));
  if (obj.bos_ilce_etiketi !== undefined) d.lejant.bos = obj.bos_ilce_etiketi;
  if (obj.lejant_basligi) d.lejant.baslik = obj.lejant_basligi;
  for (const [ad, e] of Object.entries(obj.ilceler || {})) {
    const [c, ikinci] = ilceAdaylari(ad, d.iller);
    if (!c) { uyarilar.push(`İlçe bulunamadı: ${ad}`); continue; }
    if (ikinci) { uyarilar.push(`“${ad}” birden çok ilde var; “${ad} (il adı)” biçiminde yazın.`); continue; }
    const o = {};
    if (e.tabaka) o.tabaka = e.tabaka;
    if (e.n !== undefined) o.n = e.n;
    if (e.deger !== undefined) o.deger = e.deger;
    if (e.konum) o.konum = e.konum;
    if (e.etiket) o.etiket = e.etiket;
    d.ilceler[c.anahtar] = o;
  }
  if (Array.isArray(obj.nokta_gruplari) && obj.nokta_gruplari.length) d.gruplar = obj.nokta_gruplari;
  const varsayilanGrup = d.gruplar[0].ad;
  for (const p of obj.noktalar || []) {
    if (p.yer === 'inset') continue; // harita.py konum eki noktaları
    if (!Number.isFinite(+p.lon) || !Number.isFinite(+p.lat)) continue;
    const grup = p.grup || varsayilanGrup;
    if (!d.gruplar.some((g) => g.ad === grup)) d.gruplar.push(yeniGrup(grup, d.gruplar.length));
    d.noktalar.push({ lon: +p.lon, lat: +p.lat, grup, ...(p.ad ? { ad: p.ad } : {}) });
  }
  if (obj.olcek_km !== undefined) d.ogeler.olcek_km = obj.olcek_km;
  if (obj.inset !== undefined) d.ogeler.inset = !!obj.inset;
  if (obj.komsu_etiket !== undefined) d.ogeler.komsu_etiket = !!obj.komsu_etiket;
  if (obj.kaynak && /geoBoundaries|OpenStreetMap/i.test(obj.kaynak)) {
    uyarilar.push('Ayardaki kaynak satırı OSM/geoBoundaries sınırlarını anıyordu; editör COD-AB (HGK) sınırlarını kullandığı için kaynak satırı buna göre değiştirildi.');
  } else if (obj.kaynak) d.kaynak = obj.kaynak;
  if (obj.su) uyarilar.push('Göl/sulak alan katmanı bu editörde yok; "su" alanı yok sayıldı.');
  if (obj.nokta_csv) uyarilar.push('nokta_csv dosyası okunmadı; noktaları "CSV yükle" ile ekleyin.');
  return { durum: tamamla(d), uyarilar };
}

export function yeniGrup(ad, i) {
  return { ad, renk: NOKTA_RENKLERI[i % NOKTA_RENKLERI.length], sekil: NOKTA_SEKILLERI[i % NOKTA_SEKILLERI.length], boyut: 4 };
}
