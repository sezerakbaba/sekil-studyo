# veri/ — lisans (data license)

Bu klasördeki il/ilçe sınırları yazılımın MIT lisansına **dahil değildir**.

- **Kaynak:** General Command of Mapping (Harita Genel Komutanlığı), obtained by Regional IM Working Group – Europe;
  OCHA Humanitarian Data Exchange, "Türkiye – Subnational Administrative Boundaries" (COD-AB, `cod-ab-tur`),
  https://data.humdata.org/dataset/cod-ab-tur (veri sürümü güncelleme tarihi 2026-12-18, geçerlilik 2022-01-01'den).
- **Lisans:** Creative Commons Attribution for Intergovernmental Organisations (CC BY-IGO 3.0),
  https://creativecommons.org/licenses/by/3.0/igo/
- **Yapılan değişiklikler:** `tools/hazirla_veri.py` ile ilçeler ortak kenarlar korunarak sadeleştirildi (~110 m tolerans),
  koordinatlar 4 ondalığa yuvarlandı, il sınırları ilçelerin birleşiminden üretildi. İlçe adlarının Türkçe yazımı
  düzeltildi (`tools/ilce_adlari.csv`; COD-AB'nin Türkçe ad alanında ı/i karışıklıkları var). P-kodlar korundu.
- **Atıf (şekil altı):** "İl/ilçe sınırları: Harita Genel Komutanlığı, OCHA COD-AB Türkiye (HDX, CC BY-IGO)."
  / "Boundaries: General Command of Mapping, OCHA COD-AB Türkiye (HDX, CC BY-IGO)."
- **Kaynakça önerisi:** General Command of Mapping (obtained by Regional IM Working Group – Europe) (2025).
  Türkiye – Subnational Administrative Boundaries. Humanitarian Data Exchange. https://data.humdata.org/dataset/cod-ab-tur

**`dunya.json`** (dünya paneli ve komşu ülkeler): Natural Earth 1:110m ve 1:50m ülke sınırları, **kamu malı**
(https://www.naturalearthdata.com), rnaturalearthdata 1.0.0 paketinden `tools/hazirla_dunya.R` + `tools/hazirla_dunya.py` ile;
Kıbrıs adası tek parça birleştirildi (iç sınır çizilmez). Şekil altında "dünya ve komşu ülkeler: Natural Earth" yazılır.

Not: v0.1.0 sürümü OpenStreetMap/geoBoundaries (ODbL) sınırlarını kullanıyordu; o dosyalar git geçmişinde ODbL ile kalır.

The boundary files in this folder are derived from COD-AB Türkiye (General Command of Mapping via OCHA/HDX) and are
distributed under CC BY-IGO 3.0, not under the MIT license of the software. Changes: simplified, rounded, names corrected.
