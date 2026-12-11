#!/usr/bin/env python3
"""
方寸围棋 · KataGo 本地高段位 AI 教练桥接服务（常驻 GTP 进程 + Metal 加速）
监听 http://127.0.0.1:8899
"""
import json
import os
import shutil
import subprocess
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = 8899
KATAGO_BIN = shutil.which("katago") or "/opt/homebrew/bin/katago"
MODEL_PATH = os.environ.get("KATAGO_MODEL", os.path.expanduser("~/katago/model.bin.gz"))
CONFIG_PATH = os.environ.get("KATAGO_CONFIG", os.path.expanduser("~/katago/gtp.cfg"))


def katago_ready():
    return os.path.exists(KATAGO_BIN) and os.path.exists(MODEL_PATH) and os.path.exists(CONFIG_PATH)


def rc_to_gtp(r, c, size):
    letters = "ABCDEFGHJKLMNOPQRST"
    return f"{letters[c]}{size - r}"


def gtp_to_rc(gtp, size):
    if not gtp or gtp.lower() in ("pass", "resign"):
        return None
    letters = "ABCDEFGHJKLMNOPQRST"
    col_ch = gtp[0].upper()
    if col_ch not in letters[:size]:
        return None
    c = letters.index(col_ch)
    row_num = int(gtp[1:])
    r = size - row_num
    if 0 <= r < size and 0 <= c < size:
        return [r, c]
    return None


class KataGoWorker:
    def __init__(self):
        self.lock = threading.Lock()
        self.proc = None

    def ensure_started(self):
        if self.proc and self.proc.poll() is None:
            return
        self.proc = subprocess.Popen(
            [
                KATAGO_BIN,
                "gtp",
                "-model",
                MODEL_PATH,
                "-config",
                CONFIG_PATH,
                "-override-config",
                "maxVisits=120,logAllGTPCommunication=false,logToStderr=false",
            ],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            text=True,
            bufsize=1,
        )

    def send_cmd(self, cmd):
        self.proc.stdin.write(cmd + "\n")
        self.proc.stdin.flush()
        lines = []
        while True:
            line = self.proc.stdout.readline()
            if not line:
                break
            s = line.strip()
            if s == "":
                if lines:
                    break
                continue
            lines.append(s)
        ans = " ".join(lines)
        if ans.startswith("="):
            return ans[1:].strip()
        return ""

    def genmove(self, size, moves, color="W"):
        with self.lock:
            self.ensure_started()
            self.send_cmd(f"boardsize {size}")
            self.send_cmd("clear_board")
            self.send_cmd(f"komi {7.5 if size >= 19 else 5.5}")
            for m in moves:
                c_str = "B" if m["color"] == 1 else "W"
                self.send_cmd(f"play {c_str} {rc_to_gtp(m['r'], m['c'], size)}")
            return self.send_cmd(f"genmove {color}") or "pass"


WORKER = KataGoWorker()


class Handler(BaseHTTPRequestHandler):
    def _send_json(self, code, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._send_json(200, {"ok": True})

    def do_GET(self):
        if self.path == "/health":
            self._send_json(200, {
                "ok": True,
                "katago_installed": os.path.exists(KATAGO_BIN),
                "model_exists": os.path.exists(MODEL_PATH),
                "ready": katago_ready(),
            })
        else:
            self._send_json(404, {"error": "Not found"})

    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(length) if length > 0 else b"{}"
        data = json.loads(raw.decode("utf-8"))

        if not katago_ready():
            self._send_json(503, {"ok": False, "error": "KataGo 引擎或模型未就绪"})
            return

        size = int(data.get("size", 19))
        moves = data.get("moves", [])

        if self.path == "/move":
            color = "W" if data.get("color", 2) == 2 else "B"
            gtp = WORKER.genmove(size, moves, color)
            rc = gtp_to_rc(gtp, size)
            self._send_json(200, {"ok": True, "gtp": gtp, "move": rc})
        elif self.path == "/analyze":
            color = "B" if data.get("color", 1) == 1 else "W"
            gtp = WORKER.genmove(size, moves, color)
            rc = gtp_to_rc(gtp, size)
            self._send_json(200, {"ok": True, "best_gtp": gtp, "best_move": rc})
        else:
            self._send_json(404, {"error": "Not found"})

    def log_message(self, format, *args):
        pass


if __name__ == "__main__":
    print(f"KataGo Bridge listening on http://0.0.0.0:{PORT} (ready={katago_ready()})")
    if katago_ready():
        # 预热 KataGo 进程
        WORKER.ensure_started()
        print("KataGo Metal GPU engine warmed up!")
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
