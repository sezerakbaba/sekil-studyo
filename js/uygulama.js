// Çalışma alanı harita editörü: durum, kenar paneli, fareyle düzenleme.
import { VERI, illeriYukle, ilceleriYukle, ilBul, ilceAdaylari, birimler, etkinIller, turkiyeMi, birimAnahtariMi, IL_ONEK } from './veri.js?v=9c1b72e1c8';
import { varsayilan, tamamla, ayarDosyasi, ayarOku, PALETLER, yeniGrup, NOKTA_SEKILLERI, dilUygula, kapsamUygula, otekiTuruKoru, veriOzeti, SINIR_RENKLERI } from './durum.js?v=9c1b72e1c8';
import { DERGILER, dergiUygula, onKontrol, noktaDenetimi, noktaOzeti } from './kontrol.js?v=9c1b72e1c8';
import { ciz, CM, ilSinirRengi } from './ciz.js?v=9c1b72e1c8';
import { cokgenIcinde } from './geo.js?v=9c1b72e1c8';
import { svgIndir, pngIndir, tiffIndir, pdfYazdir, jsonIndir, metinIndir } from './disa.js?v=9c1b72e1c8';
import { noktaCsvOku, tabloCsvOku, csvYaz, csvMetni } from './csv.js?v=9c1b72e1c8';
import { SAYISAL_PALETLER, siniflandir, sinifBul, sinifEtiketleri } from './sinif.js?v=9c1b72e1c8';

const ANAHTAR = 'sekil-studyo.harita.v1';
const $ = (s) => document.querySelector(s);
const kagit = $('#kagit');

let D = varsayilan();
const U = { mod: 'sec', firca: null, secili: null, grup: 0 };
let son = null; // son çizim: {svg, W, H, f, L}
const gecmis = [];
let sonGecmis = 0;
// Kayıtlı harita eksiksiz açılana kadar kapalı: yarım açılan durum kaydın üstüne yazılmasın
let kayitAcik = false;

// ---------- yardımcılar ----------
function h(tag, attrs = {}, ...cocuklar) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of cocuklar.flat()) if (c !== null && c !== undefined && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}
const trSirala = (a, b) => a.localeCompare(b, 'tr');
function bildir(mesaj, tur = '') {
  const b = $('#bildirim');
  b.textContent = mesaj;
  b.className = 'bildirim goster ' + tur;
  clearTimeout(bildir.t);
  bildir.t = setTimeout(() => (b.className = 'bildirim'), tur === 'hata' ? 7000 : 3500);
}
function yolAl(o, yol) { return yol.split('.').reduce((a, k) => a?.[k], o); }
function yolYaz(o, yol, v) { const p = yol.split('.'); const s = p.pop(); p.reduce((a, k) => a[k], o)[s] = v; }
const dosyaAdi = () => (turkiyeMi(D) ? 'turkiye_iller' : 'calisma_alani_' + (D.iller.join('_') || 'harita'));
const birimAdi = () => (turkiyeMi(D) ? 'il' : 'ilçe');

// ---------- durum değişikliği ----------
function gecmiseYaz(zorla = false) {
  const t = Date.now();
  if (!zorla && t - sonGecmis < 700) return;
  sonGecmis = t;
  gecmis.push(JSON.stringify(D));
  if (gecmis.length > 60) gecmis.shift();
}
function degistir(fn, { panel = false, gecmisZorla = false } = {}) {
  gecmiseYaz(gecmisZorla);
  fn(D);
  kaydet();
  cizHarita();
  if (panel) panelleriKur();
}
function kaydet() {
  if (!kayitAcik) return;
  try { localStorage.setItem(ANAHTAR, JSON.stringify(D)); } catch { /* kota */ }
}
async function geriAl() {
  const s = gecmis.pop();
  if (!s) return bildir('Geri alınacak adım yok.');
  D = tamamla(JSON.parse(s));
  for (const k of D.iller) await ilceleriYukle(k);
  sonGecmis = 0;
  kaydet(); cizHarita(); panelleriKur();
}

// ---------- çizim ----------
function cizHarita() {
  son = ciz(D, U);
  kagit.innerHTML = son.svg;
  if (D.boyut.oto) D.boyut.yuk = +(son.H / CM).toFixed(2);
  const yuk = $('#yuk');
  if (document.activeElement !== yuk) yuk.value = D.boyut.yuk;
  yuk.disabled = D.boyut.oto;
  olcekle();
  clearTimeout(cizHarita.t);
  cizHarita.t = setTimeout(kontrolKur, 250);
  sinifOnizlemeKur();
  $('#olcu').textContent = `${String(D.boyut.gen).replace('.', ',')} × ${String(D.boyut.yuk).replace('.', ',')} cm`;
}
function olcekle() {
  if (!son) return;
  const sahne = $('#sahne');
  const s = Math.min((sahne.clientWidth - 48) / son.W, (sahne.clientHeight - 64) / son.H, 2.2);
  const svg = kagit.querySelector('svg');
  if (svg) { svg.style.width = son.W * s + 'px'; svg.style.height = son.H * s + 'px'; }
  const rp = son.rapor || { gizli: [], tasinan: [] };
  const notlar = [];
  if (rp.gizli.length) notlar.push(`${rp.gizli.length} ${birimAdi()} adı sığmadı, gizlendi`);
  if (rp.tasinan.length) notlar.push(`${rp.tasinan.length} ad kılavuzla taşındı`);
  const durum = $('#durum');
  durum.textContent = `Önizleme %${Math.round(s * 100)}` + (notlar.length ? ' · ' + notlar.join(' · ') : '');
  durum.title = [rp.gizli.length ? 'Gizlenen: ' + rp.gizli.join(', ') : '', rp.tasinan.length ? 'Taşınan: ' + rp.tasinan.join(', ') : '', notlar.length ? `Adı elle taşımak için ${turkiyeMi(D) ? 'ile' : 'ilçeye'} tıklayın ya da yazı ölçeğini küçültün.` : ''].filter(Boolean).join('\n');
}
new ResizeObserver(olcekle).observe($('#sahne'));

// ---------- dergi, dil ve kontrol ----------
function kontrolKur() {
  const liste = son ? onKontrol(D, son) : [];
  $('#kontrol').replaceChildren(...liste.map((k) => h('li', { class: k.tur }, k.metin)));
  return liste;
}
function dergiPaneliKur() {
  const dg = D.dergi && DERGILER[D.dergi.id];
  $('#dergi').value = dg ? D.dergi.id : '';
  const satir = $('#dergi-sutun-satir');
  satir.hidden = !dg;
  if (dg) {
    const sec = $('#dergi-sutun');
    sec.replaceChildren(...dg.genislik.map(([g, ad]) => h('option', { value: g }, `${ad} · ${String(g).replace('.', ',')} cm`)));
    const es = dg.genislik.find(([g]) => Math.abs(g - D.boyut.gen) < 0.05);
    if (es) sec.value = es[0];
    else sec.prepend(h('option', { value: '', selected: true }, `Özel · ${String(D.boyut.gen).replace('.', ',')} cm`));
  }
  $('#dil').value = D.dil;
}
for (const [id, dg] of Object.entries(DERGILER)) $('#dergi').append(h('option', { value: id }, dg.ad + (dg.dogrulandi ? '' : ' — doğrulanmadı')));
$('#dergi').addEventListener('change', (e) => degistir((d) => dergiUygula(d, e.target.value || null), { panel: true, gecmisZorla: true }));
$('#dergi-sutun').addEventListener('change', (e) => { if (e.target.value) degistir((d) => dergiUygula(d, d.dergi.id, Number(e.target.value)), { panel: true, gecmisZorla: true }); });
$('#dil').addEventListener('change', (e) => degistir((d) => dilUygula(d, e.target.value), { panel: true, gecmisZorla: true }));

// ---------- panel ----------
// harita türüne göre metinler: data-tr-metin taşıyan öğelerin Türkiye haritasındaki karşılığı
const KAPSAM_IPUCU = {
  ilce: 'Seçtiğiniz illerin ilçeleri boyanır; komşu iller gri, Türkiye konum ekiyle.',
  turkiye: 'Türkiye’nin tamamı; her il bir birimdir. İllere tabaka ve n verin (tablo ya da “Boya” moduyla), noktalar Türkiye’nin her yerine eklenebilir.',
};
// sayısal koroplet: sınıfların rengi, aralığı ve kaç birim düştüğü (lejantın panel önizlemesi)
const degerMi = () => D.boyama === 'deger';
function sinifOnizlemeKur() {
  const kap = $('#sinif-onizleme');
  if (!degerMi()) return kap.replaceChildren();
  const vs = birimler(D).map((c) => D.ilceler[c.anahtar]?.deger).filter(Number.isFinite);
  if (!vs.length) return kap.replaceChildren(h('p', { class: 'ipucu' }, `Henüz değer yok. ${turkiyeMi(D) ? 'İller' : 'İlçeler'} listesindeki “değer” kutularına yazın ya da tablo yükleyin.`));
  const s = siniflandir(vs, D.sayisal);
  const adet = new Array(s.k).fill(0);
  for (const v of vs) adet[sinifBul(v, s.sinirlar)]++;
  const et = sinifEtiketleri(s.sinirlar, D.sayisal.ondalik, ',', D.sayisal.birim);
  kap.replaceChildren(...et.map((ad, i) => h('div', { class: 'sinif' }, h('span', { class: 'kutu', style: `background:${s.renkler[i]}` }), ad, h('span', { class: 'adet', title: `Bu sınıftaki ${birimAdi()} sayısı` }, adet[i]))),
    ...(s.uyari ? [h('p', { class: 'ipucu' }, s.uyari)] : []));
}
function esikOku(metin) {
  const t = metin.trim();
  if (!t) return [];
  let parca = t.split(/[;\s]+/).filter(Boolean);
  if (parca.length === 1 && /,.*,/.test(t)) parca = t.split(',');   // "5,10,20": virgül ayırıcı
  return parca.map((x) => Number(x.replace(',', '.'))).filter(Number.isFinite).sort((a, b) => a - b);
}

function kapsamKur() {
  document.body.dataset.kapsam = D.kapsam;
  document.body.dataset.boyama = D.boyama;
  document.body.dataset.sinif = D.sayisal.yontem;
  if (document.activeElement !== $('#sayisal-esik')) $('#sayisal-esik').value = D.sayisal.esikler.map((x) => String(x).replace('.', ',')).join('; ');
  $('#kapsam').value = D.kapsam;
  $('#kapsam-ipucu').textContent = KAPSAM_IPUCU[D.kapsam];
  for (const el of document.querySelectorAll('[data-tr-metin]')) {
    if (el.dataset.ilceMetin === undefined) el.dataset.ilceMetin = el.textContent;
    el.textContent = turkiyeMi(D) ? el.dataset.trMetin : el.dataset.ilceMetin;
  }
}

function panelleriKur() {
  kapsamKur();
  // iller
  const cip = $('#il-cipler');
  cip.replaceChildren(...D.iller.map((k) => h('span', { class: 'cip' },
    h('input', { type: 'color', value: ilSinirRengi(D, k), title: `${VERI.ilKod[k].ad} il sınırı rengi`, 'aria-label': `${VERI.ilKod[k].ad} il sınırı rengi`,
      oninput: (e) => degistir((d) => { d.il_sinir_renk = { ...d.il_sinir_renk, [k]: e.target.value }; }) }),
    VERI.ilKod[k].ad,
    h('button', { type: 'button', 'aria-label': `${VERI.ilKod[k].ad} ilini çıkar`, onclick: () => ilCikar(k) }, '×'))));
  $('#il-renk-ipucu').hidden = !D.iller.length;
  $('#il-sinir-satir').hidden = !D.iller.length;
  const sw = $('#il-sinir-w');
  if (![...sw.options].some((o) => +o.value === D.il_sinir_w)) sw.append(h('option', { value: D.il_sinir_w }, `${D.il_sinir_w} px`));
  sw.value = String(D.il_sinir_w);
  // il listesi: Türkçe alfabe sırası, seçili iller pasif
  const sec = new Set(D.iller);
  $('#il-sec').replaceChildren(h('option', { value: '' }, D.iller.length ? 'Başka il ekleyin…' : 'İl seçin…'),
    ...[...VERI.iller].sort((a, b) => a.ad.localeCompare(b.ad, 'tr')).map((il) => h('option', { value: il.kod, disabled: sec.has(il.kod) }, il.ad)));
  const ortak = new Set(D.iller.map((k) => ilSinirRengi(D, k).toLowerCase()));
  $('#il-sinir-hepsi').value = !turkiyeMi(D) && ortak.size === 1 ? [...ortak][0] : D.renk.il_sinir;
  $('#gen').value = D.boyut.gen;
  dergiPaneliKur();
  $('#oto').checked = D.boyut.oto;
  $('#pay').value = D.gorunum.pay;

  // fırça
  const firca = $('#firca');
  firca.replaceChildren(...D.tabakalar.map((t) => h('option', { value: t.ad }, t.ad)), h('option', { value: '' }, '— tabakayı kaldır'));
  if (U.firca === null || (U.firca !== '' && !D.tabakalar.some((t) => t.ad === U.firca))) U.firca = D.tabakalar[0]?.ad ?? '';
  firca.value = U.firca;

  tabakalariKur();
  ilceTablosuKur();
  gruplariKur();

  for (const el of document.querySelectorAll('[data-yol]')) {
    const v = yolAl(D, el.dataset.yol);
    if (el.type === 'checkbox') el.checked = !!v;
    else el.value = v ?? '';
  }
}

function tabakalariKur() {
  const sayac = {};
  for (const [a, e] of Object.entries(D.ilceler)) if (e.tabaka && birimAnahtariMi(D, a)) sayac[e.tabaka] = (sayac[e.tabaka] || 0) + 1;
  $('#tabakalar').replaceChildren(...D.tabakalar.map((t, i) => h('div', { class: 'tabaka' },
    h('input', { type: 'color', value: t.renk, 'aria-label': 'Renk', oninput: (e) => degistir((d) => (d.tabakalar[i].renk = e.target.value)) }),
    h('input', { value: t.ad, 'aria-label': 'Tabaka adı', onchange: (e) => tabakaAdDegis(i, e.target.value) }),
    h('span', { class: 'say', title: `Bu tabakadaki ${birimAdi()} sayısı` }, sayac[t.ad] || 0),
    h('button', { type: 'button', class: 'ikon', title: 'Yukarı', disabled: i === 0, onclick: () => degistir((d) => { const a = d.tabakalar; [a[i - 1], a[i]] = [a[i], a[i - 1]]; }, { panel: true, gecmisZorla: true }) }, '↑'),
    h('button', { type: 'button', class: 'ikon', title: 'Aşağı', disabled: i === D.tabakalar.length - 1, onclick: () => degistir((d) => { const a = d.tabakalar; [a[i + 1], a[i]] = [a[i], a[i + 1]]; }, { panel: true, gecmisZorla: true }) }, '↓'),
    h('button', { type: 'button', class: 'ikon', title: 'Sil', onclick: () => tabakaSil(i) }, '×'),
  )));
}
function tabakaAdDegis(i, yeni) {
  yeni = yeni.trim();
  const eski = D.tabakalar[i].ad;
  if (!yeni || yeni === eski) return panelleriKur();
  if (D.tabakalar.some((t) => t.ad === yeni)) { bildir('Bu adda bir tabaka zaten var.', 'hata'); return panelleriKur(); }
  degistir((d) => {
    d.tabakalar[i].ad = yeni;
    for (const e of Object.values(d.ilceler)) if (e.tabaka === eski) e.tabaka = yeni;
    if (U.firca === eski) U.firca = yeni;
  }, { panel: true, gecmisZorla: true });
}
function tabakaSil(i) {
  const ad = D.tabakalar[i].ad;
  degistir((d) => {
    d.tabakalar.splice(i, 1);
    for (const e of Object.values(d.ilceler)) if (e.tabaka === ad) delete e.tabaka;
  }, { panel: true, gecmisZorla: true });
}

// Liste yalnız satırları değişince (il, harita türü, boyama türü) baştan kurulur; öteki değişikliklerde satırlar yerinde
// tazelenir. Baştan kurmak, bir kutudan ötekine geçerken odağı ve o sırada yazılan sayıyı düşürür.
let tabloImza = null;
function ilceTablosuKur() {
  const kap = $('#ilce-tablo');
  const imza = JSON.stringify([D.kapsam, D.boyama, turkiyeMi(D) ? null : D.iller]);
  if (etkinIller(D).length && imza === tabloImza) { satirlariTazele(); ilceAyrintiKur(); return; }
  tabloImza = imza;
  if (!etkinIller(D).length) { kap.replaceChildren(h('p', { class: 'ipucu' }, 'Önce bir il ekleyin.')); $('#ilce-ayrinti').replaceChildren(); return; }
  const satirlar = [];
  // Türkiye haritasında tek liste (81 il, alfabe sırası); çalışma alanında il başlıkları altında ilçeler
  const bolumler = turkiyeMi(D)
    ? [[null, [...birimler(D)].sort((a, b) => trSirala(a.ad, b.ad))]]
    : D.iller.map((k) => [D.iller.length > 1 ? VERI.ilKod[k].ad : null, [...VERI.ilceler[k]].sort((a, b) => (a.ad === 'Merkez' ? -1 : b.ad === 'Merkez' ? 1 : trSirala(a.ad, b.ad)))]);
  for (const [baslik, liste] of bolumler) {
    if (baslik) satirlar.push(h('div', { class: 'grup-baslik' }, baslik));
    for (const c of liste) {
      satirlar.push(h('div', { class: 'ilce-satir', 'data-anahtar': c.anahtar },
        h('button', { type: 'button', class: 'ilce-ad', onclick: () => { U.secili = c.anahtar; cizHarita(); ilceTablosuKur(); } }, c.ad),
        degerMi()
          ? h('input', { type: 'number', step: 'any', placeholder: 'değer', 'aria-label': `${c.ad} değeri`, class: 'deger',
            onchange: (ev) => ilceYaz(c.anahtar, 'deger', ev.target.value === '' ? null : Number(ev.target.value), true) })
          : h('select', { 'aria-label': `${c.ad} tabakası`, onchange: (ev) => ilceYaz(c.anahtar, 'tabaka', ev.target.value, true) }),
        h('input', { type: 'number', min: '0', step: '1', class: 'n', placeholder: 'n', 'aria-label': `${c.ad} n`, oninput: (ev) => ilceYaz(c.anahtar, 'n', ev.target.value === '' ? null : Number(ev.target.value)) }),
      ));
    }
  }
  kap.replaceChildren(...satirlar);
  satirlariTazele();
  ilceAyrintiKur();
}
function satirlariTazele() {
  const adlar = D.tabakalar.map((t) => t.ad), secenekImza = JSON.stringify(adlar);
  const sayiYaz = (el, v) => {
    // yazılmakta olan kutunun metnine (ör. "12,") yalnız durumdaki sayı farklıysa dokunulur
    if (el !== document.activeElement || (el.value === '' ? null : Number(el.value)) !== (v ?? null)) el.value = v ?? '';
  };
  for (const satir of document.querySelectorAll('#ilce-tablo .ilce-satir')) {
    const e = D.ilceler[satir.dataset.anahtar] || {};
    satir.classList.toggle('secili', U.secili === satir.dataset.anahtar);
    sayiYaz(satir.querySelector('.n'), e.n);
    const deger = satir.querySelector('.deger'), sec = satir.querySelector('select');
    if (deger) sayiYaz(deger, e.deger);
    if (sec) {
      if (sec.dataset.imza !== secenekImza) {
        sec.replaceChildren(h('option', { value: '' }, '—'), ...adlar.map((ad) => h('option', { value: ad }, ad)));
        sec.dataset.imza = secenekImza;
      }
      sec.value = adlar.includes(e.tabaka) ? e.tabaka : '';
    }
  }
}
function ilceAyrintiKur() {
  const kap = $('#ilce-ayrinti');
  const c = birimler(D).find((x) => x.anahtar === U.secili);
  if (!c) { kap.replaceChildren(h('p', { class: 'ipucu' }, `Haritada ya da listede bir ${turkiyeMi(D) ? 'ile' : 'ilçeye'} tıklayınca ayrıntısı burada açılır. Etiketi sürükleyerek taşıyın, çift tıklayarak yerine koyun.`)); return; }
  const e = D.ilceler[c.anahtar] || {};
  kap.replaceChildren(h('div', { class: 'ayrinti' },
    h('div', { class: 'ayrinti-baslik' }, c.il ? c.ad : `${c.ad} · ${VERI.ilKod[c.kod].ad}`),
    h('label', { class: 'satir' }, h('span', {}, 'Etiket metni'),
      h('textarea', { rows: 2, placeholder: c.ad + ' (alt satır için Enter)', oninput: (ev) => ilceYaz(c.anahtar, 'etiket', ev.target.value || null) }, e.etiket || '')),
    h('div', { class: 'satir-dugme' },
      h('button', { type: 'button', class: 'kucuk', disabled: !e.konum, onclick: () => ilceYaz(c.anahtar, 'konum', null, true) }, 'Etiketi yerine koy'),
      h('button', { type: 'button', class: 'kucuk', onclick: () => { U.secili = null; cizHarita(); ilceTablosuKur(); } }, 'Seçimi kaldır')),
  ));
}
function ilceYaz(anahtar, alan, deger, panel = false) {
  degistir((d) => {
    const e = { ...(d.ilceler[anahtar] || {}) };
    if (deger === null || deger === '' || deger === undefined) delete e[alan]; else e[alan] = deger;
    if (Object.keys(e).length) d.ilceler[anahtar] = e; else delete d.ilceler[anahtar];
  }, { gecmisZorla: panel });
  if (panel) { tabakalariKur(); satirlariTazele(); if (alan === 'konum') ilceAyrintiKur(); }
}

function gruplariKur() {
  const sayi = {};
  for (const p of D.noktalar) sayi[p.grup] = (sayi[p.grup] || 0) + 1;
  $('#nokta-ozet').textContent = D.noktalar.length ? `${D.noktalar.length} nokta, ${D.gruplar.length} grup.` : 'Henüz nokta yok. CSV yükleyin ya da “Nokta ekle” moduyla haritaya tıklayın.';
  if (U.grup >= D.gruplar.length) U.grup = 0;
  $('#gruplar').replaceChildren(...D.gruplar.map((g, i) => h('div', { class: 'grup' },
    h('input', { type: 'radio', name: 'ekleme-grubu', checked: U.grup === i, title: 'Haritaya tıklanınca bu gruba nokta eklenir', onchange: () => (U.grup = i) }),
    h('input', { type: 'color', value: g.renk, 'aria-label': 'Renk', oninput: (e) => degistir((d) => (d.gruplar[i].renk = e.target.value)) }),
    h('input', { value: g.ad, 'aria-label': 'Grup adı', onchange: (e) => grupAdDegis(i, e.target.value) }),
    h('select', { 'aria-label': 'Şekil', onchange: (e) => degistir((d) => (d.gruplar[i].sekil = e.target.value)) },
      ...NOKTA_SEKILLERI.map((s) => h('option', { value: s, selected: g.sekil === s }, { daire: '●', ucgen: '▲', kare: '■', elmas: '◆' }[s]))),
    h('input', { type: 'number', min: '1.5', max: '12', step: '0.5', value: g.boyut, title: 'Boyut (pt)', 'aria-label': 'Boyut', oninput: (e) => degistir((d) => (d.gruplar[i].boyut = Number(e.target.value) || 4)) }),
    h('span', { class: 'say' }, sayi[g.ad] || 0),
    h('button', { type: 'button', class: 'ikon', title: 'Grubu ve noktalarını sil', onclick: () => grupSil(i) }, '×'),
  )), h('button', { type: 'button', class: 'kucuk', onclick: () => degistir((d) => d.gruplar.push(yeniGrup(`Grup ${d.gruplar.length + 1}`, d.gruplar.length)), { panel: true, gecmisZorla: true }) }, '+ Grup'));
}
function grupAdDegis(i, yeni) {
  yeni = yeni.trim();
  const eski = D.gruplar[i].ad;
  if (!yeni || yeni === eski) return gruplariKur();
  if (D.gruplar.some((g) => g.ad === yeni)) { bildir('Bu adda bir grup zaten var.', 'hata'); return gruplariKur(); }
  degistir((d) => { d.gruplar[i].ad = yeni; for (const p of d.noktalar) if (p.grup === eski) p.grup = yeni; }, { panel: true, gecmisZorla: true });
}
function grupSil(i) {
  const ad = D.gruplar[i].ad;
  const n = D.noktalar.filter((p) => p.grup === ad).length;
  if (D.gruplar.length === 1 && !n) return bildir('En az bir grup kalmalı.');
  if (n && !confirm(`“${ad}” grubu ve ${n} noktası silinsin mi? (Geri al ile dönebilirsiniz.)`)) return;
  degistir((d) => {
    d.noktalar = d.noktalar.filter((p) => p.grup !== ad);
    d.gruplar.splice(i, 1);
    if (!d.gruplar.length) d.gruplar.push(yeniGrup('Örnekleme noktası', 0));
  }, { panel: true, gecmisZorla: true });
}

// ---------- il ekle / çıkar ----------
async function ilEkle(ad) {
  const il = VERI.ilKod[ad] || ilBul(ad);
  if (!il) return bildir(`“${ad}” adlı il bulunamadı.`, 'hata');
  if (D.iller.includes(il.kod)) return;
  await ilceleriYukle(il.kod);
  degistir((d) => { d.iller.push(il.kod); d.gorunum.ofset = [0, 0]; }, { panel: true, gecmisZorla: true });
}
function ilCikar(kod) {
  degistir((d) => {
    d.iller = d.iller.filter((k) => k !== kod);
    for (const a of Object.keys(d.ilceler)) if (a.startsWith(kod + '/')) delete d.ilceler[a];
    if (d.il_sinir_renk?.[kod]) { d.il_sinir_renk = { ...d.il_sinir_renk }; delete d.il_sinir_renk[kod]; }
    d.gorunum.ofset = [0, 0];
  }, { panel: true, gecmisZorla: true });
  if (U.secili?.startsWith(kod + '/')) U.secili = null;
}

// ---------- fare ----------
function svgNokta(ev) {
  const svg = kagit.querySelector('svg');
  const b = svg.getBoundingClientRect();
  const s = son.W / b.width;
  return [(ev.clientX - b.left) * s, (ev.clientY - b.top) * s];
}
function transformOku(el) {
  const m = /translate\(([-\d.]+),([-\d.]+)\)/.exec(el.getAttribute('transform') || '');
  return m ? [+m[1], +m[2]] : [0, 0];
}
let surukle = null;
let panKare = 0;
// imlecin altındaki harita paneli (uzak iller ayrı panellerdeyse birden çok olabilir)
const alanBul = (p) => (son?.alanlar || []).find(({ F }) => p[0] >= F.x && p[0] <= F.x + F.w && p[1] >= F.y && p[1] <= F.y + F.h) || null;
const cerceveIcinde = (p) => !!alanBul(p);

kagit.addEventListener('pointerdown', (ev) => {
  if (ev.button !== 0 || !son?.f) return;
  const p = svgNokta(ev);
  const el = ev.target.closest('[data-surukle]');
  const ilce = ev.target.closest('[data-ilce]');
  surukle = { p0: p, c0: [ev.clientX, ev.clientY], el, ilce, hareket: false, ofset0: [...D.gorunum.ofset], icinde: cerceveIcinde(p) };
  if (el && U.mod === 'sec') surukle.t0 = transformOku(el);
  kagit.setPointerCapture(ev.pointerId);
});
kagit.addEventListener('pointermove', (ev) => {
  if (!surukle) return;
  const dxC = ev.clientX - surukle.c0[0], dyC = ev.clientY - surukle.c0[1];
  if (!surukle.hareket && Math.hypot(dxC, dyC) < 4) return;
  // yalnız seç modunda öğe taşıma ya da çalışma alanını kaydırma bir değişikliktir; öteki sürüklemeler geçmişe yazılmaz
  // kaydırma yalnız tek panelde (çok panelde her panel kendi illerine oturur)
  const etkin = U.mod === 'sec' && (surukle.el || (surukle.icinde && son.alanlar.length === 1));
  if (!surukle.hareket) { surukle.hareket = true; if (etkin) gecmiseYaz(true); }
  const p = svgNokta(ev);
  const dx = p[0] - surukle.p0[0], dy = p[1] - surukle.p0[1];
  surukle.d = [dx, dy];
  if (!etkin) return;
  if (surukle.el) {
    const [x, y] = surukle.t0;
    surukle.el.setAttribute('transform', `translate(${x + dx},${y + dy})`);
  } else {
    // haritayı kaydır
    const f = son.f;
    D.gorunum.ofset = [surukle.ofset0[0] - dx / (f.c * f.k), surukle.ofset0[1] + dy / f.k];
    if (!panKare) panKare = requestAnimationFrame(() => { panKare = 0; cizHarita(); });
  }
});
kagit.addEventListener('pointerup', (ev) => {
  const s = surukle;
  surukle = null;
  if (!s) return;
  if (!s.hareket) return tikla(ev, s);
  if (U.mod !== 'sec' || (!s.el && !(s.icinde && son.alanlar.length === 1))) return;
  if (s.el) birak(s); else { kaydet(); cizHarita(); }
});
kagit.addEventListener('pointercancel', () => { surukle = null; cizHarita(); });

function birak(s) {
  const [tip, ...ad] = s.el.dataset.surukle.split(':');
  const anahtar = ad.join(':');
  const f = (alanBul(s.p0) || son.alanlar[0]).f, F = son.L.cerceve;
  const [x, y] = [s.t0[0] + s.d[0], s.t0[1] + s.d[1]];
  const ll = (px, py) => f.ters(px, py).map((v) => +v.toFixed(4));
  D = { ...D };
  if (tip === 'etiket') D.ilceler[anahtar] = { ...(D.ilceler[anahtar] || {}), konum: ll(x, y) };
  else if (tip === 'komsu') D.komsu = { ...D.komsu, [anahtar]: { ...(D.komsu[anahtar] || {}), konum: ll(x, y) } };
  else if (tip === 'nokta') {
    const i = +anahtar, p = D.noktalar[i];
    const [px, py] = f(p.lon, p.lat);
    const [lon, lat] = f.ters(px + s.d[0], py + s.d[1]);
    D.noktalar[i] = { ...p, lon: +lon.toFixed(6), lat: +lat.toFixed(6) };
  } else if (tip === 'oge') D.yerlesim = { ...D.yerlesim, [anahtar]: [+((x - F.x) / F.w).toFixed(4), +((y - F.y) / F.h).toFixed(4)] };
  kaydet(); cizHarita();
  if (tip === 'etiket') ilceAyrintiKur();
}

function tikla(ev, s) {
  const f = (alanBul(s.p0) || son.alanlar[0]).f;
  if (U.mod === 'sec') {
    U.secili = s.ilce ? s.ilce.dataset.ilce : null;
    if (s.el?.dataset.surukle.startsWith('etiket:')) U.secili = s.el.dataset.surukle.slice(7);
    cizHarita(); ilceTablosuKur();
    if (U.secili) document.querySelector(`.ilce-satir[data-anahtar="${CSS.escape(U.secili)}"]`)?.scrollIntoView({ block: 'nearest' });
  } else if (U.mod === 'boya') {
    if (!s.ilce) return;
    if (degerMi()) return bildir('Sayısal boyamada renk değerden gelir: değeri listeden ya da tablodan girin. Tabakayla boyamak için “Haritayı boya”yı değiştirin.');
    const a = s.ilce.dataset.ilce;
    const mevcut = D.ilceler[a]?.tabaka;
    ilceYaz(a, 'tabaka', U.firca && mevcut !== U.firca ? U.firca : null, true);
  } else if (U.mod === 'nokta') {
    const nokta = s.el?.dataset.surukle?.startsWith('nokta:') ? +s.el.dataset.surukle.slice(6) : null;
    if (nokta !== null) degistir((d) => d.noktalar.splice(nokta, 1), { panel: true, gecmisZorla: true });
    else if (!s.icinde || s.el) {
      // panel a/b, kenar boşluğu, lejant ya da ölçek: buradan nokta eklenmez
      bildir('Nokta yalnızca çalışma alanı haritasının içine, boş bir yere tıklanarak eklenir.');
    } else {
      const [lon, lat] = f.ters(s.p0[0], s.p0[1]);
      const grup = D.gruplar[U.grup]?.ad || D.gruplar[0].ad;
      degistir((d) => d.noktalar.push({ lon: +lon.toFixed(6), lat: +lat.toFixed(6), grup }), { gecmisZorla: true });
      gruplariKur();
    }
  }
}
kagit.addEventListener('dblclick', (ev) => {
  const el = ev.target.closest('[data-surukle]');
  if (!el || U.mod !== 'sec') return;
  const [tip, ...ad] = el.dataset.surukle.split(':');
  const anahtar = ad.join(':');
  if (tip === 'etiket') ilceYaz(anahtar, 'konum', null, true);
  else if (tip === 'komsu') degistir((d) => { const k = { ...(d.komsu[anahtar] || {}) }; delete k.konum; d.komsu[anahtar] = k; }, { gecmisZorla: true });
  else if (tip === 'oge') degistir((d) => (d.yerlesim[anahtar] = null), { gecmisZorla: true });
});

// ---------- araç çubuğu ----------
for (const b of document.querySelectorAll('[data-mod]')) {
  b.addEventListener('click', () => {
    U.mod = b.dataset.mod;
    document.querySelectorAll('[data-mod]').forEach((x) => x.classList.toggle('aktif', x === b));
    kagit.className = 'kagit mod-' + U.mod;
  });
}
kagit.className = 'kagit mod-sec';
$('#firca').addEventListener('change', (e) => {
  U.firca = e.target.value;
  document.querySelector('[data-mod="boya"]').click();
});
$('#geri').addEventListener('click', geriAl);
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); geriAl(); }
});

function disaHazir() {
  if (!etkinIller(D).length) { bildir('Önce bir il seçin.', 'hata'); return null; }
  return ciz(D, null);
}
// dışa aktarma sonrası: kontrol uyarısı varsa kısaca söyle
function kontrolUyar(mesaj) {
  const uy = kontrolKur().filter((k) => k.tur === 'uyari');
  if (uy.length) bildir(`${mesaj ? mesaj + ' ' : ''}Kontrolde ${uy.length} uyarı var: ${uy[0].metin}${uy.length > 1 ? ' (diğerleri “Dergi, dil ve kontrol” bölümünde)' : ''}`, 'uyari');
  else if (mesaj) bildir(mesaj);
}
$('#svg-indir').addEventListener('click', () => { const c = disaHazir(); if (c) { svgIndir(c.svg, dosyaAdi()); kontrolUyar('SVG hazır.'); } });
async function goruntuIndir(bicim, dpi) {
  const c = disaHazir(); if (!c) return;
  bildir(`${bicim.toUpperCase()} hazırlanıyor (${dpi} dpi)…`);
  try {
    if (bicim === 'tiff') {
      const r = await tiffIndir(c.svg, c.W, c.H, dpi, dosyaAdi());
      const mb = r.bayt / 1048576;
      kontrolUyar(`TIFF hazır: ${r.cw} × ${r.ch} px, ${dpi} dpi, LZW, ${mb.toFixed(1).replace('.', ',')} MB.` + (mb > 10 ? ' PLOS 10 MB sınırını aşıyor; daha düşük dpi deneyin.' : ''));
    } else {
      const r = await pngIndir(c.svg, c.W, c.H, dpi, dosyaAdi());
      kontrolUyar(`PNG hazır: ${r.cw} × ${r.ch} px, ${dpi} dpi.`);
    }
  } catch (err) { bildir(err.message, 'hata'); }
}
$('#png600').addEventListener('click', () => goruntuIndir('png', 600));
$('#goruntu').addEventListener('change', (e) => { const [b, dpi] = e.target.value.split(':'); e.target.value = ''; if (b) goruntuIndir(b, Number(dpi)); });
$('#pdf').addEventListener('click', () => { const c = disaHazir(); if (c) { pdfYazdir(c.svg, c.W, c.H, dosyaAdi()); kontrolUyar('Yazdırma penceresinde hedef olarak “PDF olarak kaydet”i seçin; kenar boşluğu “Yok”.'); } });

// ---------- panel olayları ----------
$('#il-sec').addEventListener('change', async (e) => { const v = e.target.value; e.target.value = ''; if (v) await ilEkle(v); });
// tüm illerin sınır rengi: genel rengi değiştirir, ile özel renkleri temizler
$('#il-renk-farkli').addEventListener('click', () => degistir((d) => { d.il_sinir_renk = Object.fromEntries(d.iller.map((k, i) => [k, SINIR_RENKLERI[i % SINIR_RENKLERI.length]])); }, { panel: true, gecmisZorla: true }));
$('#il-renk-tek').addEventListener('click', () => degistir((d) => { d.il_sinir_renk = {}; }, { panel: true, gecmisZorla: true }));
$('#il-sinir-w').addEventListener('change', (e) => degistir((d) => (d.il_sinir_w = Number(e.target.value)), { gecmisZorla: true }));
$('#il-sinir-hepsi').addEventListener('input', (e) => degistir((d) => { d.renk.il_sinir = e.target.value; d.il_sinir_renk = {}; }, { panel: true }));
$('#gen').addEventListener('change', (e) => degistir((d) => (d.boyut.gen = Math.min(30, Math.max(6, Number(e.target.value) || 16.5))), { panel: true }));
$('#yuk').addEventListener('change', (e) => degistir((d) => (d.boyut.yuk = Math.min(30, Math.max(5, Number(e.target.value) || 14)))));
$('#oto').addEventListener('change', (e) => degistir((d) => (d.boyut.oto = e.target.checked)));
$('#pay').addEventListener('input', (e) => degistir((d) => (d.gorunum.pay = Number(e.target.value))));
$('#gorunum-sifirla').addEventListener('click', () => degistir((d) => (d.gorunum.ofset = [0, 0]), { gecmisZorla: true }));
$('#yerlesim-sifirla').addEventListener('click', () => degistir((d) => { d.yerlesim = { lejant: null, olcek: null, kuzey: null, inset: null }; d.komsu = {}; }, { gecmisZorla: true }));
$('#tabaka-ekle').addEventListener('click', () => degistir((d) => {
  let i = d.tabakalar.length + 1; while (d.tabakalar.some((t) => t.ad === `Tabaka ${i}`)) i++;
  d.tabakalar.push({ ad: `Tabaka ${i}`, renk: '#cccccc' });
}, { panel: true, gecmisZorla: true }));
for (const [ad, p] of Object.entries(SAYISAL_PALETLER)) $('#sayisal-palet').append(h('option', { value: ad }, ad + (p.tur === 'iraksak' ? '' : '')));
$('#sayisal-esik').addEventListener('change', (e) => degistir((d) => (d.sayisal.esikler = esikOku(e.target.value)), { panel: true, gecmisZorla: true }));
const palet = $('#palet');
for (const ad of Object.keys(PALETLER)) palet.append(h('option', { value: ad }, ad));
palet.addEventListener('change', () => {
  const p = PALETLER[palet.value]; palet.value = '';
  if (p) degistir((d) => d.tabakalar.forEach((t, i) => (t.renk = p[i % p.length])), { panel: true, gecmisZorla: true });
});
for (const el of document.querySelectorAll('[data-yol]')) {
  const olay = el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input';
  el.addEventListener(olay, () => {
    let v;
    if (el.type === 'checkbox') v = el.checked;
    else if (el.type === 'number') v = el.value === '' ? null : Number(el.value);
    else if (el.type === 'range') v = Number(el.value);
    else v = el.value;
    degistir((d) => yolYaz(d, el.dataset.yol, v), { panel: el.hasAttribute('data-panel') });
  });
}

$('#csv').addEventListener('change', async (e) => {
  const dosya = e.target.files[0]; e.target.value = '';
  if (!dosya) return;
  try {
    const r = noktaCsvOku(csvMetni(await dosya.arrayBuffer()));
    degistir((d) => {
      const varsay = d.gruplar[U.grup]?.ad || d.gruplar[0].ad;
      for (const p of r.noktalar) {
        if (!p.grup) p.grup = varsay;
        if (!d.gruplar.some((g) => g.ad === p.grup)) {
          // tek varsayılan grup boşsa yeniden kullan
          if (d.gruplar.length === 1 && !d.noktalar.length && d.gruplar[0].ad === 'Örnekleme noktası' && r.sutunlar.includes('grup')) d.gruplar[0].ad = p.grup;
          else d.gruplar.push(yeniGrup(p.grup, d.gruplar.length));
        }
        d.noktalar.push(p);
      }
    }, { panel: true, gecmisZorla: true });
    let m = `${r.noktalar.length} nokta eklendi.`;
    if (r.hatalar.length) m += ` ${r.hatalar.length} satır okunamadı (ör. satır ${r.hatalar.slice(0, 3).join(', ')}).`;
    if (r.utm) m += ` ${r.utm} satırda değerler metre cinsinden (UTM gibi) görünüyor; ondalık dereceye çevirip yükleyin.`;
    if (r.takas) m += ` ${r.takas} satırda enlem/boylam yer değiştirmişti, düzeltildi.`;
    const nd = noktaDenetimi({ ...D, noktalar: r.noktalar });
    if (etkinIller(D).length && nd.disarda) m += ` ${nd.disarda} nokta ${turkiyeMi(D) ? 'Türkiye sınırının' : 'seçili illerin'} dışında: ${noktaOzeti(nd)}.`;
    else if (!etkinIller(D).length && r.disarda) m += ` ${r.disarda} nokta Türkiye dışında görünüyor.`;
    bildir(m, r.hatalar.length || r.utm || nd.disarda ? 'uyari' : '');
  } catch (err) { bildir(err.message, 'hata'); }
});
$('#n-say').addEventListener('click', () => {
  if (!D.noktalar.length) return bildir('Önce nokta ekleyin.');
  const ilceler = birimler(D);
  let disarda = 0;
  const say = {};
  for (const p of D.noktalar) {
    const c = ilceler.find((c) => p.lon >= c.kutu[0] && p.lon <= c.kutu[2] && p.lat >= c.kutu[1] && p.lat <= c.kutu[3] && cokgenIcinde(p.lon, p.lat, c.g));
    if (c) say[c.anahtar] = (say[c.anahtar] || 0) + 1; else disarda++;
  }
  degistir((d) => { for (const [a, n] of Object.entries(say)) d.ilceler[a] = { ...(d.ilceler[a] || {}), n }; }, { panel: true, gecmisZorla: true });
  bildir(`${Object.keys(say).length} ${birimAdi()}in n değeri nokta sayısından yazıldı.` + (disarda ? ` ${disarda} nokta ${turkiyeMi(D) ? 'Türkiye sınırının' : 'seçili illerin'} dışında: ${noktaOzeti(noktaDenetimi(D))}.` : ''), disarda ? 'uyari' : '');
});
$('#nokta-sil').addEventListener('click', () => {
  if (!D.noktalar.length) return;
  if (confirm(`${D.noktalar.length} noktanın tümü silinsin mi? (Geri al ile dönebilirsiniz.)`)) degistir((d) => (d.noktalar = []), { panel: true, gecmisZorla: true });
});

$('#json-kaydet').addEventListener('click', () => { if (!etkinIller(D).length) return bildir('Önce bir il seçin.', 'hata'); jsonIndir(ayarDosyasi(D), dosyaAdi()); });
$('#json-ac').addEventListener('change', async (e) => {
  const dosya = e.target.files[0]; e.target.value = '';
  if (!dosya) return;
  try {
    const { durum, uyarilar } = await ayarOku(JSON.parse(await dosya.text()));
    gecmiseYaz(true);
    D = durum; U.secili = null;
    kaydet(); panelleriKur(); cizHarita();
    bildir(uyarilar.length ? 'Ayar açıldı. ' + uyarilar.join(' ') : 'Ayar açıldı.', uyarilar.length ? 'uyari' : '');
  } catch (err) { bildir('Ayar dosyası okunamadı: ' + err.message, 'hata'); }
});
// Açık haritanın yerine yenisi geçmeden önce ne silineceğini, neyin korunacağını söyleyip onay alır
function yerineGecsinMi(soru) {
  const { sil, koru } = veriOzeti(D);
  return confirm(soru + (sil ? `\n\nSilinecek: ${sil}.` : '') + (koru ? `\nÖteki harita türünde korunacak: ${koru}.` : '')
    + '\n\nYalnız bu sayfa açıkken “Geri al” ile dönebilirsiniz. Saklamak için önce “Ayarı kaydet (.json)”ı kullanın.');
}
$('#yeni').addEventListener('click', () => {
  if (!yerineGecsinMi('Bu harita sıfırlansın mı?')) return;
  gecmiseYaz(true); D = otekiTuruKoru(kapsamUygula(varsayilan(), D.kapsam), D); U.secili = null; kaydet(); panelleriKur(); cizHarita();
});
$('#kapsam').addEventListener('change', (e) => {
  U.secili = null;
  degistir((d) => kapsamUygula(d, e.target.value), { panel: true, gecmisZorla: true });
});

// ---------- il/ilçe tablosu (CSV) ----------
$('#birim-sablon').addEventListener('click', () => {
  const tr = turkiyeMi(D);
  if (!tr && !D.iller.length) return bildir('Önce bir il ekleyin.', 'hata');
  const liste = tr ? [...birimler(D)].sort((a, b) => trSirala(a.ad, b.ad)) : birimler(D);
  const satirlar = liste.map((c) => {
    const e = D.ilceler[c.anahtar] || {};
    const v = Number.isFinite(e.deger) ? String(e.deger).replace('.', ',') : '';
    return [...(tr ? [c.ad] : [VERI.ilKod[c.kod].ad, c.ad]), e.tabaka || '', v, e.n ?? ''];
  });
  metinIndir(csvYaz([...(tr ? ['il'] : ['il', 'ilce']), 'tabaka', 'deger', 'n'], satirlar), dosyaAdi() + '_tablo.csv');
  bildir(`Şablon indirildi (${liste.length} ${birimAdi()}). Tabaka adları: ${D.tabakalar.map((t) => t.ad).join(', ')}; yeni ad yazarsanız yeni tabaka açılır.`);
});
$('#birim-csv').addEventListener('change', async (e) => {
  const dosya = e.target.files[0]; e.target.value = '';
  if (!dosya) return;
  try {
    const r = tabloCsvOku(csvMetni(await dosya.arrayBuffer()));
    const tr = turkiyeMi(D);
    if (!tr && !D.iller.length) return bildir('Önce tablodaki illeri ekleyin.', 'hata');
    const bulunamayan = [], belirsiz = [];
    const atama = [];
    for (const k of r.kayitlar) {
      let anahtar = null;
      if (tr) { const il = ilBul(k.il || k.ilce); if (il) anahtar = IL_ONEK + il.kod; }
      else if (k.ilce) {
        // il sütunu doluysa il de tutmalı: bilinmeyen bir ilin ilçesi başka ildeki adaşına yazılmasın
        const il = k.il ? ilBul(k.il) : null;
        const adaylar = k.il && !il ? [] : ilceAdaylari(il ? `${k.ilce} (${il.ad})` : k.ilce, D.iller);
        if (adaylar.length > 1) { belirsiz.push(k.ilce); continue; }
        if (adaylar.length) anahtar = adaylar[0].anahtar;
      }
      if (!anahtar) { bulunamayan.push(tr ? k.il || k.ilce : k.ilce ? `${k.ilce}${k.il ? ' (' + k.il + ')' : ''}` : k.il); continue; }
      atama.push([anahtar, k]);
    }
    const yeniTabaka = [];
    degistir((d) => {
      for (const [a, k] of atama) {
        const o = { ...(d.ilceler[a] || {}) };
        if (k.tabaka) {
          if (!d.tabakalar.some((t) => t.ad === k.tabaka)) {
            const p = PALETLER['Kategorik (Okabe-Ito)'];
            d.tabakalar.push({ ad: k.tabaka, renk: p[d.tabakalar.length % p.length] });
            yeniTabaka.push(k.tabaka);
          }
          o.tabaka = k.tabaka;
        }
        if (k.n !== undefined) o.n = k.n;
        if (k.deger !== undefined) o.deger = k.deger;
        d.ilceler[a] = o;
      }
    }, { panel: true, gecmisZorla: true });
    let m = `${atama.length} ${birimAdi()} tablodan yazıldı.`;
    if (yeniTabaka.length) m += ` Yeni tabaka: ${yeniTabaka.join(', ')} (renklerini “Örnekleme tabakaları”ndan değiştirin).`;
    if (bulunamayan.length) m += ` Bulunamayan ${bulunamayan.length} ad: ${bulunamayan.slice(0, 6).join(', ')}${bulunamayan.length > 6 ? '…' : ''}.`;
    if (belirsiz.length) m += ` Birden çok ilde olan ${belirsiz.length} ad yazılmadı: ${[...new Set(belirsiz)].slice(0, 6).join(', ')}; tabloya “il” sütunu ekleyin.`;
    if (r.hatalar.length) m += ` ${r.hatalar.length} satırda n okunamadı (satır ${r.hatalar.slice(0, 3).join(', ')}).`;
    bildir(m, bulunamayan.length || belirsiz.length || r.hatalar.length ? 'uyari' : '');
  } catch (err) { bildir(err.message, 'hata'); }
});
$('#ornek').addEventListener('click', ornekYukle);

// ---------- kurgusal örnek ----------
function rastgele(tohum) {
  return () => { tohum |= 0; tohum = (tohum + 0x6d2b79f5) | 0; let t = Math.imul(tohum ^ (tohum >>> 15), 1 | tohum); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// Türkiye haritası için kurgusal örnek: bazı illere tabaka, n ve il içinde rastgele noktalar
function turkiyeOrnegi() {
  const d = kapsamUygula(varsayilan(), 'turkiye');
  d.gruplar = [{ ad: 'Örnekleme noktası', renk: '#1d1d1b', sekil: 'daire', boyut: 3 }];
  d.ogeler.ilce_adlari = 'ornekli';
  const plan = {
    'Yüksek risk': ['burdur', 'isparta', 'afyonkarahisar', 'konya', 'kars', 'ardahan', 'erzurum', 'van'],
    'Orta risk': ['antalya', 'denizli', 'usak', 'kutahya', 'agri', 'mus', 'bitlis', 'sivas', 'kayseri'],
    'Düşük risk': ['izmir', 'manisa', 'aydin', 'mugla', 'balikesir', 'bursa', 'samsun', 'trabzon'],
    'Karşılaştırma': ['ankara', 'eskisehir', 'edirne', 'tekirdag'],
  };
  const rnd = rastgele(7);
  for (const [tabaka, kodlar] of Object.entries(plan)) {
    for (const kod of kodlar) {
      const il = VERI.ilKod[kod];
      if (!il) continue;
      const hedef = 3 + Math.floor(rnd() * 8);
      let n = 0, deneme = 0;
      while (n < hedef && deneme++ < 5000) {
        const lon = il.bbox[0] + rnd() * (il.bbox[2] - il.bbox[0]);
        const lat = il.bbox[1] + rnd() * (il.bbox[3] - il.bbox[1]);
        if (!cokgenIcinde(lon, lat, il.g)) continue;
        d.noktalar.push({ lon: +lon.toFixed(4), lat: +lat.toFixed(4), grup: 'Örnekleme noktası' });
        n++;
      }
      d.ilceler[IL_ONEK + kod] = { tabaka, n };
    }
  }
  d.kaynak = 'Kurgusal örnek veri. ' + d.kaynak;
  return d;
}

async function ornekYukle() {
  if (veriOzeti(D).sil && !yerineGecsinMi('Kurgusal örnek bu haritanın yerine geçsin mi?')) return;
  if (turkiyeMi(D)) {
    gecmiseYaz(true);
    D = otekiTuruKoru(turkiyeOrnegi(), D); U.secili = null;
    kaydet(); panelleriKur(); cizHarita();
    return bildir('Kurgusal Türkiye örneği yüklendi (29 il; sayılar ve noktalar uydurmadır).');
  }
  const kod = 'burdur';
  const ilceler = await ilceleriYukle(kod);
  const d = varsayilan();
  d.iller = [kod];
  d.gruplar = [
    { ad: 'Kan örneği', renk: '#1d1d1b', sekil: 'daire', boyut: 3.6 },
    { ad: 'Dışkı örneği', renk: '#0072B2', sekil: 'ucgen', boyut: 4 },
  ];
  const plan = { 'Yeşilova': ['Yüksek risk', 9], 'Karamanlı': ['Yüksek risk', 6], 'Tefenni': ['Yüksek risk', 5], 'Merkez': ['Orta risk', 8], 'Bucak': ['Orta risk', 7], 'Gölhisar': ['Düşük risk', 5], 'Çeltikçi': ['Karşılaştırma', 4] };
  const rnd = rastgele(42);
  for (const c of ilceler) {
    const p = plan[c.ad];
    if (!p) continue;
    d.ilceler[c.anahtar] = { tabaka: p[0] };
    let n = 0, deneme = 0;
    while (n < p[1] && deneme++ < 5000) {
      const lon = c.kutu[0] + rnd() * (c.kutu[2] - c.kutu[0]);
      const lat = c.kutu[1] + rnd() * (c.kutu[3] - c.kutu[1]);
      if (!cokgenIcinde(lon, lat, c.g)) continue;
      d.noktalar.push({ lon: +lon.toFixed(5), lat: +lat.toFixed(5), grup: rnd() < 0.7 ? 'Kan örneği' : 'Dışkı örneği' });
      n++;
    }
    d.ilceler[c.anahtar].n = n;
  }
  d.kaynak = 'Kurgusal örnek veri. ' + d.kaynak;
  gecmiseYaz(true);
  D = otekiTuruKoru(d, D); U.secili = null;
  kaydet(); panelleriKur(); cizHarita();
  bildir('Kurgusal örnek yüklendi (Burdur; sayılar ve noktalar uydurmadır).');
}

// ---------- başlangıç ----------
// Araçlar ve panel index.html'de "inert" başlar; harita eksiksiz açılınca etkinleşir. Kaydetme de o ana kadar kapalıdır.
//  - sınır verisi inmezse: kayda dokunulmaz, "Yeniden dene" gösterilir
//  - kayıt okunamıyorsa: ham hâli BOZUK anahtarına taşınır, boş haritayla başlanır ve bildirilir
const BOZUK = ANAHTAR + '.bozuk';
async function basla() {
  kagit.replaceChildren(h('p', { class: 'acilis' }, 'Harita yükleniyor…'));
  let kayit = null, depoVar = true, bozuk = false;
  try { kayit = localStorage.getItem(ANAHTAR); } catch { depoVar = false; }
  let d = varsayilan();
  if (kayit) { try { d = tamamla(JSON.parse(kayit)); } catch { bozuk = true; } }
  try {
    await illeriYukle();
    d.iller = d.iller.filter((k) => VERI.ilKod[k]);
    for (const k of d.iller) await ilceleriYukle(k);
  } catch (err) {
    kagit.replaceChildren(h('div', { class: 'acilis', role: 'alert' },
      h('p', {}, h('strong', {}, 'Sınır verisi yüklenemedi.')),
      h('p', {}, (kayit ? 'Kayıtlı haritanız duruyor, silinmedi. ' : '') + 'İnternet bağlantınızı kontrol edip yeniden deneyin.'),
      h('p', { class: 'ipucu' }, err.message),
      h('button', { type: 'button', class: 'dugme', onclick: basla }, 'Yeniden dene')));
    return;
  }
  D = d;
  try { panelleriKur(); cizHarita(); } catch (err) {
    console.error(err);
    bozuk = true;
    D = varsayilan();
    panelleriKur(); cizHarita();
  }
  if (bozuk) { try { localStorage.setItem(BOZUK, kayit); } catch { depoVar = false; } }
  kayitAcik = depoVar;
  for (const el of document.querySelectorAll('[data-acilis]')) el.inert = false;
  if (!depoVar) bildir('Tarayıcı kaydı kullanılamıyor: değişiklikler saklanmayacak. Haritayı “Ayarı kaydet (.json)” ile saklayın.', 'hata');
  else if (bozuk) bildir('Kayıtlı harita okunamadı; boş haritayla başlandı. Eski kaydın bir kopyası tarayıcıda saklandı.', 'hata');
}
basla();
