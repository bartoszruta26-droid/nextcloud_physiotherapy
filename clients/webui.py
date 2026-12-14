"""Loopback-only read-only HTML view; no remote authentication."""
from http.server import BaseHTTPRequestHandler, HTTPServer
from html import escape
from urllib.parse import urlsplit, parse_qs
from .core import Library
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        u=urlsplit(self.path)
        if self.headers.get("Host") not in ("127.0.0.1:8765","localhost:8765"):
            self.send_error(403);return
        if u.path not in ("/","/plans"):
            self.send_error(404);return
        term=parse_qs(u.query).get("q",[""])[0][:160]
        lib=Library()
        try:rows=lib.query("plans" if u.path=="/plans" else "exercises",term)
        finally:lib.close()
        body=("<!doctype html><html lang='pl'><meta charset='utf-8'><title>Physiotherapy</title><h1>Biblioteka lokalna</h1><nav><a href='/'>Ćwiczenia</a> | <a href='/plans'>Konspekty</a></nav><form><input name='q' aria-label='Szukaj'><button>Szukaj</button></form><ul>"+''.join("<li>"+escape(r["title"])+"</li>" for r in rows)+"</ul></html>").encode()
        self.send_response(200);self.send_header("Content-Type","text/html; charset=utf-8");self.send_header("Cache-Control","no-store");self.send_header("Content-Security-Policy","default-src 'none'; form-action 'self'; frame-ancestors 'none'");self.send_header("Content-Length",str(len(body)));self.end_headers();self.wfile.write(body)
def main():HTTPServer(("127.0.0.1",8765),Handler).serve_forever()
if __name__=="__main__":main()
