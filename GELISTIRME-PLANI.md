# Şekil Stüdyosu — üst düzey dergilere hazırlık: araştırma ve yol haritası

2026-12-04 · güncelleme 2026-12-21 · durum: v0.2.0 (çalışma alanı ve Türkiye il bazında harita editörü, statik site)

Amaç: Bu sistemle üretilen harita, dergiye gönderilen dosya olarak hiçbir düzeltme gerektirmesin. Ölçü, yazı tipi, biçim,
lisans, renk erişilebilirliği ve konum gizliliği konularında Nature, Cell, Elsevier, PLOS gibi dergilerin denetiminden geçsin.
Ayrıca şekil yeniden üretilebilir ve atıf yapılabilir olsun.

---

## 1. Araştırma bulguları

### 1.1 Dergilerin teknik şekil kuralları

| Dergi | Genişlik | Yazı | Biçim / çözünürlük | Kaynak |
|---|---|---|---|---|
| **Nature** | 89 mm (tek sütun), 120–136 mm (1,5), 183 mm (çift); en çok 170 mm yükseklik | Helvetica/Arial, **5–7 pt**; panel harfi 8 pt kalın, küçük harf (a, b); renkli yazı yok | PDF/EPS vektör, yazılar düzenlenebilir (anahat değil), fontlar TrueType 2/42 gömülü; görüntü ≥300 dpi (dışa aktarma ≥450); RGB | Nature final submission, research figure guide |
| **Cell Press** | 85 / 114 / 174 mm | Arial/Helvetica, 6–8 pt (ikincil kaynak) | PDF/EPS/TIFF; ≥300 dpi (çizgi 1000) | ikincil kaynaklar, resmi sayfa doğrulanmalı |
| **Elsevier** (genel) | 90 / 140 / 190 mm | — | TIFF/JPEG; fotoğraf 300, **karma 500**, çizgi 1000 dpi | Elsevier artwork sizing |
| **PLOS ONE** | 6,68–19,05 cm; metin sütunu ≤13,2 cm; yükseklik ≤22,23 cm | **Arial/Times, 8–12 pt** | **Yalnız TIFF (LZW, düzleştirilmiş, RGB) veya EPS**; 300–600 dpi; <10 MB | PLOS figures |
| **Science** | doğrulanamadı | Helvetica | — | resmi sayfası aramada çıkmadı, elle bakılmalı |

**Sonuç:** Dergiler arasında en büyük fark yazı boyutunda (Nature 5–7 pt, PLOS 8–12 pt) ve dosya biçiminde (Nature vektör PDF
istiyor, PLOS TIFF ya da EPS). Tek bir varsayılanla her dergiye uyulamaz, dergi ön ayarı gerekiyor. Editörümüz şekli **gerçek
basım ölçüsünde (cm) çiziyor**. Bu büyük bir avantaj: punto değeri dergideki punto değeriyle aynı çıkar.

### 1.2 Haritaya özgü kurallar

- **Altlık lisansı (PLOS):** Haritalar CC BY 4.0 ile uyumlu altlıktan üretilmeli. Google, MapQuest ve telifli haritalar kabul
  edilmiyor. OpenStreetMap kabul ediliyor, ama belirli bir atıf cümlesiyle: *"Contains information from OpenStreetMap and
  OpenStreetMap Foundation, which is made available under the Open Database License."*
- **Bizim verimiz:** geoBoundaries TUR'un iki düzeyi de OSM kaynaklı. Meta verisine göre ADM1 "CC BY-SA 2.0" (OSM'nin eski lisans
  etiketi), ADM2 ODbL 1.0, sınırların temsil ettiği yıl 2021. OSM'den üretilen harita "produced work" sayılır; yukarıdaki
  ODbL atıf cümlesi yazılırsa PLOS'a uygun. Atıf olarak ayrıca Runfola ve ark. 2020 (PLOS ONE 15:e0231866) gösterilmeli.
  **Kaçınılacaklar:** GADM (ticari olmayan kullanım lisansı, CC BY ile uyumsuz) ve Google altlığı.
- **Siyasi tarafsızlık:** Springer Nature, Elsevier, Wiley ve Frontiers haritalardaki sınır iddialarında tarafsız kalıyor.
  Amerikan Meteoroloji Derneği (AMS) denizler üzerinde sınır çizilmesine izin vermiyor. Komşu ülke ve deniz katmanı
  eklendiğinde bu konuya dikkat edilmeli (Kıbrıs, Ege adaları).
- **Konum gizliliği:** PLOS, bir evi ya da belirli bir yeri tanıtabilen haritaları tanımlayıcı bilgi sayıyor; çiftlik ve
  işletme noktaları da bu kapsama girer. Kesin noktaları yayımlamak tersine coğrafi kodlamayla kimlik ortaya çıkarabilir.
  Kabul gören çözümler: **donut maskeleme** (Hampton ve ark. 2010, Am J Epidemiol 172:1062; her nokta rastgele yönde, en az–en çok
  mesafe arasında kaydırılır), rastgele kaydırma ve Voronoi maskeleme. Bir karşılaştırma çalışmasında 50 m rastgele kaydırma
  ve 5–50 m donut maskeleme, betimsel mekânsal istatistikleri en iyi koruyan yöntemler çıktı. Alternatif olarak noktalar
  ilçe düzeyine toplanabilir.
- **Renk:** Nature, Wong'un (2011, Nat Methods) erişilebilir paletini ve renk körlüğü filtresiyle denetimi öneriyor.
  Crameri ve ark. (2020, Nat Commun 11:5444) gökkuşağı ve kırmızı–yeşil renk haritalarının veriyi bozduğunu gösteriyor ve
  algısal olarak düzgün paletler öneriyor.
- **Koroplet kuralları:** Alan karşılaştırması yapılacaksa eşit alanlı projeksiyon kullanılmalı (doğu–batı uzanan alanlar
  için Albers). 3–7 sınıf olmalı. Ham sayı yerine oran gösterilmeli (sayılar orantılı sembolle verilmeli). Lejant birimi
  açıkça yazmalı ve haritadaki renk ve çizgi kalınlıklarıyla birebir aynı olmalı.

### 1.3 Yazılımın kendisine atıf

- **JOSS** (Journal of Open Source Software) yazılımın OSI onaylı açık kaynak olmasını, kayıt olmadan klonlanabilir bir depoda
  durmasını, test ve belge içermesini istiyor. **Açık geliştirme geçmişi** de şart: başvurudan hemen önce açılan ya da
  commit'leri son haftalarda yığılmış depolar ön elemede reddediliyor. Yani JOSS düşünülüyorsa depo **şimdiden** GitHub'da
  açık geliştirilmeli. Alternatif dergi: SoftwareX.
- Zenodo DOI ve `CITATION.cff` ile her sürüm atıf yapılabilir hale gelir; yöntem bölümünde "Şekil Stüdyosu v1.2
  (doi:…)" yazılabilir.

---

## 2. v0.1.0'ın bu ölçütlere göre durumu

| Konu | Durum | Eksik |
|---|---|---|
| Gerçek ölçüde çizim (cm, pt) | ✔ | dergi genişlik ön ayarı yok |
| Yazı boyutu | Nature'a uygun (5,8–6,6 pt) | **PLOS'un 8 pt alt sınırının altında**; dergiye göre ölçek gerekli |
| Yazı tipi | Arimo gömülü (Arial ölçüleri, OFL) | *(giderildi)* Arial kurulu olmayan sistemde de aynı görünür |
| Vektör PDF | ✔ tarayıcı yazdırma (yazılar metin, font gömülü) | tek tıkla değil; yazdırma penceresi gerekiyor |
| TIFF | ✘ | PLOS ve Elsevier için **zorunlu** (LZW) |
| Çözünürlük | 300/600 dpi PNG, pHYs ✔ | 500 ve 1000 dpi seçenekleri (Elsevier) yok |
| Dil | yalnız Türkçe | **İngilizce şekil dili gerekli** (lejant, n, km, N oku, 30°30′E) |
| Kaynak satırı | genel cümle | dergiye göre ODbL atıf cümlesi + Runfola 2020 |
| Projeksiyon | eşdikdörtgen (enlem ortası kosinüs) | eşit alanlı seçenek yok; çok illi geniş alanda hakem itirazı olabilir |
| Deniz / komşu ülke | ✘ (kıyı illerinde deniz ile komşu ülke aynı renkte) | Natural Earth (kamu malı) ülke ve kıyı katmanı |
| Renk erişilebilirliği | ColorBrewer, Okabe-Ito paletleri | renk körlüğü ve gri ton önizlemesi, ayırt edilebilirlik uyarısı yok |
| Konum gizliliği | ✘ | maskeleme, ilçeye toplama |
| Yeniden üretilebilirlik | JSON ayar ✔ | ayar şekil dosyasına gömülü değil; yöntem metni üretilmiyor |
| Atıf | ✘ | lisans, açık depo, DOI, CITATION.cff, testler |

---

## 3. Yol haritası (öncelik sırasıyla)

### v0.2 — Dergiye hazır dosya *(en yüksek öncelik)*
1. **Dergi ön ayarları:** *(uygulandı: Nature, Springer, Elsevier, PLOS, Wiley; `js/kontrol.js`. Cell ve Science henüz yok; TIFF yok)* Nature, Cell, Elsevier, PLOS ONE, Science (doğrulandıktan sonra) ve "Özel". Her biri genişlik
   seçeneklerini (tek / 1,5 / çift sütun), en küçük ve en büyük puntoyu, panel harfi stilini, varsayılan biçimi ve dpi'ı
   ayarlar. Ön ayarlar `dergiler.json` dosyasında kaynak bağlantısı ve son doğrulama tarihiyle tutulur; kurallar
   değiştiğinde tek yerden güncellenir.
2. **Şekil dili TR/EN:** *(uygulandı)* Arayüz dilinden ayrı ayarlanır. İngilizcede "Sampling stratum", "Not sampled", "N", "km",
   "30°30′E", "Provincial/District boundary" kullanılır. İl ve ilçe adları Türkçe karakterleriyle kalır (dergiler yer
   adlarında bunu kabul ediyor).
3. **TIFF (LZW) dışa aktarma:** *(uygulandı: `js/tiff.js`, Predictor 2, Pillow ile piksel piksel doğrulandı)* JS'de yazılacak bir kodlayıcıyla; 300/500/600/1000 dpi. PLOS'un 10 MB sınırını aşarsa uyarı verir.
4. **Gömülü yazı tipi:** *(uygulandı)* Arimo (Arial ile aynı metrikler; Google Fonts'ta artık SIL OFL 1.1) SVG'ye alt küme olarak gömülür. PNG/TIFF her
   bilgisayarda aynı çıkar; PDF'te font gömülü kalır.
5. **Dergiye uygunluk ön kontrolü:** *(ilk sürüm uygulandı: ölçü, punto, gizlenen ad, il dışı nokta, kaynak, ölçek, gizlilik notu; çizgi kalınlığı, dosya boyutu ve renk körlüğü denetimi kaldı)* Dışa aktarmadan önce bir rapor: en küçük punto (gerçek ölçüde), en ince çizgi
   (≥0,25 pt), genişlik ve yükseklik sınırı, dosya boyutu, renk körlüğünde ayırt edilemeyen tabakalar, kaynak satırı ve
   ölçek var mı, kesin nokta konumu yayımlanıyor mu. Her madde ✔/⚠ olarak gösterilir.
6. **Kaynak satırı ve atıf metni dergiye göre:** ODbL cümlesi, geoBoundaries + Runfola 2020; İngilizce ve Türkçe.

### v0.3 — Kartografik doğruluk
1. **Deniz ve komşu ülkeler:** Natural Earth 1:10m sınır ve kıyı verisi (kamu malı). Deniz açık mavi-gri, komşu ülke gri olur.
   Kıyı illerinde (İzmir, Antalya, Mersin) gerekli. Ülke sınırlarında tarafsız gösterim gözetilir.
2. **Projeksiyon seçimi:** mevcut (il ölçeğinde yeterli), **Albers eşit alan** (standart paralleller seçili alana göre
   otomatik) ve UTM. Ölçek çubuğu ve koordinat çentikleri projeksiyona göre hesaplanır.
3. **Renk denetimi:** döteranopi, protanopi, tritanopi ve gri ton önizlemesi (Machado 2009 matrisleri). Tabaka renkleri
   arasındaki farkı (ΔE) ölçen bir uyarı. Okabe-Ito/Wong, ColorBrewer ve Crameri paletleri adları ve atıflarıyla.
4. Lejantta birim ve n açıklamasının ("n = örnek sayısı") metinle uyumu kontrol edilir.

### v0.4 — Veri ve gizlilik
1. **Coğrafi maskeleme:** donut maskeleme (en az/en çok mesafe, tohumlu ve tekrarlanabilir), rastgele kaydırma, ilçe
   merkezine taşıma ya da ilçe düzeyine toplama. Kullanılan yöntem ve parametreler otomatik yöntem metnine yazılır;
   kesin konumlar yalnızca tarayıcıda kalır.
2. **Değer haritası:** ilçe başına prevalans/oran CSV'si. Sınıflama: elle, eşit aralık, çeyreklik, Jenks; 3–7 sınıf;
   sürekli renk ölçeği. Sayılar orantılı daire olarak gösterilir. Böylece tabakalı örnekleme haritasının yanında
   sonuç haritası (seroprevalans) da yapılabilir.
3. **Kaynak veri dışa aktarma:** noktalar (maskelenmiş) GeoJSON/CSV, ilçe tablosu CSV; dergilerin "source data" ve
   ek dosya taleplerine hazır.

### v0.5 — Yeniden üretilebilirlik
1. Ayar JSON'u SVG içine `<metadata>` olarak, PNG ve TIFF içine metin parçası olarak gömülür. Şekil dosyası editöre
   bırakılınca harita aynen geri gelir.
2. **Yöntem paragrafı ve veri erişilebilirlik cümlesi** (TR/EN) otomatik üretilir. İçinde sınır kaynağı ve yılı,
   projeksiyon, maskeleme, yazılım sürümü ve DOI yer alır.
3. `harita.py` ile ortak JSON şeması ve ortak `tema.json`: skill ile site aynı ayardan aynı şekli üretir.

### v1.0 — Yayın ve atıf
1. Açık kaynak lisansı (öneri: MIT ya da Apache-2.0) ve GitHub'da **açık geliştirme** (JOSS için hemen başlanmalı).
   Otomatik testler: izdüşüm, CSV, TIFF, ayar okuma.
2. Vercel'de yayın, Zenodo DOI, `CITATION.cff`, sürüm notları.
3. **Çok panelli şekil:** harita + grafik/şema, panel harfleri dergi stiline göre (Nature a/b; Cell A/B). Bu, iki skill'in
   (bilimsel-sekil-harita, vektorel-tez-gorseli) site içinde birleştiği yer olur.
4. JOSS (ya da SoftwareX) yazılım makalesi.

---

## 4. Kararlar (2026-12-04)
- **Hedef yayınevleri (ön ayar):** Elsevier, Springer Nature, PLOS, Wiley. Wiley kuralları henüz araştırılmadı (v0.2'nin ilk adımı).
- **Açık kaynak:** Evet, hemen. GitHub'da herkese açık depo (JOSS ve Zenodo DOI için açık geliştirme geçmişi). Lisans seçimi bekliyor.
- **Varsayılan şekil dili:** Türkçe; İngilizce tek tıkla seçilebilir (şekil dili arayüz dilinden ayrı).
- **Konum gizliliği:** Ön kontrol, kesin noktalar varsa uyarı verir; kullanıcı donut maskeleme, rastgele kaydırma ya da ilçeye
  toplama arasından seçer. Seçilen yöntem ve parametreler yöntem metnine yazılır. Varsayılan maskeleme yok.

## 5. Benzer araç incelemesi: tmap (R) — 2026-12-04

**Ne:** github.com/r-tmap/tmap; R paketi, sürüm 4.4-1 (son commit 2026-11-30), yaklaşık 900 yıldız, **GPL-3**, CRAN'da.
Yazarı Martijn Tennekes, katkıcılar arasında Nowosad, Lovelace ve Pebesma var. Atfı: Tennekes 2018,
*J Stat Softw* 84(6), doi:10.18637/jss.v084.i06. Tematik haritada ggplot2'nin karşılığı: katmanlı grafik dilbilgisi
(`tm_shape` + katman + ölçek + lejant + bileşen). İki modu var: statik (grid) ve etkileşimli (Leaflet).

**Bizden farkı:** tmap kod yazarak kullanılıyor ve dünya ölçeğinde genel amaçlı. Şekil Stüdyosu'nun yeri farklı:
kod gerektirmiyor, Türkiye sınırları hazır, örnekleme tasarımına odaklı (tabaka, n, nokta, maskeleme), dergi ön ayarları var
ve fareyle ince ayar yapılabiliyor. JOSS makalesinde "benzer araçlar" bölümünde tmap, mapsf ve ggplot2+sf ile bu fark
anlatılmalı. tmap'in kendi belgelerinde de böyle karşılaştırma sayfaları var (versus_ggplot2, versus_mapsf, versus_mapview).

**Lisans uyarısı:** tmap GPL-3, biz MIT'yiz. **Kodu kopyalanamaz, yalnız fikirleri alınabilir.** Etiket merkezi için
Mapbox `polylabel` kullanılabilir; ISC lisanslı olduğu için MIT ile uyumlu.

### Alınacak fikirler → yol haritasındaki yeri
| tmap'te | Bizde | Sürüm |
|---|---|---|
| Etiket, çokgenin **erişilemezlik kutbuna** konur (içine sığan en büyük dairenin merkezi). İnce uzun ilçede ağırlık merkezinden çok daha iyi | Bugün `representative_point` kullanılıyor; ön hesapta polylabel'e geç (`hazirla_veri.py`) | v0.2 — **uygulandı** (en büyük parça, enlem kosinüsüyle ölçeklenmiş) |
| Sığmayan etiket için **geri düşme zinciri**: alt satıra böl → döndür → küçült → boş alana taşı + kılavuz çizgi → at. "Callout": taşınan etiketler boş alanda sütun halinde dizilir | En sık yaşanan sorun etiket çakışması. Otomatik yerleşim + elle sürükleme (otomatik sonuç elle düzeltilebilir) | v0.3 — **ilk adım uygulandı:** ilçe içinde kaydır → örneklenen ilçeye kılavuzla taşı → gizle (bildirilir). Kalan: alt satıra bölme, küçültme, callout sütunu |
| Ölçek türleri: aralık (pretty, quantile, jenks, fisher, sabit sınırlar), sürekli, kategorik, sıralı, iki değişkenli; ıraksak paletlerde orta nokta | Değer (prevalans) haritası: sınıflama yöntemi + orta nokta + yöntemin adı yöntem metnine | v0.4 |
| **cols4all** (Tennekes'in palet aracı): paletleri renk körlüğü dostluğuna göre puanlar | Renk denetimi: tabaka renklerini döteranopi/protanopi/tritanopi için puanla, uyar | v0.3 — **uygulandı** (Machado 2009 benzetimi, CIE76 ΔE < 12 uyarı) |
| Genel **scale** katsayısı: tüm yazı, çizgi ve sembolleri birlikte ölçekler. `tmap_save` genişlik/yükseklik/dpi alır, tek ölçü verilirse diğerini oranla hesaplar | Bizde `yazi` yalnız yazıyı ölçekliyor; çizgi ve sembolleri de kapsasın. Dergi ön ayarı bu katsayıyı ayarlasın | v0.2 |
| Bileşenler: pusula, ölçek çubuğu, künye (credits), konum eki (inset), logo, koordinat ızgarası; yerleşim çerçevenin **içinde ya da dışında** | Lejant ve kaynak satırı çerçeve dışına alınabilsin (dergilerde sık istenen düzen) | v0.2–v0.3 — **uygulandı:** otomatik / içinde / altında; alttaki şeritte çok sütunlu lejant, konum eki, ölçek |
| **Facet / küçük çoklu haritalar** (ör. her etken ya da yıl için aynı harita) | Çok panelli harita: aynı il, farklı etken/yıl; ortak lejant, a/b etiketleri | v1.0 — **altyapı hazır:** uzak il grupları ayrı panellerde (panel başlığı, harf, ortak lejant, panel başına ölçek); aynı il için etken/yıl panelleri kaldı |
| Stil kataloğu (`tmap_style`) | Dergi ön ayarları "stil" olarak tutulsun (renk, punto, çizgi) | v0.2 |
| Etkileşimli mod (Leaflet) | Ek dosya olarak etkileşimli HTML harita (isteğe bağlı, ileride) | v1.0+ |
| Belgeler: temel/ileri konu sayfaları, iki sayfalık kopya kâğıdı, "versus" sayfaları, CI + test kapsamı rozetleri | JOSS için İngilizce README + kullanım kılavuzu + testler + GitHub Actions | v1.0 |

### Ayrı bir fikir: R/tmap betiği olarak dışa aktarma
Hakemler ve R kullanan araştırmacılar için harita ayarından **çalıştırılabilir bir R betiği** (`sf` + `tmap`) ve veri
(GeoJSON) üretilebilir. Böylece harita kodla yeniden üretilebilir. Bu yöntem bölümünde güçlü bir yeniden üretilebilirlik
kanıtıdır ve kullanıcının R iş akışıyla (ggplot2, tez analizleri) birleşir. Betik dışa aktarılan bir metin olduğu için
GPL sorunu yaratmaz: tmap'in koduna değil, API'sine dayanır. Yer: **v0.5**.

## 5b. Mevcut R skill'i: calisma-alani-haritasi (v2) — 2026-12-20 denemesi

**Ne:** R + ggplot2/sf betiği (`calisma-alani-haritasi/`), Claude skill'i. Üç panelli şekil üretiyor: (a) dünya haritası
(Robinson projeksiyonu), (b) Türkiye il haritası, (c) seçili illerin ilçeleri ve noktalar. Paneller arasında kesikli
büyüteç çizgileri var. Çıktılar: PNG/PDF/SVG, TR/EN otomatik şekil altyazısı, il × kategori sayım tablosu ve koordinat
denetim raporu (noktanın düştüğü il/ilçe, kayıtlı il/ilçeyle karşılaştırılıyor). Bu PC'de R 4.2.2 ile çalıştı: paketler
CRAN'dan ikili olarak kuruldu, yeni R gerekmedi. Bir harita yaklaşık 50 saniyede çıkıyor.

**Denemeler:** (1) Sivas–Tokat yalnız sınır, yatay yerleşim, 330 × 163 mm. (2) Burdur–Isparta, 37 kurgusal nokta
(qPCR sonucu + tür), İngilizce, 174 mm dikey yerleşim.

**Güçlü yanları (Şekil Stüdyosu'na alınacak):**
- Dünya → Türkiye → il büyüteç düzeni. Panel konumlarından otomatik hesaplanan bağlantı çizgileri.
- **Koordinat denetimi:** nokta hangi il/ilçe poligonuna düşüyor, kayıtlı il/ilçeyle uyuşuyor mu, seçili illerin dışında mı.
  Sonuç `_kontrol.csv`'ye yazılıyor. Saha verisindeki koordinat hatalarını yakalar; çok değerli.
- **Otomatik şekil altyazısı (TR/EN)**, içinde n, kategori dağılımı ve sınır kaynağı.
- il × kategori özet tablosu (makaledeki Tablo 1 için hazır).
- Kategori (renk) + sembol (şekil) + seçili örnek etiketleri (çakışmayı önleyen ggrepel ile).
- Deniz katmanı ve deniz adları (Karadeniz, Akdeniz, Ege), komşu ülkeler (Natural Earth).
- Bölge seçimi (7 coğrafi bölge), 81 ilin doğru Türkçe yazımı.

**Sorunları:**
- **Veri lisansı (kritik):** Kullanılan `cod-ab-tur-rimwge` (2023) HDX'te "Shared by the General Command of Mapping for
  **humanitarian use only**" diye işaretli. Açık lisans değil: bilimsel dergide yayına ve herkese açık depoda dağıtıma
  uygun görünmüyor. Aynı kaynağın yeni sürümü **`cod-ab-tur` (2025, CC BY-IGO)** atıf lisanslı; ona geçilmeli. Bu yüzden
  `calisma-alani-haritasi/veri/` ve zip dosyası `.gitignore`'a eklendi, GitHub'a gönderilmeyecek.
- Varsayılan renkler yeşil/kırmızı (Negatif/Pozitif). Renk körlüğünde ayırt edilemiyor; Nature'ın açıkça uyardığı durum.
- Boyut: 174 mm genişlikte dikey yerleşim 251 mm yükseklik veriyor. Nature'ın 170 mm sınırını aşıyor; Elsevier'de de tam sayfa.
- Çakışmalar: ilçe adı nokta ve etiketlerin altında kalıyor (Çeltikçi, Çavdır); kenarda kesilen yazı ("egean");
  büyüteç çizgileri b panelindeki ölçek çubuğunu ve deniz adlarını kesiyor; "TÜRKİYE" etiketi kutunun üstüne biniyor.
- İngilizcede "Merkez" yerine "Central" yazılıyor; dergilerde yer adı olarak "Merkez" kalması daha doğru.
  Veri değerleri (Koyun/Sığır) çevrilmiyor.
- Koordinat etiketleri Türkçe şekilde de "38.5°N" (nokta ve N).
- SVG 22 MB, çünkü dünya ve tam çözünürlüklü sınırlar sadeleştirilmeden yazılıyor.
- Sabit ggplot düzeni: etiketi elle taşımak mümkün değil.

**Sınır verileri birbirini tutmuyor:** OSM (geoBoundaries) ilçe sınırlarına göre üretilen 36 noktanın 6'sı COD-AB'de başka
ilçeye, 1'i başka ile (Burdur → Denizli/Acıpayam) düştü. İki verinin tüm Türkiye'de karşılaştırması aşağıda.
COD-AB'nin kaynağı Harita Genel Komutanlığı (resmî ulusal haritacılık kurumu); OSM gönüllü katkı.
Tüm Türkiye karşılaştırması (973 ilçe, Lambert konik projeksiyonda):
- **İlçe örtüşmesi (IoU):** medyan 0,86. 223 ilçede 0,80'in, 745 ilçede 0,90'ın altında. En kötüsü Sultanhanı (0,08):
  OSM'de ayrı ilçe olarak yok.
- **İlçe sınırı uzaklığı (COD → OSM):** medyan 0,37 km, p90 2,1 km, p95 3,2 km, p99 5,6 km. Sınır noktalarının
  %24'ü 1 km'den uzak.
- **Ülke dış sınırı (kıyı + kara):** medyan 0,11 km, p99 0,53 km; iki veri uyumlu.
- **Üst üste çizim (Burdur–Isparta):** OSM ilçe sınırları birçok yerde düz çizgi ve yumuşak yaylar halinde, yani kabaca
  çizilmiş. COD-AB (HGK) ise sırt ve dere gibi arazi ayrıntılarını izliyor.

**Sonuç:** Şekil Stüdyosu'nun bugünkü OSM ilçe sınırları, örnekleme noktası olan haritalar için yeterince doğru değil.
Sınıra 1–3 km yakın noktalar yanlış ilçede görünebilir, koordinat denetimi de yanlış alarm verir. Önerilen çözüm:
**COD-AB Türkiye 2025 (HGK kaynaklı, CC BY-IGO)** verisine geçmek. `hazirla_veri.py` aynı örtü sadeleştirmesiyle uyarlanır;
atıf "General Command of Mapping, via OCHA/HDX (CC BY-IGO)" olur. PLOS'un CC BY 4.0 uyumluluk şartı için CC BY-IGO büyük
olasılıkla uygun (yalnız atıf istiyor, paylaşım şartı yok), ama figures@plos.org'a sorularak doğrulanmalı.

**Uygulandı (2026-12-20):** Site verisi COD-AB Türkiye 2025'e (HDX `cod-ab-tur`, CC BY-IGO) geçirildi. Ham dosyalar
`ham/codab2025/` altında ve git'e girmiyor. İlçe adları `tools/ilce_adlari.csv`'den geliyor (p-kod → ad, 973 satır). Bu
tablo şöyle hazırlandı: 909 adın Türkçe yazımı OSM'den alındı, 51 merkez ilçe "Merkez" yazıldı, 13 ad elle düzeltildi
(Gökçeada, Güce, Sultanhanı, Yalıhüyük, Onikişubat, Marmaraereğlisi, 19 Mayıs vb.). Resmî yazımlar: Kâhta, Lapseki,
Laçin, Şarkikaraağaç, Devrekani. Veri p-kodları da taşıyor. Skill'in Afyon ayarı yeni veriyle 7/7 ilçe eşleşerek açıldı;
eski OSM kaynak satırı içeren ayarlar açılırken kaynak satırı otomatik düzeltiliyor ve kullanıcı uyarılıyor.

**Uygulandı (2026-12-20): büyüteç düzeni.** Editöre "Düzen" seçeneği eklendi: tek harita ya da üç panel. Üç panel:
(a) dünya, eşit alanlı Equal Earth projeksiyonunda, Türkiye vurgulu; (b) Türkiye il haritası, komşu ülkeler, deniz ve
deniz adlarıyla; (c) çalışma alanı. Paneller alt alta ya da yan yana dizilebiliyor. Bağlantı çizgileri panel
konumlarından hesaplanıyor. Panel harfleri a/b/c, A/B/C ya da yok. Ana haritada artık deniz ve komşu ülkeler de var
(Natural Earth 1:50m, kamu malı, `veri/dunya.json`, 248 kB). Kıbrıs adası tek parça çiziliyor (tarafsızlık).
Natural Earth atfı kaynak satırına kendiliğinden ekleniyor. R skill'indeki sorunlar burada yok: çizgiler panel
köşelerine oturuyor, SVG yaklaşık 380 kB (skill'de 22 MB). Sıradaki: deniz adları ve komşu il adları da sürüklenebilsin;
lejant bir komşu il adını örterse ad gizlensin.

## 6. Kaynaklar
- Nature — final submission: https://www.nature.com/nature/for-authors/final-submission
- Nature research figure guide — specifications: https://research-figure-guide.nature.com/figures/preparing-figures-our-specifications
- PLOS ONE — figures (maps section): https://journals.plos.org/plosone/s/figures
- Elsevier — artwork sizing: https://www.elsevier.com/about/policies-and-standards/author/artwork-and-media-instructions/artwork-sizing
- Cell Press widths (ikincil): https://manusights.com/blog/cell-reports-formatting-requirements
- Haritalarda tarafsızlık (Science Editor): https://csescienceeditor.org/?p=4614
- Runfola ve ark. 2020, geoBoundaries, PLOS ONE: https://doi.org/10.1371/journal.pone.0231866
- geoBoundaries TUR meta verisi: https://www.geoboundaries.org/api/current/gbOpen/TUR/ADM2/
- Crameri ve ark. 2020, Nat Commun: https://www.nature.com/articles/s41467-020-19160-7
- Donut maskeleme (Hampton ve ark. 2010, Am J Epidemiol 172:1062): https://pmc.ncbi.nlm.nih.gov/articles/PMC2984253
- Donut maskelemenin sınırlılığı (Allshouse ve ark. 2010; heterojen nüfusta en küçük kaydırma alanını üçe katla): https://pmc.ncbi.nlm.nih.gov/articles/PMC2952889
- Maskeleme yöntemleri karşılaştırması: https://zenodo.org/records/4665691/files/GISRUK2021_paper_34.pdf
- MaskMyPy: https://pmc.ncbi.nlm.nih.gov/articles/PMC12065331/
- Koroplet ve eşit alan: https://arxiv.org/abs/2008.13592 · https://axismaps.com/guide/choropleth
- JOSS gönderim ve inceleme: https://joss.readthedocs.io/en/latest/submitting.html · https://joss.readthedocs.io/en/latest/review_criteria.html
- tmap: https://github.com/r-tmap/tmap · belgeler https://r-tmap.github.io/tmap/ · etiket yerleşimi vignettes/adv_labels.Rmd
- Tennekes 2018, tmap: Thematic Maps in R, J Stat Softw 84(6): https://doi.org/10.18637/jss.v084.i06
- HDX COD-AB Türkiye (2025, CC BY-IGO): https://data.humdata.org/dataset/cod-ab-tur · eski sürüm (yalnız insani amaçlı kullanım): https://data.humdata.org/dataset/cod-ab-tur-rimwge
