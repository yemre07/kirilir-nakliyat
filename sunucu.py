"""Kırılır Nakliyat 3D yerel sunucusu.
Windows kayıt defteri bazı bilgisayarlarda .js dosyalarını text/plain sayar ve ES modülleri yüklenmez;
bu yüzden MIME türleri burada sabitlenir. Yalnızca bu bilgisayardan erişilebilir (127.0.0.1 ve ::1).
"""
import errno, functools, os, socket, sys, threading, webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PORT = 8080
ROOT = os.path.dirname(os.path.abspath(__file__))


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".mjs": "text/javascript",
                      ".css": "text/css", ".html": "text/html", ".woff2": "font/woff2", ".wasm": "application/wasm", ".json": "application/json"}

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):
        if len(args) > 1 and str(args[1]).startswith(("4", "5")):
            super().log_message(fmt, *args)


class Server(ThreadingHTTPServer):
    allow_reuse_address = False  # Windows'ta dolu portu sessizce paylaşmasın
    daemon_threads = True


class Server6(Server):
    address_family = socket.AF_INET6


def main():
    try:
        srv = Server(("127.0.0.1", PORT), functools.partial(Handler, directory=ROOT))
    except OSError as e:
        if e.errno in (errno.EADDRINUSE, errno.EACCES, 10048, 10013):
            print(f"\n  HATA: {PORT} portu dolu. Baska bir program (ya da acik kalmis bir oyun penceresi) kullaniyor.")
            print("  O pencereyi kapatip baslat.bat dosyasini yeniden calistir.\n")
            return 2
        raise
    # Windows 'localhost' adresini once IPv6 ile dener; dinlenmezse her baglanti ~0,2 sn gecikir.
    try:
        srv6 = Server6(("::1", PORT), functools.partial(Handler, directory=ROOT))
        threading.Thread(target=srv6.serve_forever, daemon=True).start()
    except OSError:
        pass  # IPv6 kapaliysa IPv4 yeterli
    url = f"http://localhost:{PORT}"
    print(f"\n  KIRILIR NAKLIYAT 3D calisiyor: {url}\n  Oynarken bu pencereyi acik tut. Kapatmak icin Ctrl+C.\n")
    if "--tarayici-yok" not in sys.argv:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\n  Mesai bitti.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
