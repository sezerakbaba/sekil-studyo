// Node'da çizim testi için ortam: metin genişliği taklidi (Arial'e yakın ortalama) ve veriyi diskten okuyan fetch.
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';

export const KOK = new URL('../', import.meta.url);
const genis = (s, px, kalin) => [...String(s)].reduce((t, c) => t + (/[iıl.,' ]/.test(c) ? 0.27 : /[mwMW]/.test(c) ? 0.86 : /[A-ZÇĞİÖŞÜ]/.test(c) ? 0.69 : 0.54), 0) * px * (kalin ? 1.06 : 1);
globalThis.document = { createElement: () => ({ getContext: () => ({ font: '', measureText(s) { return { width: genis(s, parseFloat(this.font.match(/([\d.]+)px/)[1]), /bold/.test(this.font)) }; } }) }) };
globalThis.fetch = async (yol) => { const t = await readFile(new URL(yol, KOK), 'utf-8'); return { ok: true, json: async () => JSON.parse(t) }; };

// modüller sürüm damgalı adresle yüklenir: damgasız içe aktarma ikinci bir kopya (ayrı durum) yaratır
const damga = readFileSync(new URL('index.html', KOK), 'utf-8').match(/uygulama\.js(\?v=[0-9a-f]+)/)[1];
export const modul = (ad) => import(new URL(`js/${ad}.js${damga}`, KOK).href);
