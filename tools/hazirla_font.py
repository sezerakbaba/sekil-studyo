"""Arimo yazı tipinden şekillere gömülecek küçük WOFF2 dosyalarını üretir.

Arimo (Steve Matteson; Arial ile aynı ölçülerde) SIL Open Font License 1.1 ile dağıtılır; ayrılmış yazı tipi adı
yoktur, alt küme alıp aynı adla gömmeye izin verir. Kaynak: https://github.com/google/fonts/tree/main/ofl/arimo

Kullanım:  python -I tools/hazirla_font.py ham/arimo js/fontlar.js
           (ham/arimo içinde Arimo[wght].ttf ve Arimo-Italic[wght].ttf)
Çıktı:     js/fontlar.js — normal, kalın ve italik WOFF2 alt kümeleri base64 olarak (Latin + Türkçe + harita
           işaretleri). Şekil SVG'sine @font-face ile gömülür; ekranda da ölçüm aynı yazı tipiyle yapılır.
"""
import base64
import io
import os
import sys

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

# Temel Latin, Latin-1 ek (â î û é ü ö ç …), Türkçe harfler, derece/dakika/saniye, tireler, çarpı, eksi
KARAKTERLER = (
    ''.join(chr(c) for c in range(0x20, 0x7F))
    + ''.join(chr(c) for c in range(0xA0, 0x100))
    + 'ĞğİıŞşÂâÎîÛû'
    + '°′″–—‘’“”…·×−±≈≤≥µ€'
)


YUZLER = [('Arimo[wght].ttf', 400, 'normal'), ('Arimo[wght].ttf', 700, 'normal'), ('Arimo-Italic[wght].ttf', 400, 'italic')]


def main(kaynak_dizin, hedef):
    satirlar = []
    for dosya, agirlik, stil in YUZLER:
        font = TTFont(os.path.join(kaynak_dizin, dosya))
        statik = instancer.instantiateVariableFont(font, {'wght': agirlik}, updateFontNames=True)
        secenek = Options()
        secenek.flavor = 'woff2'
        secenek.layout_features = ['kern', 'liga']
        secenek.name_IDs = ['*']
        secenek.name_languages = ['*']
        secenek.notdef_outline = True
        secenek.hinting = False          # ekranda değil, baskı/raster çıktıda kullanılır
        alt = Subsetter(secenek)
        alt.populate(text=KARAKTERLER)
        alt.subset(statik)
        statik.flavor = 'woff2'
        tampon = io.BytesIO()
        statik.save(tampon)
        b64 = base64.b64encode(tampon.getvalue()).decode('ascii')
        satirlar.append(f"  {{ agirlik: {agirlik}, stil: '{stil}', veri: '{b64}' }},")
        print(dosya, agirlik, stil, len(tampon.getvalue()) // 1024, 'kB')
    with open(hedef, 'w', encoding='utf-8', newline='\n') as f:
        f.write('// tools/hazirla_font.py ile üretildi; elle düzenlemeyin.\n')
        f.write('// Arimo (Steve Matteson), Copyright The Arimo Project Authors — SIL Open Font License 1.1 (fonts/OFL-Arimo.txt).\n')
        f.write('// Alt küme: Latin, Latin-1, Türkçe harfler, ° ′ ″ – — × − ± ≈ ≤ ≥ µ €. WOFF2, base64.\n')
        f.write('export const ARIMO = [\n' + '\n'.join(satirlar) + '\n];\n')
    print(hedef, os.path.getsize(hedef) // 1024, 'kB')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
