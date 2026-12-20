// Dışa aktarma: SVG, dpi bilgisi gömülü PNG ve TIFF, yazdır→PDF, JSON. Hepsi tarayıcıda; hiçbir şey sunucuya gitmez.
import { tiffKodla } from './tiff.js?v=983a5d6d0f';

export function indir(blob, ad) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = ad;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

export function svgIndir(svg, ad) {
  indir(new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n', svg], { type: 'image/svg+xml' }), ad + '.svg');
}

export function metinIndir(metin, ad, tip = 'text/csv') {
  indir(new Blob([metin], { type: tip + ';charset=utf-8' }), ad);
}

export function jsonIndir(obj, ad) {
  indir(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }), ad + '.json');
}

// --- PNG + pHYs (Word şekli doğru boyutta açsın diye) ---
const CRC_TABLO = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLO[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function pngDpi(buf, dpi) {
  const src = new Uint8Array(buf);
  const ppm = Math.round(dpi / 0.0254);
  const chunk = new Uint8Array(21);
  const dv = new DataView(chunk.buffer);
  dv.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // 'pHYs'
  dv.setUint32(8, ppm);
  dv.setUint32(12, ppm);
  chunk[16] = 1; // metre
  dv.setUint32(17, crc32(chunk.subarray(4, 17)));
  // IHDR: 8 bayt imza + 25 bayt parça = 33
  const out = new Uint8Array(src.length + 21);
  out.set(src.subarray(0, 33), 0);
  out.set(chunk, 33);
  out.set(src.subarray(33), 54);
  return out;
}

// SVG'yi beyaz zeminli tuvale istenen dpi'da çiz
async function tuval(svg, W, H, dpi) {
  const olcek = dpi / 96;
  const cw = Math.round(W * olcek), ch = Math.round(H * olcek);
  if (cw * ch > 200e6) throw new Error(`${cw} × ${ch} piksel tarayıcı için çok büyük; daha düşük dpi seçin.`);
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  await new Promise((ok, hata) => { img.onload = ok; img.onerror = () => hata(new Error('SVG görüntüye çevrilemedi')); img.src = url; });
  const cv = document.createElement('canvas');
  cv.width = cw; cv.height = ch;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, cw, ch);
  ctx.drawImage(img, 0, 0, cw, ch);
  URL.revokeObjectURL(url);
  return { cv, ctx, cw, ch };
}

// TIFF (8 bit RGB, LZW + öngörücü, dpi gömülü)
export async function tiffIndir(svg, W, H, dpi, ad) {
  const { ctx, cw, ch } = await tuval(svg, W, H, dpi);
  const veri = tiffKodla(ctx.getImageData(0, 0, cw, ch).data, cw, ch, dpi);
  indir(new Blob([veri], { type: 'image/tiff' }), `${ad}_${dpi}dpi.tif`);
  return { cw, ch, bayt: veri.length };
}

export async function pngIndir(svg, W, H, dpi, ad) {
  const { cv, cw, ch } = await tuval(svg, W, H, dpi);
  const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
  const buf = await blob.arrayBuffer();
  indir(new Blob([pngDpi(buf, dpi)], { type: 'image/png' }), `${ad}_${dpi}dpi.png`);
  return { cw, ch };
}

// Vektör PDF: SVG'yi sayfa boyutu şekle eşit bir belgeye koyup yazdırma penceresini açar ("PDF olarak kaydet").
export function pdfYazdir(svg, W, H, ad) {
  const wcm = (W / 96) * 2.54, hcm = (H / 96) * 2.54;
  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument;
  doc.open();
  doc.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${ad}</title><style>@page{size:${wcm.toFixed(3)}cm ${hcm.toFixed(3)}cm;margin:0}html,body{margin:0;padding:0}svg{display:block;width:${wcm.toFixed(3)}cm;height:${hcm.toFixed(3)}cm}</style></head><body>${svg}</body></html>`);
  doc.close();
  setTimeout(() => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
    setTimeout(() => iframe.remove(), 2000);
  }, 250);
}
