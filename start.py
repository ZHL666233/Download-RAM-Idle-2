from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.request import urlopen
import webbrowser

root = Path(__file__).resolve().parent
url = "http://127.0.0.1:8767/"
handler = partial(SimpleHTTPRequestHandler, directory=str(root))
try:
    server = ThreadingHTTPServer(("127.0.0.1", 8767), handler)
except OSError:
    try:
        with urlopen(url + "index.html", timeout=2) as response:
            same_game = response.read() == (root / "index.html").read_bytes()
    except OSError:
        same_game = False
    if not same_game:
        raise SystemExit("8767 端口已被其他服务占用。请关闭占用该端口的程序，然后重新启动。")
    webbrowser.open(url)
else:
    with server:
        print("游戏已启动。关闭此窗口即可停止本地服务。", flush=True)
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
