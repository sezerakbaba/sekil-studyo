// TIFF kodlayıcı: 8 bit RGB, LZW sıkıştırma + yatay fark öngörücüsü (Predictor 2), dpi bilgisi gömülü.
// PLOS gibi TIFF (LZW) isteyen dergiler için; dosya tarayıcıda üretilir.

// TIFF LZW: 9 bitle başlar, kod genişliği libtiff'teki gibi artar ("erken değişim"), 4094'te tablo temizlenir.
function lzw(veri) {
  const CLEAR = 256, EOI = 257;
  let cikti = new Uint8Array(Math.max(1024, veri.length >> 1));
  let n = 0, tampon = 0, bit = 0;
  const yaz = (kod, genislik) => {
    tampon = (tampon << genislik) | kod;
    bit += genislik;
    while (bit >= 8) {
      if (n >= cikti.length) { const yeni = new Uint8Array(cikti.length * 2); yeni.set(cikti); cikti = yeni; }
      cikti[n++] = (tampon >>> (bit - 8)) & 0xff;
      bit -= 8;
    }
    tampon &= (1 << bit) - 1;
  };
  // açık adresli karma tablo: anahtar = önek << 8 | bayt
  const BOY = 1 << 14, MASKE = BOY - 1;
  const anahtar = new Int32Array(BOY), kodlar = new Uint16Array(BOY);
  let siradaki = 258, genislik = 9;
  const sifirla = () => { anahtar.fill(-1); siradaki = 258; genislik = 9; };
  sifirla();
  yaz(CLEAR, 9);
  if (!veri.length) { yaz(EOI, 9); if (bit) yaz(0, 8 - bit); return cikti.subarray(0, n); }
  let onek = veri[0];
  for (let i = 1; i < veri.length; i++) {
    const b = veri[i];
    const k = (onek << 8) | b;
    let h = ((b << 6) ^ onek ^ (onek >>> 7)) & MASKE;
    while (anahtar[h] !== -1 && anahtar[h] !== k) h = (h + 1) & MASKE;
    if (anahtar[h] === k) { onek = kodlar[h]; continue; }
    yaz(onek, genislik);
    anahtar[h] = k; kodlar[h] = siradaki++;
    // libtiff ile aynı: tablo dolunca (4094) temizle; değilse sıradaki kod sığmıyorsa genişliği artır
    // (kod çözücü tablosu bir adım geriden geldiği için bu, TIFF'in "erken değişim" kuralına denk düşer)
    if (siradaki === 4094) { yaz(CLEAR, genislik); sifirla(); }
    else if (siradaki > (1 << genislik) - 1) genislik++;
    onek = b;
  }
  yaz(onek, genislik);
  // EOI'den önce kod çözücü son girdiyi de ekler; genişlik ona göre ayarlanır (libtiff LZWPostEncode)
  siradaki++;
  if (siradaki === 4094) { yaz(CLEAR, genislik); genislik = 9; }
  else if (siradaki > (1 << genislik) - 1) genislik++;
  yaz(EOI, genislik);
  if (bit) yaz(0, 8 - bit);
  return cikti.subarray(0, n);
}

// rgba: Uint8ClampedArray (canvas getImageData), w × h piksel
export function tiffKodla(rgba, w, h, dpi) {
  const satirB = w * 3;
  const satirSerit = Math.max(1, Math.floor(262144 / satirB));
  const seritler = [];
  for (let y0 = 0; y0 < h; y0 += satirSerit) {
    const sat = Math.min(satirSerit, h - y0);
    const ham = new Uint8Array(sat * satirB);
    for (let y = 0; y < sat; y++) {
      const kaynak = (y0 + y) * w * 4, hedef = y * satirB;
      for (let x = 0; x < w; x++) {
        ham[hedef + x * 3] = rgba[kaynak + x * 4];
        ham[hedef + x * 3 + 1] = rgba[kaynak + x * 4 + 1];
        ham[hedef + x * 3 + 2] = rgba[kaynak + x * 4 + 2];
      }
      // yatay fark: her bileşen soldaki pikselin aynı bileşeninden farkı (sondan başa)
      for (let i = satirB - 1; i >= 3; i--) ham[hedef + i] = (ham[hedef + i] - ham[hedef + i - 3]) & 0xff;
    }
    seritler.push(lzw(ham));
  }
  const yazilim = 'Sekil Studyosu\0';
  const etiketler = [
    [256, 4, 1, w], [257, 4, 1, h], [258, 3, 3, null], [259, 3, 1, 5], [262, 3, 1, 2],
    [273, 4, seritler.length, null], [277, 3, 1, 3], [278, 4, 1, satirSerit], [279, 4, seritler.length, null],
    [282, 5, 1, null], [283, 5, 1, null], [284, 3, 1, 1], [296, 3, 1, 2], [305, 2, yazilim.length, null], [317, 3, 1, 2],
  ];
  const ifdBoy = 2 + etiketler.length * 12 + 4;
  // yerleşim: başlık (8) | IFD | ek veriler | şeritler
  let ek = 8 + ifdBoy;
  const ekler = {};
  const ekle = (ad, boy) => { ekler[ad] = ek; ek += boy + (boy & 1); };
  ekle('bps', 6);
  if (seritler.length > 1) { ekle('ofs', seritler.length * 4); ekle('say', seritler.length * 4); }
  ekle('xr', 8); ekle('yr', 8); ekle('sw', yazilim.length);
  let veriBas = ek;
  const toplam = veriBas + seritler.reduce((s, x) => s + x.length, 0);
  const buf = new ArrayBuffer(toplam);
  const dv = new DataView(buf), u8 = new Uint8Array(buf);
  dv.setUint16(0, 0x4949); dv.setUint16(2, 42, true); dv.setUint32(4, 8, true);
  const ofsetler = [];
  let p = veriBas;
  for (const s of seritler) { ofsetler.push(p); u8.set(s, p); p += s.length; }
  let q = 8;
  dv.setUint16(q, etiketler.length, true); q += 2;
  for (const [tag, tip, say, deger] of etiketler) {
    dv.setUint16(q, tag, true); dv.setUint16(q + 2, tip, true); dv.setUint32(q + 4, say, true);
    let d = deger;
    if (tag === 258) d = ekler.bps;
    else if (tag === 273) d = seritler.length > 1 ? ekler.ofs : ofsetler[0];
    else if (tag === 279) d = seritler.length > 1 ? ekler.say : seritler[0].length;
    else if (tag === 282) d = ekler.xr;
    else if (tag === 283) d = ekler.yr;
    else if (tag === 305) d = ekler.sw;
    if (tip === 3 && say === 1) dv.setUint16(q + 8, d, true); else dv.setUint32(q + 8, d, true);
    q += 12;
  }
  dv.setUint32(q, 0, true);
  for (let i = 0; i < 3; i++) dv.setUint16(ekler.bps + i * 2, 8, true);
  if (seritler.length > 1) seritler.forEach((s, i) => { dv.setUint32(ekler.ofs + i * 4, ofsetler[i], true); dv.setUint32(ekler.say + i * 4, s.length, true); });
  for (const ad of ['xr', 'yr']) { dv.setUint32(ekler[ad], Math.round(dpi), true); dv.setUint32(ekler[ad] + 4, 1, true); }
  for (let i = 0; i < yazilim.length; i++) u8[ekler.sw + i] = yazilim.charCodeAt(i);
  return u8;
}
