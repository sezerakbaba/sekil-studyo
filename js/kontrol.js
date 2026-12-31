// Dergi ön ayarları, nokta denetimi ve dışa aktarma öncesi kontrol.
import { siniflandir } from './sinif.js?v=aa6f4bee0e';
import { VERI, turkiyeMi, etkinIller, birimAnahtariMi, birimler } from './veri.js?v=aa6f4bee0e';
import { cokgenIcinde } from './geo.js?v=aa6f4bee0e';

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
  if (!turkiyeMi(d) && d.duzen !== 'tek' && d.ogeler.deniz_adlari) kucuk.push(5.8);
  if (!turkiyeMi(d) && d.duzen !== 'tek' && d.ogeler.kutu_adlari) kucuk.push(6);
  const buyuk = [6.6, d.lejant.acik && d.lejant.baslik ? 6.6 * 1.04 : 0, !turkiyeMi(d) && d.iller.length > 1 && d.alanlar?.mod !== 'tek' && d.alanlar?.baslik !== false ? 7 : 0];   // panel başlığı   // kuzey oku harfi ve panel harfleri sembol sayılır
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
  const sec = new Set(etkinIller(d));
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

// ---------- renk körlüğü ----------
// Machado, Oliveira & Fernandes (2009) benzetim matrisleri (tam şiddet), doğrusal RGB'de uygulanır.
const KORLUK = {
  protanopi: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  döteranopi: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
  tritanopi: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]],
};
const hexRgb = (h) => { const x = h.length === 4 ? h.slice(1).split('').map((c) => c + c).join('') : h.slice(1); return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16) / 255); };
const dogrusal = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
function lab(lin) {
  const [r, g, b] = lin.map((v) => Math.min(1, Math.max(0, v)));
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (841 / 108) * t + 4 / 29);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
const fark = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);   // CIE76 ΔE
const AYIRT_ESIGI = 12;   // bu ΔE'nin altındaki iki renk küçük alanlarda kolay karışır

// Haritada yan yana duran renkler (kullanılan tabakalar ve boş ilçe) normal görüşte ve üç renk körlüğü türünde
// karşılaştırılır; en kötü çift döner.
export function renkDenetimi(d) {
  if (d.boyama === 'deger') return { sayi: 0, sorunlar: [] };   // sıralı/ıraksak paletler hazır ve sınanmış
  const kullanilan = new Set(Object.entries(d.ilceler).filter(([a]) => birimAnahtariMi(d, a)).map(([, e]) => e.tabaka).filter(Boolean));
  const renkler = d.tabakalar.filter((t) => kullanilan.has(t.ad)).map((t) => [t.ad, t.renk]);
  if (renkler.length && d.lejant.bos) renkler.push([d.lejant.bos, d.renk.bos]);
  const sorunlar = [];
  for (const [tur, M] of [['normal görüş', null], ...Object.entries(KORLUK)]) {
    const labs = renkler.map(([, h]) => {
      const lin = hexRgb(h).map(dogrusal);
      return lab(M ? M.map((s) => s[0] * lin[0] + s[1] * lin[1] + s[2] * lin[2]) : lin);
    });
    let en = null;
    for (let i = 0; i < labs.length; i++) for (let j = i + 1; j < labs.length; j++) {
      const de = fark(labs[i], labs[j]);
      if (de < AYIRT_ESIGI && (!en || de < en.de)) en = { tur, a: renkler[i][0], b: renkler[j][0], de };
    }
    if (en) sorunlar.push(en);
  }
  return { sayi: renkler.length, sorunlar };
}

const cm = (v) => v.toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
const pt = (v) => v.toFixed(1).replace('.0', '').replace('.', ',');

// Dışa aktarma öncesi kontrol: [{ tur: 'tamam' | 'uyari' | 'bilgi', metin }]
export function onKontrol(d, cizim) {
  const out = [];
  const tamam = (metin) => out.push({ tur: 'tamam', metin });
  const uyari = (metin) => out.push({ tur: 'uyari', metin });
  const bilgi = (metin) => out.push({ tur: 'bilgi', metin });
  if (!etkinIller(d).length || !cizim?.f) return out;
  const birim = turkiyeMi(d) ? 'il' : 'ilçe';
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
  if (rp.gizli.length) uyari(`${rp.gizli.length} ${birim} adı sığmadığı için gizlendi (${rp.gizli.slice(0, 5).join(', ')}${rp.gizli.length > 5 ? '…' : ''}). ${turkiyeMi(d) ? 'İle' : 'İlçeye'} tıklayıp adı yerleştirin, yazı ölçeğini küçültün ya da "Yalnız örneklenenler"i seçin.`);
  // noktalar
  if (d.noktalar.length) {
    const nd = noktaDenetimi(d);
    const yer = turkiyeMi(d) ? 'Türkiye sınırının' : 'seçili illerin';
    if (nd.disarda) uyari(`${nd.disarda} nokta ${yer} dışında: ${noktaOzeti(nd)}. Koordinatları${turkiyeMi(d) ? '' : ' ya da il seçimini'} kontrol edin.`);
    else tamam(`${d.noktalar.length} noktanın hepsi ${turkiyeMi(d) ? 'Türkiye sınırı' : 'seçili illerin'} içinde.`);
    bilgi('Noktalar kesin konumlarıyla çiziliyor. Çiftlik ya da hane düzeyindeyse yayımlamadan önce konumu gizlemeyi (maskelemeyi) düşünün.');
  }
  // sayısal koroplet
  if (d.boyama === 'deger') {
    const bs = birimler(d);
    const vs = bs.map((c) => d.ilceler[c.anahtar]?.deger).filter(Number.isFinite);
    const birim = turkiyeMi(d) ? 'il' : 'ilçe';
    if (!vs.length) uyari(`Hiçbir ${birim} için sayısal değer yok. Listeden ya da “Tablo yükle” ile “deger” sütununu girin.`);
    else {
      const s = siniflandir(vs, d.sayisal);
      tamam(`${vs.length}/${bs.length} ${birim} değerli; ${s.k} sınıf.`);
      if (s.uyari) uyari(s.uyari);
      if (s.k > 7) uyari(`${s.k} sınıf var; basılı haritada 7'den fazla ton zor ayırt edilir.`);
      if (!d.sayisal.baslik.trim()) uyari('Lejant başlığı boş: değerin ne olduğunu ve birimini yazın (ör. “Seroprevalans (%)”).');
    }
  }
  // renkler
  const rd = renkDenetimi(d);
  if (rd.sorunlar.length) {
    const s0 = rd.sorunlar[0];
    uyari(`Renkler: ${rd.sorunlar.map((x) => x.tur).join(', ')} için “${s0.a}” ile “${s0.b}” zor ayırt ediliyor (ΔE ${Math.round(s0.de)}). "Palet uygula"dan renk körlüğüne dayanıklı bir palet seçin ya da rengi koyulaştırın.`);
  } else if (rd.sayi > 1) tamam('Tabaka renkleri renk körlüğünde de ayırt edilebiliyor.');
  // zorunlu öğeler
  if (!d.kaynak.trim()) uyari('Kaynak satırı boş. Sınır verisinin lisansı (CC BY-IGO) atıf istiyor.');
  if (!d.ogeler.olcek) uyari('Ölçek çubuğu kapalı; dergiler haritada ölçek ister.');
  if (dg) bilgi(`Önerilen dosya: ${dg.bicim}.`);
  return out;
}
