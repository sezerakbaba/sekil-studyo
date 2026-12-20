// Harita durumu: varsayılanlar, ayar dosyası (harita.py harita_ayar.json ile uyumlu) okuma/yazma.
import { VERI, ilBul, ilceBul, ilceleriYukle, seciliIlceler } from './veri.js';

export const SURUM = '0.1.0';

export const PALETLER = {
  'Risk (kırmızı→mavi)': ['#b2182b', '#ef8a62', '#fddbc7', '#92c5de', '#4393c3'],
  'Sıralı (mavi)': ['#08519c', '#3182bd', '#6baed6', '#bdd7e7', '#eff3ff'],
  'Sıralı (yeşil)': ['#006d2c', '#31a354', '#74c476', '#bae4b3', '#edf8e9'],
  'Kategorik (Okabe-Ito)': ['#E69F00', '#56B4E9', '#009E73', '#F0E442', '#0072B2', '#D55E00', '#CC79A7'],
};

export const NOKTA_RENKLERI = ['#1d1d1b', '#0072B2', '#D55E00', '#009E73', '#CC79A7', '#E69F00', '#56B4E9'];
export const NOKTA_SEKILLERI = ['daire', 'ucgen', 'kare', 'elmas'];

export function varsayilan() {
  return {
    surum: SURUM,
    iller: [],
    boyut: { gen: 16.5, yuk: 14, oto: true },
    duzen: 'tek',            // tek | buyutec_dikey | buyutec_yatay
    panel_harfi: 'kucuk',    // kucuk (a,b,c) | buyuk (A,B,C) | yok
    gorunum: { pay: 0.06, ofset: [0, 0] },
    tabakalar: [
      { ad: 'Yüksek risk', renk: '#b2182b' },
      { ad: 'Orta risk', renk: '#ef8a62' },
      { ad: 'Düşük risk', renk: '#fddbc7' },
      { ad: 'Karşılaştırma', renk: '#92c5de' },
    ],
    ilceler: {},
    gruplar: [{ ad: 'Örnekleme noktası', renk: '#1d1d1b', sekil: 'daire', boyut: 4 }],
    noktalar: [],
    komsu: {},
    lejant: { acik: true, baslik: 'Örnekleme tabakası (n = örnek sayısı)', bos: 'Örnekleme yapılmayan ilçe', n: true, sinirlar: true },
    ogeler: {
      olcek: true, olcek_km: null, kuzey: true, inset: true, inset_baslik: 'TÜRKİYE', koordinat: true, izgara: false,
      komsu_etiket: true, ilce_adlari: 'hepsi', n_etiketi: true, kilavuz: true, nokta_etiketi: false, deniz_adlari: true,
    },
    yerlesim: { lejant: null, olcek: null, kuzey: null, inset: null },
    inset_gen: 0.27,
    yazi: 1,
    renk: { arka: '#dfe8ef', komsu: '#e9e9e6', bos: '#ffffff', yabanci: '#d9d8d2', il_sinir: '#222222', ilce_sinir: '#8a8a8a' },
    il_sinir_renk: {},        // il koduna göre sınır rengi (yoksa renk.il_sinir)
    kaynak: 'İl/ilçe sınırları: Harita Genel Komutanlığı, OCHA COD-AB Türkiye (HDX, CC BY-IGO).',
  };
}

// eksik alanları varsayılanla tamamla (eski kayıtlar bozulmasın)
const ESKI_KAYNAK = 'İl/ilçe sınırları: geoBoundaries (© OpenStreetMap katkıcıları, ODbL).';

export function tamamla(d) {
  const v = varsayilan();
  const out = { ...v, ...d };
  // v0.1 varsayılan kaynak satırı (OSM sınırları) yeni veriye göre güncellenir; kullanıcının kendi metni korunur
  if (typeof out.kaynak === 'string' && out.kaynak.includes(ESKI_KAYNAK)) out.kaynak = out.kaynak.replace(ESKI_KAYNAK, v.kaynak);
  // v0.1'in gri zemini (deniz ayrımı yoktu) yeni deniz rengine geçer
  if (d.renk?.arka === '#f4f4f2') out.renk.arka = v.renk.arka;
  for (const k of ['boyut', 'gorunum', 'lejant', 'ogeler', 'yerlesim', 'renk']) out[k] = { ...v[k], ...(d[k] || {}) };
  return out;
}

// ---------- dışa: ayar dosyası ----------
export function ayarDosyasi(d) {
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
    const c = ilceBul(ad, d.iller);
    if (!c) { uyarilar.push(`İlçe bulunamadı: ${ad}`); continue; }
    const o = {};
    if (e.tabaka) o.tabaka = e.tabaka;
    if (e.n !== undefined) o.n = e.n;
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
  return { durum: d, uyarilar };
}

export function yeniGrup(ad, i) {
  return { ad, renk: NOKTA_RENKLERI[i % NOKTA_RENKLERI.length], sekil: NOKTA_SEKILLERI[i % NOKTA_SEKILLERI.length], boyut: 4 };
}
