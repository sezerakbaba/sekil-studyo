# Natural Earth (kamu malı) ülke sınırlarını rnaturalearthdata paketinden GeoJSON olarak çıkarır.
# Kullanım: Rscript tools/hazirla_dunya.R ham/ne   → ardından: python -I tools/hazirla_dunya.py ham/ne veri
suppressMessages({library(sf); library(rnaturalearth)}); sf_use_s2(FALSE)
hedef <- commandArgs(TRUE)[1]; dir.create(hedef, showWarnings = FALSE, recursive = TRUE)
for (olcek in c(110, 50)) {
  w <- ne_countries(scale = olcek, returnclass = "sf")[, c("admin", "adm0_a3", "name")]
  st_write(st_make_valid(w), file.path(hedef, sprintf("ne_%d.geojson", olcek)), delete_dsn = TRUE, quiet = TRUE)
  cat(olcek, nrow(w), "ülke\n")
}
cat("rnaturalearthdata", as.character(packageVersion("rnaturalearthdata")), "\n")
