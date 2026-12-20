"""Yerel geliştirme sunucusu: önbelleği kapatır (JS modülleri her yüklemede tazelenir).
Kullanım: python tools/sunucu.py [port]   → http://127.0.0.1:5178
"""
import functools
import http.server
import os
import sys


class Isleyici(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_POST(self):
        """Yalnız geliştirme: POST /__onizleme/<ad>.png gövdesini ham/onizleme/ altına yazar (görsel test için)."""
        ad = os.path.basename(self.path)
        if not self.path.startswith('/__onizleme/') or not ad.endswith(('.png', '.svg')):
            self.send_error(404)
            return
        hedef = os.path.join(self.directory, 'ham', 'onizleme')
        os.makedirs(hedef, exist_ok=True)
        veri = self.rfile.read(int(self.headers.get('Content-Length', 0)))
        with open(os.path.join(hedef, ad), 'wb') as fh:
            fh.write(veri)
        self.send_response(204)
        self.end_headers()


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5178
    kok = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Isleyici, directory=kok)).serve_forever()
