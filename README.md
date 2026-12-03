# Şekil Stüdyosu — çalışma alanı haritası (v0.1.0)

*Browser-based study-area map editor for Türkiye (province/district strata, sampling points, inset, scale bar); exports SVG, PNG (300/600 dpi) and PDF. Interface currently in Turkish.*

Türkiye il/ilçe çalışma alanı haritasını tarayıcıda hazırlayan statik site. Sunucu kodu yok; çizim, CSV okuma ve
dışa aktarma ziyaretçinin tarayıcısında yapılır, veri hiçbir yere gönderilmez.

## Ne yapar
- İl seç (birden çok il olabilir); komşu iller gri, adları görünen parçalarına yazılır.
- Örnekleme tabakaları (ad + renk, sıra = lejant sırası, hazır paletler); ilçeye tabaka ve n ata
  — listeden ya da üst çubuktaki **Boya** moduyla haritaya tıklayarak.
- Örnekleme noktaları: CSV yükle (`boylam`, `enlem`, isteğe bağlı `grup`, `ad`; `;` ya da `,` ayırıcı, ondalık virgül olur,
  enlem/boylam yer değiştirmişse düzeltir) ya da **Nokta ekle** moduyla tıkla. Gruplara renk/şekil/boyut;
  “n’yi noktalardan say” her ilçedeki nokta sayısını n’ye yazar.
- **Seç / taşı** modunda ilçe etiketleri, komşu il adları, lejant, Türkiye konum eki, ölçek, kuzey oku ve noktalar sürüklenir;
  boş yeri sürükleyince harita kayar. Çift tıklama öğeyi varsayılan yerine döndürür. Taşınmamış lejant ve konum eki
  çalışma alanını en az örten köşeye kendiliğinden yerleşir.
- Koordinat çentikleri (30°30′ D), isteğe bağlı ızgara, kaynak satırı, yazı ölçeği.
- Çıktı: **SVG** (düzenlenebilir, yazılar gerçek metin), **PNG 300/600 dpi** (dpi bilgisi gömülü; Word doğru cm’de açar),
  **PDF** (yazdırma penceresinde “PDF olarak kaydet” → vektör), **ayar .json**.
- Geri al (Ctrl+Z, 60 adım); durum tarayıcıda (localStorage) saklanır.

## Ayar dosyası
Üst düzey alanlar `bilimsel-sekil-harita/scripts/harita.py` ayarıyla aynıdır (`il`, `tabakalar`, `ilceler{tabaka,n,konum,etiket}`,
`noktalar`, `olcek_km`, `inset`, `komsu_etiket`, `kaynak`, `boyut` inç / `boyut_cm`). Skill’in `harita_ayar_afyon.json`
dosyası açıldığında 7 ilçenin hepsi eşleşti. `su` (göl/sulak alan) bilerek yok sayılır. Kaydedilen dosyadaki `site`
bloğu editörün tam durumudur (öğe konumları, gruplar vb.). Henüz eklenmeyen: `harita.py` noktaları `grup`a göre çizmiyor.

## Yerelde çalıştırma
```
python -m http.server 5178 --bind 127.0.0.1
```
ve http://127.0.0.1:5178 (modüller `file://` ile açılmaz).

## Vercel’e yayınlama
Derleme adımı yok, kök klasör olduğu gibi yayınlanır (`.vercelignore`: `ham/`, `tools/`).
- Komut satırı: `npx vercel` (ilk sefer giriş ister) → önizleme; `npx vercel --prod` → yayın.
- Ya da depoyu GitHub’a koyup Vercel’de “Import Project”, Framework: **Other**, Build Command boş, Output: kök.
`vercel.json` sınır verisini bir hafta önbelleğe alır.

## Sınır verisini yeniden üretme
```
python -I <skill>/scripts/veri_indir.py sinir ham TUR
python -I tools/hazirla_veri.py ham veri
```
İlçeler `shapely.coverage_simplify` ile tek örtü olarak sadeleştirilir (komşu ilçelerin ortak kenarı aynı kalır, ~110 m tolerans);
il sınırı ilçelerin birleşimidir. `veri/iller.json` ≈1,4 MB (81 il + kaba sınırlar), `veri/il/*.json` il başına 15–110 kB;
Vercel gzip ile gönderir. Kaynak: geoBoundaries gbOpen, Türkiye için OpenStreetMap (ODbL) — kaynak satırı varsayılan olarak şekilde.

## Dosyalar
| Yol | |
|---|---|
| `index.html`, `css/stil.css` | arayüz |
| `js/ciz.js` | haritayı SVG metni olarak çizer (ekran ve dışa aktarma aynı fonksiyon) |
| `js/geo.js` | izdüşüm (enlem ortası kosinüslü eşdikdörtgen, harita.py ile aynı), yol, nokta-çokgen, kırpma |
| `js/durum.js` | varsayılanlar, ayar dosyası okuma/yazma |
| `js/uygulama.js` | panel, fare modları, sürükleme, geri al, kurgusal örnek |
| `js/disa.js`, `js/csv.js` | SVG/PNG(pHYs)/PDF/JSON; CSV okuyucu |
| `tools/hazirla_veri.py` | geoBoundaries → site verisi |

## Sıradakiler (öneri)
1. Ortak `tema.json` (renk çiftleri, yazı boyutları) → site ve iki skill aynı stili okusun.
2. `harita.py`’ye `nokta_gruplari` ve `boyut_cm` desteği → siteden kaydedilen ayar skill’de birebir yeniden üretilsin.
3. Haritaya ikon (NIH BioArt inek/buzağı, Bioicons) yerleştirme; grafik özet ve yöntem şeması sayfaları (`svg_cizim` öğeleri JS’ye).

## Lisans
Yazılım: MIT (`LICENSE`). Sınır verisi (`veri/`): ODbL 1.0, © OpenStreetMap katkıcıları — ayrıntı `veri/LISANS.md`.
Geliştirme planı ve dergi uyumu araştırması: `GELISTIRME-PLANI.md`.
