"""JS/CSS adreslerine içerik özetinden sürüm damgası (?v=...) ekler.

GitHub Pages her dosyayı 10 dakika önbellekte tutar; yayından hemen sonra açılan sayfa yeni index.html'i eski
modüllerle birleştirebilir (ör. yeni bir seçenek tıklanınca hiçbir şey olmaz). Damga, içerik değişince adresi
değiştirir; tarayıcı yeni dosyayı ister. Tüm modüller aynı damgayı taşır: bir modül iki farklı adresle yüklenirse
iki kopya olur ve durum paylaşılmaz, o yüzden damga tek ve ortaktır.

Kullanım (commit'ten önce):  python -I tools/surum_damgasi.py
"""
import hashlib
import os
import re
import sys

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JS = os.path.join(KOK, 'js')
DAMGASIZ = re.compile(r'(\.(?:js|css))\?v=[0-9a-f]+')
IMPORT = re.compile(r"""((?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)['"]\./[\w.-]+\.js)(?:\?v=[0-9a-f]+)?(['"])""")
HTML = re.compile(r"""((?:src|href)="(?:js/[\w.-]+\.js|css/[\w.-]+\.css))(?:\?v=[0-9a-f]+)?(")""")


def oku(yol):
    with open(yol, encoding='utf-8') as f:
        return f.read()


def yaz(yol, metin):
    with open(yol, 'w', encoding='utf-8', newline='\n') as f:
        f.write(metin)


def main():
    dosyalar = sorted(os.path.join(JS, a) for a in os.listdir(JS) if a.endswith('.js'))
    css = os.path.join(KOK, 'css', 'stil.css')
    html = os.path.join(KOK, 'index.html')
    # özet damgasız içerikten: damga kendi özetini değiştirmesin
    h = hashlib.sha256()
    for yol in dosyalar + [css, html]:
        h.update(os.path.relpath(yol, KOK).encode())
        h.update(DAMGASIZ.sub(r'\1', oku(yol)).encode())
    damga = h.hexdigest()[:10]
    degisen = 0
    for yol in dosyalar:
        eski = oku(yol)
        yeni = IMPORT.sub(lambda m: f'{m.group(1)}?v={damga}{m.group(2)}', eski)
        if yeni != eski:
            yaz(yol, yeni)
            degisen += 1
    eski = oku(html)
    yeni = HTML.sub(lambda m: f'{m.group(1)}?v={damga}{m.group(2)}', eski)
    if yeni != eski:
        yaz(html, yeni)
        degisen += 1
    print(f'damga {damga}; {degisen} dosya güncellendi')
    return 0


if __name__ == '__main__':
    sys.exit(main())
