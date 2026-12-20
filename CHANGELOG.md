# Değişiklikler

Sürümler [anlamsal sürümleme](https://semver.org/lang/tr/) ile numaralanır. Ayar dosyaları geriye uyumludur: v0.1.0'da
kaydedilen `.json` ve tarayıcıdaki kayıtlı harita v0.2.0'da açılır, eksik alanlar varsayılanla tamamlanır.

## v0.2.0 — 2026-12-21

### Yeni
- **Türkiye il bazında harita türü:** 81 il birim olarak boyanır; ülke sınırı kalın, deniz adları, çakışmayan il adları,
  Türkiye geneline noktalar. Çalışma alanı haritasıyla verisi ayrı saklanır.
- **Sayısal koroplet:** il/ilçe başına değer; Fisher–Jenks, eşit sayılı dilim, eşit aralık, elle eşikler; ColorBrewer
  sıralı/ıraksak paletler, viridis, gri; ıraksak orta nokta; aralıklı lejant, “Veri yok” satırı, sınıf önizlemesi.
- **İl/ilçe tablosu (CSV):** Excel şablonu indirme ve tablo yükleme (tabaka, değer, n); kısa il adları tanınır.
- **Panelin en üstünde “Harita” bölümü:** harita türü, yeni harita, kurgusal örnek, ayar aç/kaydet.
- **Uzak iller ayrı panellerde:** panel başlığı ve harfi, panel başına ölçek, ortak lejant; büyüteçte panel başına kutu.
- **Büyüteç düzenleri:** dünya → Türkiye → çalışma alanı ve Türkiye → çalışma alanı; alt alta ya da yan yana.
- **Yerleşim motoru:** lejant, konum eki ve ölçek alanı en az örten köşeye ya da haritanın altına; çakışmayan ilçe
  adları, kılavuz çizgili taşıma, gizlenen adların bildirimi.
- **Dergiye hazırlık:** Nature, Springer, Elsevier, PLOS, Wiley ön ayarları; İngilizce şekil dili; kontrol listesi
  (ölçü, punto, gizlenen adlar, dışarıda kalan noktalar, kaynak, ölçek, renk körlüğü denetimi, sayısal sınıflar).
- **Çıktı:** TIFF (LZW) 300/500/600 dpi, PNG 500/1000 dpi; Arimo yazı tipi (SIL OFL) çıktıya gömülü.
- **İl sınırları:** açılır listeden il seçimi, il başına sınır rengi, “Her ile farklı renk”, sınır kalınlığı.
- **Ad noktaları:** erişilemezlik kutbu (polylabel).

### Değişen
- Sınır verisi OpenStreetMap/geoBoundaries yerine **COD-AB Türkiye 2025** (Harita Genel Komutanlığı, OCHA/HDX, CC BY-IGO).
- Örnekleme tabakaları bölümü “Boyama” oldu; tabaka ya da sayısal değer seçilir.
- SVG boyutu cm ile yazılır (Illustrator şekli doğru boyutta açar).
- JS/CSS adresleri içerik damgası taşır (`tools/surum_damgasi.py`): yayından sonra eski kodla karışmaz.

### Düzeltilen
- CSV: “n” sütununun enlem sanılması, derece-dakika-saniye satırları, alan ortasındaki tırnak işareti.
- Büyüteç panellerine ya da paneller arası boşluğa tıklayınca görünmez nokta eklenmesi.
- Boya modunda sürüklemenin boş geri alma adımı yazması.
- Ayar dosyasındaki renk ve sayıların doğrulanmadan SVG'ye yazılması.
- Dar şekillerde kaynak satırının kesilmesi; büyüteçte deniz adlarının panelden taşması.

## v0.1.0 — 2026-12-04
- İlk sürüm: seçili illerin ilçe haritası, örnekleme tabakaları ve n, örnekleme noktaları (CSV), Türkiye konum eki,
  ölçek, kuzey oku, koordinat çentikleri; SVG, PNG (300/600 dpi), PDF ve ayar `.json` çıktısı.
