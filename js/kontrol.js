// Dergi ön ayarları, nokta denetimi ve dışa aktarma öncesi kontrol.
import { VERI } from './veri.js';
import { cokgenIcinde } from './geo.js';

// Genişlikler cm. dogrulandi: değerler yayıncının yazar rehberinden okundu (GELISTIRME-PLANI.md §1);
// false olanlar yaygın değerlerdir, derginin kendi rehberiyle karşılaştırılmalıdır.
export const DERGILER = {
  nature: {
    ad: 'Nature ve Nature dergileri', genislik: [[8.9, 'tek sütun'], [12.0, '1,5 sütun'], [18.3, 'çift sütun']],
    maxH: 17, minPt: 5, maxPt: 7, panelHarfi: 'kucuk', bicim: 'PDF (vektör, yazılar düzenlenebilir); görüntü olarak PNG 600 dpi', dogrulandi: true,
  },
  springer: {
    ad: 'Springer dergileri', genislik: [[8.4, 'tek sütun'], [17.4, 'çift sütun']],
    maxH: 23.4, minPt: 8, maxPt: 12, bicim: 'PDF/EPS (vektör) ya da PNG 600 dpi', dogrulandi: false,
  },
  elsevier: {
    ad: 'Elsevier', genislik: [[9.0, 'tek sütun'], [14.0, '1,5 sütun'], [19.0, 'çift sütun']],
    maxH: null, minPt: null, maxPt: null, bicim: 'PDF (vektör) ya da karma çizim için 500 dpi görüntü', dogrulandi: true,
  },
  plos: {
    ad: 'PLOS', genislik: [[13.2, 'metin sütunu'], [19.05, 'sayfa genişliği']], minW: 6.68,
    maxH: 22.23, minPt: 8, maxPt: 12, bicim: 'TIFF (LZW) ya da EPS, 300–600 dpi; TIFF henüz yok: PNG 600 dpi alıp TIFF\'e çevirin', dogrulandi: true,
  },
  wiley: {
    ad: 'Wiley (yaygın değerler)', genislik: [[8.0, 'tek sütun'], [18.0, 'çift sütun']],
    maxH: null, minPt: 6, maxPt: null, bicim: 'PDF/EPS (vektör) ya da 600 dpi', dogrulandi: false,
  },
};

// Şekildeki en küçük ve en büyük olağan yazı (pt); panel harfleri hariç. ciz.js'deki boyutlarla aynı tutulmalı.
export function yaziAraligi(d) {
  const fs = d.yazi;
  const kucuk = [6.6 * 0.9];                         // ilçe altındaki "n = …"
  if (d.kaynak) kucuk.push(5.8);
  if (d.ogeler.koordinat) kucuk.push(6);
  if (d.ogeler.nokta_etiketi && d.noktalar.some((p) => p.ad)) kucuk.push(5.8);
  if (d.duzen !== 'tek' && d.ogeler.deniz_adlari) kucuk.push(5.8);
  const buyuk = [6.6, d.lejant.acik && d.lejant.baslik ? 6.6 * 1.04 : 0, d.iller.length > 1 && d.alanlar?.mod !== 'tek' && d.alanlar?.baslik !== false ? 7 : 0];   // panel başlığı   // kuzey oku harfi ve panel harfleri sembol sayılır
  return { min: Math.min(...kucuk) * fs, max: Math.max(...buyuk) * fs };
}

// Ön ayarı uygula: genişlik ve en küçük puntoyu sağlayan yazı ölçeği
export function dergiUygula(d, id, gen) {
  const dg = DERGILER[id];
  if (!dg) { d.dergi = null; return d; }
  const g = gen ?? dg.genislik[0][0];
  d.dergi = { id, gen: g };
  d.boyut.gen = g;
  d.yazi = 1;
  if (dg.minPt) {
    const { min } = yaziAraligi(d);
    if (min < dg.minPt) d.yazi = Math.min(1.5, Math.ceil((dg.minPt / min) * 20) / 20);
  }
  if (dg.panelHarfi) d.panel_harfi = dg.panelHarfi;
  return d;
}

// Her nokta hangi ilde? Seçili illerin dışındakiler ve Türkiye dışındakiler sayılır.
export function noktaDenetimi(d) {
  const sec = new Set(d.iller);
  const sonuc = { disarda: 0, turkiyeDisi: 0, iller: {} };
  for (const p of d.noktalar) {
    const il = VERI.iller.find((x) => p.lon >= x.bbox[0] && p.lon <= x.bbox[2] && p.lat >= x.bbox[1] && p.lat <= x.bbox[3] && cokgenIcinde(p.lon, p.lat, x.g));
    if (il && sec.has(il.kod)) continue;
    sonuc.disarda++;
    if (il) sonuc.iller[il.ad] = (sonuc.iller[il.ad] || 0) + 1;
    else sonuc.turkiyeDisi++;
  }
  return sonuc;
}

export function noktaOzeti(nd) {
  const parca = Object.entries(nd.iller).sort((a, b) => b[1] - a[1]).map(([ad, n]) => `${n} ${ad}`);
  if (nd.turkiyeDisi) parca.push(`${nd.turkiyeDisi} Türkiye dışında ya da kıyı çizgisinin hemen dışında`);
  return parca.join(', ');
}

const cm = (v) => v.toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
const pt = (v) => v.toFixed(1).replace('.0', '').replace('.', ',');

// Dışa aktarma öncesi kontrol: [{ tur: 'tamam' | 'uyari' | 'bilgi', metin }]
export function onKontrol(d, cizim) {
  const out = [];
  const tamam = (metin) => out.push({ tur: 'tamam', metin });
  const uyari = (metin) => out.push({ tur: 'uyari', metin });
  const bilgi = (metin) => out.push({ tur: 'bilgi', metin });
  if (!d.iller.length || !cizim?.f) return out;
  const dg = d.dergi && DERGILER[d.dergi.id];
  const Wcm = d.boyut.gen, Hcm = cizim.H / (96 / 2.54);

  if (!dg) bilgi('Dergi seçilmedi; ölçüler genel kurallara göre denetlendi.');
  else if (!dg.dogrulandi) bilgi(`${dg.ad}: değerler yaygın kullanımdan alındı, derginin yazar rehberiyle karşılaştırın.`);

  // genişlik
  if (dg) {
    const es = dg.genislik.find(([g]) => Math.abs(g - Wcm) < 0.05);
    if (es) tamam(`Genişlik ${cm(Wcm)} cm (${es[1]}).`);
    else if (dg.minW && Wcm >= dg.minW && Wcm <= dg.genislik.at(-1)[0]) tamam(`Genişlik ${cm(Wcm)} cm (izin verilen aralıkta).`);
    else uyari(`Genişlik ${cm(Wcm)} cm; ${dg.ad} için ${dg.genislik.map(([g, a]) => `${cm(g)} cm (${a})`).join(', ')}.`);
  }
  // yükseklik
  const maxH = dg?.maxH ?? 24;
  if (Hcm > maxH) uyari(`Yükseklik ${cm(Hcm)} cm; ${dg?.maxH ? dg.ad + ' sınırı' : 'basılı sayfaya sığması için önerilen sınır'} ${cm(maxH)} cm. Yan yana düzen, daha dar genişlik ya da sabit yükseklik deneyin.`);
  else tamam(`Yükseklik ${cm(Hcm)} cm${dg?.maxH ? ` (sınır ${cm(maxH)} cm)` : ''}.`);
  // punto
  const { min, max } = yaziAraligi(d);
  const enAz = dg?.minPt ?? 5;
  if (min < enAz - 0.05) uyari(`En küçük yazı ${pt(min)} pt; ${dg?.minPt ? dg.ad + ' en az ' + enAz : 'okunabilirlik için en az ' + enAz} pt istiyor. Yazı ölçeğini büyütün.`);
  else tamam(`En küçük yazı ${pt(min)} pt${dg?.minPt ? ` (en az ${dg.minPt} pt)` : ''}.`);
  if (dg?.maxPt && max > dg.maxPt + 0.05) uyari(`En büyük yazı ${pt(max)} pt; ${dg.ad} en çok ${dg.maxPt} pt öneriyor.`);
  // ilçe adları
  const rp = cizim.rapor || { gizli: [] };
  if (rp.gizli.length) uyari(`${rp.gizli.length} ilçe adı sığmadığı için gizlendi (${rp.gizli.slice(0, 5).join(', ')}${rp.gizli.length > 5 ? '…' : ''}). İlçeye tıklayıp adı yerleştirin ya da "Yalnız örneklenenler"i seçin.`);
  // noktalar
  if (d.noktalar.length) {
    const nd = noktaDenetimi(d);
    if (nd.disarda) uyari(`${nd.disarda} nokta seçili illerin dışında: ${noktaOzeti(nd)}. Koordinatları ya da il seçimini kontrol edin.`);
    else tamam(`${d.noktalar.length} noktanın hepsi seçili illerin içinde.`);
    bilgi('Noktalar kesin konumlarıyla çiziliyor. Çiftlik ya da hane düzeyindeyse yayımlamadan önce konumu gizlemeyi (maskelemeyi) düşünün.');
  }
  // zorunlu öğeler
  if (!d.kaynak.trim()) uyari('Kaynak satırı boş. Sınır verisinin lisansı (CC BY-IGO) atıf istiyor.');
  if (!d.ogeler.olcek) uyari('Ölçek çubuğu kapalı; dergiler haritada ölçek ister.');
  if (dg) bilgi(`Önerilen dosya: ${dg.bicim}.`);
  return out;
}
