// Çalışma alanı harita editörü: durum, kenar paneli, fareyle düzenleme.
import { VERI, illeriYukle, ilceleriYukle, ilBul, seciliIlceler } from './veri.js';
import { varsayilan, tamamla, ayarDosyasi, ayarOku, PALETLER, yeniGrup, NOKTA_SEKILLERI, dilUygula, SINIR_RENKLERI } from './durum.js';
import { DERGILER, dergiUygula, onKontrol, noktaDenetimi, noktaOzeti } from './kontrol.js';
import { ciz, CM, ilSinirRengi } from './ciz.js';
import { cokgenIcinde } from './geo.js';
import { svgIndir, pngIndir, tiffIndir, pdfYazdir, jsonIndir } from './disa.js';
import { noktaCsvOku } from './csv.js';

const ANAHTAR = 'sekil-studyo.harita.v1';
const $ = (s) => document.querySelector(s);
const kagit = $('#kagit');

let D = varsayilan();
const U = { mod: 'sec', firca: null, secili: null, grup: 0 };
let son = null; // son çizim: {svg, W, H, f, L}
const gecmis = [];
let sonGecmis = 0;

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
const dosyaAdi = () => 'calisma_alani_' + (D.iller.join('_') || 'harita');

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
  if (rp.gizli.length) notlar.push(`${rp.gizli.length} ilçe adı sığmadı, gizlendi`);
  if (rp.tasinan.length) notlar.push(`${rp.tasinan.length} ad kılavuzla taşındı`);
  const durum = $('#durum');
  durum.textContent = `Önizleme %${Math.round(s * 100)}` + (notlar.length ? ' · ' + notlar.join(' · ') : '');
  durum.title = [rp.gizli.length ? 'Gizlenen: ' + rp.gizli.join(', ') : '', rp.tasinan.length ? 'Taşınan: ' + rp.tasinan.join(', ') : '', notlar.length ? 'Adı elle taşımak ya da yazı ölçeğini küçültmek için ilçeye tıklayın.' : ''].filter(Boolean).join('\n');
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
function panelleriKur() {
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
  $('#il-sinir-hepsi').value = ortak.size === 1 ? [...ortak][0] : D.renk.il_sinir;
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
  for (const e of Object.values(D.ilceler)) if (e.tabaka) sayac[e.tabaka] = (sayac[e.tabaka] || 0) + 1;
  $('#tabakalar').replaceChildren(...D.tabakalar.map((t, i) => h('div', { class: 'tabaka' },
    h('input', { type: 'color', value: t.renk, 'aria-label': 'Renk', oninput: (e) => degistir((d) => (d.tabakalar[i].renk = e.target.value)) }),
    h('input', { value: t.ad, 'aria-label': 'Tabaka adı', onchange: (e) => tabakaAdDegis(i, e.target.value) }),
    h('span', { class: 'say', title: 'Bu tabakadaki ilçe sayısı' }, sayac[t.ad] || 0),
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

function ilceTablosuKur() {
  const kap = $('#ilce-tablo');
  if (!D.iller.length) { kap.replaceChildren(h('p', { class: 'ipucu' }, 'Önce bir il ekleyin.')); $('#ilce-ayrinti').replaceChildren(); return; }
  const satirlar = [];
  for (const k of D.iller) {
    if (D.iller.length > 1) satirlar.push(h('div', { class: 'grup-baslik' }, VERI.ilKod[k].ad));
    const liste = [...VERI.ilceler[k]].sort((a, b) => (a.ad === 'Merkez' ? -1 : b.ad === 'Merkez' ? 1 : trSirala(a.ad, b.ad)));
    for (const c of liste) {
      const e = D.ilceler[c.anahtar] || {};
      satirlar.push(h('div', { class: 'ilce-satir' + (U.secili === c.anahtar ? ' secili' : ''), 'data-anahtar': c.anahtar },
        h('button', { type: 'button', class: 'ilce-ad', onclick: () => { U.secili = c.anahtar; cizHarita(); ilceTablosuKur(); } }, c.ad),
        h('select', { 'aria-label': `${c.ad} tabakası`, onchange: (ev) => ilceYaz(c.anahtar, 'tabaka', ev.target.value, true) },
          h('option', { value: '' }, '—'),
          ...D.tabakalar.map((t) => h('option', { value: t.ad, selected: e.tabaka === t.ad }, t.ad))),
        h('input', { type: 'number', min: '0', step: '1', value: e.n ?? '', placeholder: 'n', 'aria-label': `${c.ad} n`, oninput: (ev) => ilceYaz(c.anahtar, 'n', ev.target.value === '' ? null : Number(ev.target.value)) }),
      ));
    }
  }
  kap.replaceChildren(...satirlar);
  ilceAyrintiKur();
}
function ilceAyrintiKur() {
  const kap = $('#ilce-ayrinti');
  const c = seciliIlceler(D.iller).find((x) => x.anahtar === U.secili);
  if (!c) { kap.replaceChildren(h('p', { class: 'ipucu' }, 'Haritada ya da listede bir ilçeye tıklayınca ayrıntısı burada açılır. Etiketi sürükleyerek taşıyın, çift tıklayarak yerine koyun.')); return; }
  const e = D.ilceler[c.anahtar] || {};
  kap.replaceChildren(h('div', { class: 'ayrinti' },
    h('div', { class: 'ayrinti-baslik' }, `${c.ad} · ${VERI.ilKod[c.kod].ad}`),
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
  if (panel) { tabakalariKur(); ilceTablosuKur(); }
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
  if (!D.iller.length) { bildir('Önce bir il seçin.', 'hata'); return null; }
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
    degistir((d) => yolYaz(d, el.dataset.yol, v));
  });
}

$('#csv').addEventListener('change', async (e) => {
  const dosya = e.target.files[0]; e.target.value = '';
  if (!dosya) return;
  try {
    const r = noktaCsvOku(await dosya.text());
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
    if (D.iller.length && nd.disarda) m += ` ${nd.disarda} nokta seçili illerin dışında: ${noktaOzeti(nd)}.`;
    else if (!D.iller.length && r.disarda) m += ` ${r.disarda} nokta Türkiye dışında görünüyor.`;
    bildir(m, r.hatalar.length || r.utm || nd.disarda ? 'uyari' : '');
  } catch (err) { bildir(err.message, 'hata'); }
});
$('#n-say').addEventListener('click', () => {
  if (!D.noktalar.length) return bildir('Önce nokta ekleyin.');
  const ilceler = seciliIlceler(D.iller);
  let disarda = 0;
  const say = {};
  for (const p of D.noktalar) {
    const c = ilceler.find((c) => p.lon >= c.kutu[0] && p.lon <= c.kutu[2] && p.lat >= c.kutu[1] && p.lat <= c.kutu[3] && cokgenIcinde(p.lon, p.lat, c.g));
    if (c) say[c.anahtar] = (say[c.anahtar] || 0) + 1; else disarda++;
  }
  degistir((d) => { for (const [a, n] of Object.entries(say)) d.ilceler[a] = { ...(d.ilceler[a] || {}), n }; }, { panel: true, gecmisZorla: true });
  bildir(`${Object.keys(say).length} ilçenin n değeri nokta sayısından yazıldı.` + (disarda ? ` ${disarda} nokta seçili illerin dışında: ${noktaOzeti(noktaDenetimi(D))}.` : ''), disarda ? 'uyari' : '');
});
$('#nokta-sil').addEventListener('click', () => {
  if (!D.noktalar.length) return;
  if (confirm(`${D.noktalar.length} noktanın tümü silinsin mi? (Geri al ile dönebilirsiniz.)`)) degistir((d) => (d.noktalar = []), { panel: true, gecmisZorla: true });
});

$('#json-kaydet').addEventListener('click', () => { if (!D.iller.length) return bildir('Önce bir il seçin.', 'hata'); jsonIndir(ayarDosyasi(D), dosyaAdi()); });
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
$('#yeni').addEventListener('click', () => {
  if (!confirm('Harita sıfırlansın mı? (Geri al ile dönebilirsiniz.)')) return;
  gecmiseYaz(true); D = varsayilan(); U.secili = null; kaydet(); panelleriKur(); cizHarita();
});
$('#ornek').addEventListener('click', ornekYukle);

// ---------- kurgusal örnek ----------
function rastgele(tohum) {
  return () => { tohum |= 0; tohum = (tohum + 0x6d2b79f5) | 0; let t = Math.imul(tohum ^ (tohum >>> 15), 1 | tohum); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
async function ornekYukle() {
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
  D = d; U.secili = null;
  kaydet(); panelleriKur(); cizHarita();
  bildir('Kurgusal örnek yüklendi (Burdur; sayılar ve noktalar uydurmadır).');
}

// ---------- başlangıç ----------
(async function basla() {
  try {
    await illeriYukle();
  } catch (err) {
    kagit.textContent = 'Sınır verisi yüklenemedi: ' + err.message;
    return;
  }
  const kayit = localStorage.getItem(ANAHTAR);
  if (kayit) {
    try {
      D = tamamla(JSON.parse(kayit));
      D.iller = D.iller.filter((k) => VERI.ilKod[k]);
      for (const k of D.iller) await ilceleriYukle(k);
    } catch { D = varsayilan(); }
  }
  panelleriKur();
  cizHarita();
})();
