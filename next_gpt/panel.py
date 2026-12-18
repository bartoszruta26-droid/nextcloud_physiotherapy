"""Run manually on loopback. Never proxy this port to the internet."""
import hmac
import re
import secrets
from html import escape
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs
from urllib.error import HTTPError

import bridge
import settings
import views

HOST = '127.0.0.1:8788'
TOKEN = secrets.token_urlsafe(32)
FIELDS = {
    'NC_URL': 'Adres Nextcloud (https://…)',
    'NC_LOGIN': 'Login Nextcloud',
    'NC_PASSWORD': 'Hasło aplikacji Nextcloud',
    'NC_FOLDER': 'Folder prywatny',
    'NC_SHARE_TOKEN': 'Token udziału publicznego',
    'NC_SHARE_PASSWORD': 'Hasło udziału (opcjonalne)',
    'BRIDGE_URL': 'Publiczny adres HTTPS mostu GPT',
}
HIDDEN = {'NC_PASSWORD', 'NC_SHARE_PASSWORD', 'NC_SHARE_TOKEN'}


def configure(old, form):
    cfg = {key: form.get(key, '') for key in FIELDS}
    for key in HIDDEN:
        if not cfg[key]:
            cfg[key] = old.get(key, '')
    if form.get('disable'):
        cfg['NC_SHARE_TOKEN'] = cfg['NC_SHARE_PASSWORD'] = ''
    if form.get('clear'):
        cfg['NC_SHARE_PASSWORD'] = ''
    if cfg['NC_URL'].rstrip('/') != old.get('NC_URL', '').rstrip('/'):
        if not form.get('NC_PASSWORD') or any(cfg[k] and not form.get(k) for k in HIDDEN):
            raise ValueError('Ponownie wpisz sekrety dla nowego serwera lub wyłącz udział.')
    cfg['GPT_KEY'] = old.get('GPT_KEY') or secrets.token_hex(32)
    bridge.destination(cfg, 'private', '')
    cfg['BRIDGE_URL'] = cfg['BRIDGE_URL'].rstrip('/')
    if cfg['BRIDGE_URL'] and not re.fullmatch(r'https://[A-Za-z0-9.-]+(:[0-9]+)?', cfg['BRIDGE_URL']):
        raise ValueError('Podaj adres HTTPS mostu bez ścieżki.')
    return cfg


def probe(cfg, scope):
    url, auth = bridge.destination(cfg, scope, '')
    xml = bridge.request(url, 'PROPFIND', {**auth, 'Depth': '0'})
    root = bridge.ET.fromstring(xml)
    if root.tag != '{DAV:}multistatus' or root.find('.//{DAV:}collection') is None:
        raise ValueError()
    return 'Potwierdzono dostęp do metadanych folderu. Test nie zapisuje plików.'


def page(cfg, message='', content=''):
    fields = ''
    for key, label in FIELDS.items():
        hidden = key in HIDDEN
        value = '' if hidden else escape(cfg.get(key, 'Atlas' if key == 'NC_FOLDER' else ''))
        hint = 'Zapisano • pozostaw puste, aby zachować' if hidden and cfg.get(key) else ''
        fields += f'<label>{label}<input name="{key}" type="{"password" if hidden else "text"}" value="{value}" placeholder="{hint}"></label>'
    return f"""<!doctype html><html lang="pl"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>next_gpt · Ustawienia</title>
<style>
.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px}} .grid>*{{padding:8px;overflow-wrap:anywhere;text-align:center;background:#edf4f7}}img{{object-fit:contain}}body{{font:16px system-ui;background:#edf4f7;color:#15364a;margin:0}}
main{{margin:3vh auto;padding:24px;max-width:640px;background:white;border-radius:16px}}
h1{{margin:0}} label{{display:block;margin:10px 0}}
input:not([type=checkbox]){{display:block;width:100%;padding:9px;box-sizing:border-box;border:1px solid #91acba;border-radius:6px}}
button{{padding:11px;background:#d9ecf4;color:#14384e;border:0;border-radius:7px;margin:4px;cursor:pointer}}
button:first-of-type{{background:#006c68;color:white}} output{{display:block;overflow-wrap:anywhere;color:#075e61}}
</style><main><h1>next_gpt</h1><p>Połączenie z Nextcloud · panel lokalny</p>
<form method="post"><input type="hidden" name="token" value="{TOKEN}">
<button name="action" value="private-browse">Moje pliki</button>
<button name="action" value="public-browse">Udział publiczny</button>
<button name="action" value="history">Historia</button></form>{content}
<output role="status">{escape(message)}</output>
<form method="post" autocomplete="off"><input type="hidden" name="token" value="{TOKEN}">
{fields}
<label><input name="disable" type="checkbox"> Wyłącz udział i usuń jego dane</label>
<label><input name="clear" type="checkbox"> Wyczyść hasło udziału</label>
<button name="action" value="save">Zapisz ustawienia</button>
<button name="action" value="private">Test prywatny</button>
<button name="action" value="public">Test publiczny</button>
<p>Testy używają formularza. Eksport i klucz dotyczą zapisanych ustawień.</p>
<button name="action" value="export">Pobierz actions.yaml</button>
<button name="action" value="key">Pokaż klucz GPT</button></form></main></html>"""


class Panel(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send(self, body, download=False):
        data = body.encode()
        self.send_response(200)
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'")
        if download:
            self.send_header('Content-Disposition', 'attachment; filename="actions.yaml"')
        self.send_header('Content-Type', 'application/yaml' if download else 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def valid(self):
        return self.path == '/' + TOKEN and self.headers.get('Host') == HOST

    def do_GET(self):
        if self.path.startswith('/' + TOKEN + '/thumb?') and self.headers.get('Host') == HOST:
            try:
                args = parse_qs(self.path.split('?', 1)[1])
                data, mime = views.thumbnail(settings.load(), args['scope'][0], args['path'][0])
            except (KeyError, ValueError, OSError, OverflowError):
                return self.send_error(404)
            self.send_response(200)
            self.send_header('Content-Type', mime)
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.send_header('Cache-Control', 'no-store')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        if not self.valid():
            return self.send_error(403)
        self.send(page(settings.load()))

    def do_POST(self):
        if not self.valid() or self.headers.get('Origin') != 'http://' + HOST:
            return self.send_error(403)
        length = self.headers.get('Content-Length', '')
        if not re.fullmatch('[0-9]{1,5}', length):
            return self.send_error(400)
        form = {k: v[0] for k, v in parse_qs(self.rfile.read(int(length)).decode('utf8','replace')).items()}
        if not hmac.compare_digest(form.get('token', '').encode(), TOKEN.encode()):
            return self.send_error(403)
        old = settings.load()
        action = form.get('action')
        try:
            if action in ('private-browse', 'public-browse'):
                return self.send(page(old, content=views.browser(old, TOKEN, action.split('-')[0], form.get('folder', ''))))
            if action == 'history':
                return self.send(page(old, content=views.journal(TOKEN)))
            if action and action.startswith('retry-'):
                result = views.repeat(old, action[6:])
                return self.send(page(old, result.get('status', 'Zapisano'), views.journal(TOKEN)))
            if action == 'export':
                if not old.get('BRIDGE_URL'):
                    raise ValueError()
                schema = Path(__file__).with_name('actions.yaml').read_text()
                return self.send(schema.replace('https://gpt.example.org', old['BRIDGE_URL']), True)
            if action == 'key':
                msg = old.get('GPT_KEY', 'Najpierw zapisz konfigurację.')
            elif action == 'save':
                old = configure(old, form)
                settings.save(old)
                msg = 'Zapisano. Uruchom ponownie most na porcie 8787.'
            elif action in ('private', 'public'):
                msg = probe(configure(old, form), action)
            else:
                return self.send_error(400)
        except HTTPError as exc:
            msg = f'WebDAV HTTP {exc.code}. Sprawdź konto, folder i uprawnienia udziału.'
        except (ValueError, OverflowError, bridge.ET.ParseError):
            msg = 'Sprawdź adresy HTTPS, folder i dane logowania. Po zmianie serwera wpisz sekrety ponownie.'
        except OSError:
            msg = 'Błąd połączenia lub zapisu ustawień. Sprawdź TLS i uprawnienia.'
            old = settings.load()
        self.send(page(old, msg))


if __name__ == '__main__':
    settings.cipher()
    settings.load()
    print('http://' + HOST + '/' + TOKEN)
    ThreadingHTTPServer(('127.0.0.1', 8788), Panel).serve_forever()
