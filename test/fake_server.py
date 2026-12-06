# TEST ONLY: shared "cloud" for the fake Firestore. python3 test/fake_server.py
import json
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse, parse_qs
DATA = {}
class H(BaseHTTPRequestHandler):
    def _h(self, code=200, body=b''):
        self.send_response(code); self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET,PUT,DELETE,OPTIONS'); self.send_header('Access-Control-Allow-Headers', '*')
        self.end_headers(); self.wfile.write(body)
    def do_OPTIONS(self): self._h()
    def do_GET(self): self._h(200, json.dumps(DATA).encode())
    def do_PUT(self):
        q = parse_qs(urlparse(self.path).query); p = q['path'][0]
        d = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        DATA[p] = {**DATA.get(p, {}), **d} if q.get('merge', ['0'])[0] == '1' else d
        self._h()
    def do_DELETE(self):
        DATA.pop(parse_qs(urlparse(self.path).query)['path'][0], None); self._h()
    def log_message(self, *a): pass
HTTPServer(('127.0.0.1', 8766), H).serve_forever()
