# Şekil Stüdyosu — çalışma alanı haritası (v0.1.0)

*Browser-based study-area map editor for Türkiye: district maps of selected provinces or a province-level map of the whole country (sampling strata, sampling points, inset, scale bar); exports SVG, PNG, TIFF and PDF. Interface currently in Turkish.*

Türkiye il/ilçe çalışma alanı haritasını tarayıcıda hazırlayan statik site. Sunucu kodu yok; çizim, CSV okuma ve
dışa aktarma ziyaretçinin tarayıcısında yapılır, veri hiçbir yere gönderilmez.

## Ne yapar
- **İki harita türü** (panelin en üstündeki “Harita” bölümü; yeni harita, kurgusal örnek, ayar aç/kaydet de orada):
  - *Çalışma alanı:* seçili illerin ilçeleri boyanır.
  - *Türkiye, il bazında:* 81 ilin tamamı; her il bir birimdir. İllere tabaka ve n atanır, il adları çakışmadan yazılır,
    deniz adları ve ülke sınırı çizilir, noktalar Türkiye'nin her yerine eklenebilir. Konum eki ve büyüteç bu türde yoktur.
  - İki türün verisi ayrı saklanır; tür değiştirmek ötekini silmez.
- **Sayısal koroplet** (“Boyama” bölümünde “Sayısal değere göre”): il ya da ilçe başına bir sayı (ör. seroprevalans %)
  sınıflara ayrılıp boyanır. Sınıflandırma: doğal kırılmalar (Fisher–Jenks), eşit sayılı dilim, eşit aralık (yuvarlak
  sınırlar) ya da elle eşikler; 2–9 sınıf. ColorBrewer sıralı/ıraksak paletler, viridis ve siyah-beyaz baskı için gri;
  ıraksak palette “orta nokta” bir sınıf sınırı olur, altı ve üstü ayrı renk alır. Lejant aralıkları ondalık virgülle
  ve isteğe bağlı birimle yazar, değersiz birimler “Veri yok” satırında. Panelde her sınıfa kaç birim düştüğü görünür;
  kontrol listesi boş değerleri, düşen sınıfları ve 7'den fazla sınıfı uyarır.
- **İl/ilçe tablosu (CSV):** “Şablon indir” birimlerin listesini (`il;tabaka;deger;n` ya da `il;ilce;tabaka;deger;n`) Excel'e uygun
  verir; doldurup “Tablo yükle” ile açınca tabaka, değer (`deger`, `oran`, `yuzde`, `prevalans` başlıkları da olur) ve n yazılır, tabloda olup listede olmayan tabaka yeni tabaka olarak
  açılır. Kısa il adları (Afyon, Urfa, Maraş, Antep, İçel) tanınır; bulunamayan adlar bildirilir.
- İl seç (açılır listeden, birden çok il olabilir); komşu iller gri, adları görünen parçalarına yazılır.
- Her ilin sınırına ayrı renk (il çipindeki renk kutusu ya da tek tıkla “Her ile farklı renk”: renk körlüğüne dayanıklı
  Okabe-Ito renkleri); renkler farklıysa lejantta il adlarıyla ayrı satır olur, konum eki ve Türkiye panelinde her il
  kendi renginde görünür. Sınır kalınlığı ince/orta/kalın/çok kalın.
  İlçe sınırı rengi de ayarlanabilir.
- Örnekleme tabakaları (ad + renk, sıra = lejant sırası, hazır paletler); ilçeye tabaka ve n ata
  — listeden ya da üst çubuktaki **Boya** moduyla haritaya tıklayarak.
- Örnekleme noktaları: CSV yükle (`boylam`, `enlem`, isteğe bağlı `grup`, `ad`; `;` ya da `,` ayırıcı, ondalık virgül olur,
  derece-dakika-saniye okunur, UTM gibi metre değerleri reddedilir, enlem/boylam yer değiştirmişse düzeltir) ya da **Nokta ekle** moduyla tıkla. Gruplara renk/şekil/boyut;
  “n’yi noktalardan say” her ilçedeki nokta sayısını n’ye yazar.
- **Seç / taşı** modunda ilçe etiketleri, komşu il adları, lejant, Türkiye konum eki, ölçek, kuzey oku ve noktalar sürüklenir;
  boş yeri sürükleyince harita kayar. Çift tıklama öğeyi varsayılan yerine döndürür.
- Yerleşim motoru: taşınmamış lejant, konum eki ve ölçek çalışma alanını en az örten köşeye konur; hiçbir köşe boş
  değilse haritanın altındaki şeride alınır (lejant gerekirse çok sütunlu). "Haritanın içinde / altında" da seçilebilir.
  İlçe adları çakışmaz: önce elle taşınanlar, sonra örneklenen ve büyük ilçeler yerleşir; ad ilçe içinde kaydırılır,
  örneklenen ilçenin adı sığmazsa kılavuzla yakın boş yere taşınır, ötekiler gizlenip durum çubuğunda bildirilir.
  Komşu il adları öğelerin ve ilçe adlarının altında kalacaksa yazılmaz.
- Koordinat çentikleri (30°30′ D), isteğe bağlı ızgara, kaynak satırı, yazı ölçeği.
- **Düzen:** tek harita + Türkiye konum eki ya da **büyüteç**: (a) dünya (Equal Earth, eşit alanlı) → (b) Türkiye il
  haritası (komşu ülkeler, deniz adları) → (c) çalışma alanı; paneller arası kesikli bağlantı çizgileri otomatik, alt alta
  ya da yan yana; panel harfleri a/b/c, A/B/C ya da yok. Dünya paneli istenmezse **Türkiye büyüteci**: (a) Türkiye →
  (b) çalışma alanı. Deniz ve komşu ülkeler ana haritada da gösterilir (Natural Earth).
- **Uzak iller ayrı panellerde:** seçili iller birbirinden uzaksa (ör. Burdur–Isparta ile Adana) tek çerçevenin çoğu boş
  kalacağı için her il grubu kendi panelinde, kendi ölçeğiyle çizilir; paneller batıdan doğuya yan yana ya da kuzeyden
  güneye alt alta dizilir, her panelin başlığında il adları ve harfi (a, b…) olur, lejant ortaktır. Büyüteç düzeninde her
  panelin kapsamı Türkiye panelinde ayrı kutuyla gösterilir. "Tek çerçeve" ya da "Her grup ayrı panelde" de seçilebilir.
- **Dergi ön ayarları:** Nature, Springer, Elsevier, PLOS, Wiley; sütun seçilince genişlik ve derginin en küçük puntosunu
  sağlayan yazı ölçeği ayarlanır. Springer ve Wiley değerleri yaygın kullanımdan alındı, derginin rehberiyle karşılaştırın.
- **Şekil dili:** Türkçe ya da İngilizce (lejant satırları, koordinat yönleri N/E, kuzey oku, deniz adları, ondalık ayırıcı,
  Natural Earth atfı). Varsayılan metinler çevrilir, kendi yazdıklarınız kalır; yer adları Türkçe yazımıyla kalır.
- **Kontrol listesi:** genişlik, yükseklik sınırı, en küçük/en büyük punto, gizlenen ilçe adları, tabaka renklerinin
  renk körlüğünde (protanopi, döteranopi, tritanopi; Machado ve ark. 2009) ayırt edilebilirliği, seçili illerin dışına
  düşen noktalar (hangi ilde olduklarıyla), kaynak satırı, ölçek, nokta konumu gizliliği. Dışa aktarırken uyarı varsa
  bildirilir.
- **Gömülü yazı tipi:** yazılar Arimo ile çizilir (Arial ile aynı ölçüler, açık lisans) ve normal/kalın/italik alt kümesi
  (~40 kB) çıktıya gömülür; SVG, PNG, TIFF ve PDF Arial kurulu olmayan bilgisayarda da aynı görünür. Illustrator'da
  düzenlenecekse “Yazı tipini göm” kapatılabilir; o zaman sistemdeki Arial kullanılır.
- Çıktı: **SVG** (düzenlenebilir, yazılar gerçek metin), **PNG 300/500/600/1000 dpi** (dpi bilgisi gömülü; Word doğru cm’de
  açar), **TIFF 300/500/600 dpi** (LZW sıkıştırmalı RGB; PLOS gibi TIFF isteyen dergiler için, 10 MB üstünde uyarı),
  **PDF** (yazdırma penceresinde “PDF olarak kaydet” → vektör), **ayar .json**.
- Geri al (Ctrl+Z, 60 adım); durum tarayıcıda (localStorage) saklanır.

## Ayar dosyası
Üst düzey alanlar `bilimsel-sekil-harita/scripts/harita.py` ayarıyla aynıdır (`il`, `tabakalar`, `ilceler{tabaka,n,konum,etiket}`,
`noktalar`, `olcek_km`, `inset`, `komsu_etiket`, `kaynak`, `boyut` inç / `boyut_cm`). Skill’in `harita_ayar_afyon.json`
dosyası açıldığında 7 ilçenin hepsi eşleşti. `su` (göl/sulak alan) bilerek yok sayılır. Kaydedilen dosyadaki `site`
bloğu editörün tam durumudur (öğe konumları, gruplar vb.). Henüz eklenmeyen: `harita.py` noktaları `grup`a göre çizmiyor.

## Yerelde çalıştırma
```
python tools/sunucu.py 5178
```
ve http://127.0.0.1:5178 (modüller `file://` ile açılmaz).

## Vercel’e yayınlama
Yerelde `tools/sunucu.py` önbelleği kapatır (değişen JS hemen yüklenir). Derleme adımı yok, kök klasör olduğu gibi yayınlanır (`.vercelignore`: `ham/`, `tools/`).
- Komut satırı: `npx vercel` (ilk sefer giriş ister) → önizleme; `npx vercel --prod` → yayın.
- Ya da depoyu GitHub’a koyup Vercel’de “Import Project”, Framework: **Other**, Build Command boş, Output: kök.
`vercel.json` sınır verisini bir hafta önbelleğe alır.

**Sürüm damgası:** GitHub Pages her dosyayı 10 dakika önbellekte tutar; yayından hemen sonra açılan sayfa yeni
`index.html`'i eski JS modülleriyle birleştirip yeni seçenekleri çalıştırmayabilir. Commit'ten önce
`python -I tools/surum_damgasi.py` çalıştırın: tüm JS/CSS adreslerine içerikten hesaplanan ortak `?v=…` damgası yazılır,
içerik değişince tarayıcı dosyaları yeniden ister.

## Sınır verisini yeniden üretme
HDX'ten `tur_admin_boundaries.geojson.zip` dosyasını indirip `ham/codab2025/` içine açın
(https://data.humdata.org/dataset/cod-ab-tur), sonra:
```
python -I tools/hazirla_veri.py ham/codab2025 veri
```
Neden COD-AB: OSM/geoBoundaries ilçe sınırları COD-AB'den medyan 0,37 km, %5 noktada 3 km'den fazla sapıyor (ayrıntı `GELISTIRME-PLANI.md` 5b). İlçeler `shapely.coverage_simplify` ile tek örtü olarak sadeleştirilir (komşu ilçelerin ortak kenarı aynı kalır, ~110 m tolerans);
il sınırı ilçelerin birleşimidir. `veri/iller.json` ≈1,4 MB (81 il + kaba sınırlar), `veri/il/*.json` il başına 15–110 kB;
Vercel gzip ile gönderir. Kaynak: COD-AB Türkiye (Harita Genel Komutanlığı, OCHA/HDX `cod-ab-tur`, CC BY-IGO) — kaynak satırı varsayılan olarak şekilde. İlçe adlarının doğru Türkçe yazımı `tools/ilce_adlari.csv`'de (p-kod → ad).

## Dosyalar
| Yol | |
|---|---|
| `index.html`, `css/stil.css` | arayüz |
| `js/ciz.js` | haritayı SVG metni olarak çizer (ekran ve dışa aktarma aynı fonksiyon) |
| `js/geo.js` | izdüşüm (enlem ortası kosinüslü eşdikdörtgen, harita.py ile aynı), yol, nokta-çokgen, kırpma |
| `js/durum.js` | varsayılanlar, ayar dosyası okuma/yazma |
| `js/uygulama.js` | panel, fare modları, sürükleme, geri al, kurgusal örnek |
| `js/disa.js`, `js/csv.js` | SVG/PNG(pHYs)/PDF/JSON; CSV okuyucu |
| `tools/hazirla_veri.py`, `tools/ilce_adlari.csv` | COD-AB → site verisi; gözden geçirilmiş ilçe adları |

## Sıradakiler (öneri)
1. Ortak `tema.json` (renk çiftleri, yazı boyutları) → site ve iki skill aynı stili okusun.
2. `harita.py`’ye `nokta_gruplari` ve `boyut_cm` desteği → siteden kaydedilen ayar skill’de birebir yeniden üretilsin.
3. Haritaya ikon (NIH BioArt inek/buzağı, Bioicons) yerleştirme; grafik özet ve yöntem şeması sayfaları (`svg_cizim` öğeleri JS’ye).

## Lisans
Yazılım: MIT (`LICENSE`). Sınır verisi (`veri/`): CC BY-IGO 3.0, Harita Genel Komutanlığı / OCHA — ayrıntı `veri/LISANS.md`.
Yazı tipi: Arimo (Steve Matteson), SIL Open Font License 1.1 — `fonts/OFL-Arimo.txt`; alt kümesi `js/fontlar.js`
(`tools/hazirla_font.py` ile Google Fonts deposundaki `ofl/arimo` dosyalarından üretilir).
Geliştirme planı ve dergi uyumu araştırması: `GELISTIRME-PLANI.md`.
