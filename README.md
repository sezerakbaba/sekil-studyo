# Şekil Stüdyosu — Türkiye çalışma alanı ve tematik harita editörü (v0.2.0)

*Browser-based map editor for journal figures of Türkiye: district maps of selected provinces or a province-level map of
the whole country; sampling strata or numeric choropleth (Jenks, quantile, equal interval, thresholds), sampling points,
inset/magnifier layouts, journal presets and a pre-submission check list; exports SVG, PNG, TIFF and PDF with an
embedded open font. Interface in Turkish, figure language Turkish or English.*

**Canlı site:** https://sezerakbaba.github.io/sekil-studyo/

Makale, tez ve proje formları için yayın kalitesinde Türkiye haritası hazırlayan statik site. Sunucu kodu yok; çizim,
CSV okuma ve dışa aktarma tarayıcıda yapılır, veriniz hiçbir yere gönderilmez. Değişiklikler: [CHANGELOG.md](CHANGELOG.md).

## Hızlı başlangıç
1. **Harita** bölümünde harita türünü seçin: *Çalışma alanı* (seçili illerin ilçeleri) ya da *Türkiye, il bazında* (81 il).
2. Çalışma alanında il ekleyin (birden çok il olabilir).
3. **Boyama** bölümünde *örnekleme tabakasına göre* ya da *sayısal değere göre* boyamayı seçin; değerleri listeden,
   haritaya tıklayarak (“Boya” modu) ya da **Tablo yükle (CSV)** ile girin. Excel şablonu “Şablon indir”de.
4. Örnekleme noktalarını CSV'den yükleyin ya da “Nokta ekle” moduyla haritaya tıklayın.
5. **Dergi, dil ve kontrol** bölümünde dergiyi ve sütunu seçin; kontrol listesindeki uyarılara bakın.
6. SVG, PNG, TIFF ya da PDF olarak indirin. Ayarı `.json` olarak saklayıp sonra yeniden açabilirsiniz.

Denemek için **Kurgusal örnek** düğmesi her iki harita türünde uydurma bir veri yükler.

## Neler yapar

### Harita türleri
- **Çalışma alanı:** seçili illerin ilçeleri boyanır; komşu iller gri, adları görünen parçalarına yazılır. İl sınırlarına
  ayrı renk verilebilir (çipteki renk kutusu ya da tek tıkla “Her ile farklı renk”, Okabe-Ito renkleri); renkler farklıysa
  lejantta il adlarıyla ayrı satır olur. Sınır kalınlığı ince/orta/kalın/çok kalın.
- **Türkiye, il bazında:** 81 ilin her biri bir birimdir; iller arası ince, ülke sınırı kalın; deniz adları; il adları
  çakışmadan yazılır; noktalar Türkiye'nin her yerine eklenebilir. Konum eki ve büyüteç bu türde yoktur.
- İki türün verisi ayrı saklanır; tür değiştirmek ötekini silmez.

### Boyama
- **Örnekleme tabakası (kategorik):** tabaka adı + renk, sıra = lejant sırası, hazır paletler; birime tabaka ve n atanır
  (listeden, “Boya” moduyla ya da tablodan). Lejantta tabaka başına toplam n.
- **Sayısal koroplet:** il ya da ilçe başına bir sayı (ör. seroprevalans %) sınıflara ayrılıp boyanır.
  - Sınıflandırma: doğal kırılmalar (Fisher–Jenks), eşit sayılı dilim (quantile), eşit aralık (yuvarlak sınırlar), elle eşikler; 2–9 sınıf.
  - Paletler: ColorBrewer sıralı ve ıraksak, viridis, siyah-beyaz baskı için gri; ters çevrilebilir.
  - Iraksak palette **orta nokta** bir sınıf sınırı olur; altı bir uçtan, üstü öbür uçtan renk alır.
  - Lejant aralıkları ondalık virgülle ve isteğe bağlı birimle; değersiz birimler “Veri yok” satırında.
  - Panelde her sınıfın rengi, aralığı ve kaç birim düştüğü görünür.
- **İl/ilçe tablosu (CSV):** “Şablon indir” birimlerin listesini Excel'e uygun (`;` ayırıcı, UTF-8 BOM) verir:
  `il;tabaka;deger;n` ya da `il;ilce;tabaka;deger;n`. “Tablo yükle” tabaka, değer (`deger`, `oran`, `yuzde`, `prevalans`
  başlıkları da olur) ve n'yi yazar; listede olmayan tabaka yeni tabaka olarak açılır. Kısa il adları (Afyon, Urfa,
  Maraş, Antep, İçel) tanınır; bulunamayan adlar bildirilir.

### Örnekleme noktaları
- CSV: `boylam`, `enlem`, isteğe bağlı `grup`, `ad`; `;` ya da `,` ayırıcı, ondalık virgül olur, derece-dakika-saniye
  okunur, UTM gibi metre değerleri reddedilir, enlem/boylam yer değiştirmişse düzeltilir.
- Gruplara renk, şekil (daire, üçgen, kare, elmas), boyut; “n'yi noktalardan say” her birimdeki nokta sayısını n'ye yazar.
- Seçili illerin (ya da Türkiye'nin) dışına düşen noktalar hangi ilde olduklarıyla bildirilir.

### Yerleşim ve düzen
- **Yerleşim motoru:** lejant, konum eki ve ölçek çalışma alanını en az örten köşeye konur; hiçbir köşe boş değilse
  haritanın altındaki şeride alınır (lejant gerekirse çok sütunlu).
- **Çakışmayan adlar:** önce elle taşınanlar, sonra örneklenen ve büyük birimler yerleşir; ad birim içinde kaydırılır,
  örneklenen birimin adı sığmazsa kılavuz çizgisiyle yakın boş yere taşınır, ötekiler gizlenip bildirilir. Ad noktası
  erişilemezlik kutbudur (polylabel): ince uzun ilçelerde de ortada durur.
- **Düzenler:** tek harita + Türkiye konum eki; **büyüteç** (dünya → Türkiye → çalışma alanı, ya da Türkiye → çalışma
  alanı), alt alta ya da yan yana, panel harfleri a/b/c, A/B/C ya da yok. Kapsam kutularının üstünde ülke ve
  il adı yazar (isteğe bağlı).
- **Uzak iller ayrı panellerde:** seçili iller birbirinden uzaksa (ör. Burdur–Isparta ile Adana) her grup kendi
  panelinde, kendi ölçeğiyle; panel başlığında il adları ve harfi, ortak lejant. Büyüteçte her panelin kapsamı ayrı kutu.
- **Seç / taşı** modunda adlar, lejant, konum eki, ölçek, kuzey oku ve noktalar sürüklenir; boş yeri sürükleyince harita
  kayar; çift tıklama öğeyi varsayılan yerine döndürür. Koordinat çentikleri, isteğe bağlı ızgara, kaynak satırı.

### Dergiye hazırlık
- **Dergi ön ayarları:** Nature, Springer, Elsevier, PLOS, Wiley; sütun seçilince genişlik ve derginin en küçük
  puntosunu sağlayan yazı ölçeği ayarlanır (Springer ve Wiley değerleri yaygın kullanımdan alındı, rehberle karşılaştırın).
- **Şekil dili:** Türkçe ya da İngilizce (lejant satırları, N/E yönleri, kuzey oku, deniz adları, ondalık ayırıcı,
  atıflar). Varsayılan metinler çevrilir, kendi yazdıklarınız kalır; yer adları Türkçe yazımıyla kalır.
- **Kontrol listesi:** genişlik, yükseklik, en küçük/en büyük punto, gizlenen adlar, sayısal sınıflar, tabaka renklerinin
  renk körlüğünde (protanopi, döteranopi, tritanopi; Machado ve ark. 2009) ayırt edilebilirliği, dışarıda kalan
  noktalar, kaynak satırı, ölçek, nokta konumu gizliliği. Dışa aktarırken uyarı varsa bildirilir.
- **Gömülü yazı tipi:** yazılar Arimo ile (Arial ile aynı ölçüler, açık lisans); normal/kalın/italik alt kümesi (~40 kB)
  çıktıya gömülür. Illustrator'da düzenlenecekse “Yazı tipini göm” kapatılabilir; o zaman sistemdeki Arial kullanılır.

### Çıktı
- **SVG** (düzenlenebilir, yazılar gerçek metin, boyut cm), **PNG** 300/500/600/1000 dpi (dpi bilgisi gömülü; Word doğru
  cm'de açar), **TIFF** 300/500/600 dpi (LZW; PLOS gibi TIFF isteyen dergiler için, 10 MB üstünde uyarı), **PDF**
  (yazdırma penceresinde “PDF olarak kaydet” → vektör), **ayar .json**.
- Geri al (Ctrl+Z, 60 adım); durum tarayıcıda (localStorage) saklanır.

## Ayar dosyası
Üst düzey alanlar `bilimsel-sekil-harita/scripts/harita.py` ayarıyla aynıdır (`il`, `tabakalar`,
`ilceler{tabaka,n,deger,konum,etiket}`, `noktalar`, `olcek_km`, `inset`, `komsu_etiket`, `kaynak`, `boyut` inç /
`boyut_cm`); skill'in ürettiği ayar da açılır. Türkiye haritası ayarı `kapsam: "turkiye"` ve il adıyla `iller` taşır.
`su` (göl/sulak alan) bilerek yok sayılır. Kaydedilen dosyadaki `site` bloğu editörün tam durumudur.

## Yerelde çalıştırma
```
python tools/sunucu.py 5178
```
ve http://127.0.0.1:5178 (modüller `file://` ile açılmaz). Yerel sunucu önbelleği kapatır.

## Yayınlama
Derleme adımı yok; kök klasör olduğu gibi yayınlanır.
- **GitHub Pages** (şu an kullanılan): `main` dalının kökü, https://sezerakbaba.github.io/sekil-studyo/.
- **Vercel** (isteğe bağlı): `npx vercel --prod` ya da Vercel'de “Import Project”, Framework **Other**, Build Command boş.
  `vercel.json` sınır verisini bir hafta önbelleğe alır; `.vercelignore` `ham/` ve `tools/`u dışarıda bırakır.
- **Sürüm damgası:** GitHub Pages her dosyayı 10 dakika önbellekte tutar; yayından hemen sonra açılan sayfa yeni
  `index.html`'i eski modüllerle birleştirebilir. Commit'ten önce `python -I tools/surum_damgasi.py` çalıştırın: tüm
  JS/CSS adreslerine içerikten hesaplanan ortak `?v=…` damgası yazılır.

## Sınır verisini yeniden üretme
HDX'ten `tur_admin_boundaries.geojson.zip` dosyasını indirip `ham/codab2025/` içine açın
(https://data.humdata.org/dataset/cod-ab-tur), sonra:
```
python -I tools/hazirla_veri.py ham/codab2025 veri
```
İlçeler `shapely.coverage_simplify` ile tek örtü olarak sadeleştirilir (komşu ilçelerin ortak kenarı aynı kalır, ~110 m
tolerans); il sınırı ilçelerin birleşimidir; ad noktaları erişilemezlik kutbudur. `veri/iller.json` ≈1,1 MB, `veri/il/*.json`
il başına 15–110 kB. Neden COD-AB: OSM/geoBoundaries ilçe sınırları COD-AB'den medyan 0,37 km, %5 noktada 3 km'den fazla
sapıyor (`GELISTIRME-PLANI.md` 5b). İlçe adlarının doğru Türkçe yazımı `tools/ilce_adlari.csv`'de (p-kod → ad).

Yazı tipi alt kümesi: Google Fonts deposundan `ofl/arimo` dosyaları `ham/arimo/` içine indirilip
`python -I tools/hazirla_font.py ham/arimo js/fontlar.js`.

## Dosyalar
| Yol | |
|---|---|
| `index.html`, `css/stil.css` | arayüz |
| `js/uygulama.js` | panel, fare modları, sürükleme, geri al, tablo/CSV, kurgusal örnekler |
| `js/ciz.js` | haritayı SVG metni olarak çizer (ekran ve dışa aktarma aynı fonksiyon); yerleşim motoru, lejant |
| `js/durum.js` | varsayılanlar, doğrulama, şekil dili, ayar dosyası okuma/yazma |
| `js/veri.js` | sınır verisini yükleme, ad eşleştirme, harita türüne göre birimler |
| `js/sinif.js` | sayısal sınıflandırma ve paletler |
| `js/kontrol.js` | dergi ön ayarları, kontrol listesi, renk körlüğü denetimi |
| `js/geo.js` | izdüşüm (enlem ortası kosinüslü eşdikdörtgen), yol, nokta-çokgen, kırpma |
| `js/disa.js`, `js/tiff.js`, `js/csv.js` | SVG/PNG(pHYs)/TIFF(LZW)/PDF/JSON; CSV okuma ve yazma |
| `js/fontlar.js`, `fonts/OFL-Arimo.txt` | gömülü Arimo alt kümesi ve lisansı |
| `tests/` | otomatik testler: `node --test tests/*.test.mjs` |
| `tools/` | veri, yazı tipi ve sürüm damgası araçları; yerel sunucu |

## Sıradakiler (öneri)
1. Orantılı semboller (n ile büyüyen daire, büyüklük lejantı) ve oran halkası (pozitif oranı).
2. Aynı il için etken ya da yıla göre yan yana haritalar (küçük çoklu harita).
3. “Veri yok” için tarama deseni (siyah-beyaz baskı), histogramlı lejant.
4. Ortak `tema.json` → site ve skill'ler aynı stili okusun; `harita.py`'ye `nokta_gruplari`, `boyut_cm`, `deger` desteği.

## Lisans
Yazılım: MIT (`LICENSE`). Sınır verisi (`veri/`): CC BY-IGO 3.0, Harita Genel Komutanlığı / OCHA — ayrıntı `veri/LISANS.md`.
Dünya ve komşu ülkeler: Natural Earth (kamu malı). Renk paletleri: ColorBrewer (Cynthia Brewer, Apache 2.0) ve viridis.
Yazı tipi: Arimo (Steve Matteson), SIL Open Font License 1.1 — `fonts/OFL-Arimo.txt`.
Geliştirme planı ve dergi uyumu araştırması: `GELISTIRME-PLANI.md`.
