"""Private, single-account GPT Actions bridge for Nextcloud WebDAV."""
import base64
import hmac
import json
import os
import settings
import transfers
import re
import xml.etree.ElementTree as ET
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.error import HTTPError
from urllib.parse import quote, unquote, urlsplit
from urllib.request import Request, HTTPRedirectHandler, build_opener

TEXT = {'txt', 'md', 'csv', 'json', 'vtt', 'srt'}
MEDIA = {'png', 'jpg', 'jpeg', 'webp', 'gif', 'mp4', 'webm', 'mov'}
MB = 1024 * 1024


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def request(url, method='GET', headers=None, data=None, limit=MB):
    req = Request(url, data, headers or {}, method=method)
    with build_opener(NoRedirect).open(req, timeout=20) as res:
        if res.status not in (200, 201, 204, 207):
            raise OSError()
        body = res.read(limit + 1)
        if len(body) > limit:
            raise OverflowError()
        return body


def path(value):
    if not isinstance(value, str) or re.search(r'[\\%\x00-\x1f\x7f]', value):
        raise ValueError()
    parts = value.split('/')
    if any(not p.strip() or p.startswith('.') or p != p.strip() for p in parts):
        raise ValueError()
    return quote(value)


def destination(cfg, scope, name):
    server = cfg['NC_URL'].rstrip('/')
    parsed = urlsplit(server)
    if (parsed.scheme != 'https' or not parsed.hostname or parsed.username is not None
            or parsed.query or parsed.fragment):
        raise ValueError()
    if scope == 'private':
        user, password = cfg['NC_LOGIN'], cfg['NC_PASSWORD']
        if not password or '/' in user:
            raise ValueError()
        root = '/remote.php/dav/files/' + path(user) + '/' + path(cfg['NC_FOLDER'])
    elif scope == 'public' and cfg.get('NC_SHARE_TOKEN'):
        user, password = cfg['NC_SHARE_TOKEN'], cfg.get('NC_SHARE_PASSWORD', '')
        root = '/public.php/webdav'
    else:
        raise ValueError()
    auth = base64.b64encode(f'{user}:{password}'.encode()).decode()
    url = server + root + '/' + (path(name) if name else '')
    return url, {'Authorization': 'Basic ' + auth, 'X-Requested-With': 'XMLHttpRequest'}


def listing(xml, url):
    root = ET.fromstring(xml)
    prefix = unquote(urlsplit(url).path).rstrip('/') + '/'
    entries = []
    for response in root.findall('{DAV:}response'):
        href = response.findtext('{DAV:}href') or ''
        full = unquote(urlsplit(href).path).rstrip('/')
        if not full.startswith(prefix):
            continue
        name = full[len(prefix):]
        if name.startswith('.') or '/' in name:
            continue
        entries.append(dict(name=name, folder=response.find('.//{DAV:}collection') is not None))
    return {'entries': entries[:200], 'truncated': len(entries) > 200}


def attachment(args, ext):
    ref, = args['openaiFileIdRefs']
    link = ref['download_link']
    src = urlsplit(link)
    if (src.scheme != 'https' or src.username is not None or src.port not in (None, 443)
            or not re.fullmatch(r'[a-z0-9-]+\.oaiusercontent\.com', src.hostname or '')
            or ref['name'].rsplit('.', 1)[-1].lower() != ext):
        raise ValueError()
    return link


def execute(cfg, route, args, progress=None):
    name = args.get('path', '')
    url, headers = destination(cfg, args.get('scope', 'private'), name)
    if route == "/folder" and name:
        request(url, "MKCOL", headers)
        return {"created": name, "scope": args.get("scope", "private")}
    if route == '/list':
        return listing(request(url.rstrip('/') + '/', 'PROPFIND', {**headers, 'Depth': '1'},
                               limit=4 * MB), url)
    if not name or '.' not in name.split('/')[-1]:
        raise ValueError()
    ext = name.rsplit('.', 1)[1].lower()
    if ext not in TEXT | MEDIA:
        raise ValueError()
    if route == '/read':
        if ext in TEXT:
            return {'text': request(url, headers=headers, limit=24000).decode()}
        return {'base64': base64.b64encode(request(url, headers=headers, limit=60000)).decode()}
    if route == '/text' and ext in TEXT and isinstance(args.get('text'), str):
        data = args['text'].encode()
        mime = 'text/plain; charset=utf-8'
    elif route == '/upload':
        link = attachment(args, ext)
        if ext in transfers.VIDEO and args.get('scope', 'private') == 'private':
            with build_opener(NoRedirect).open(link, timeout=60) as source:
                if source.status != 200:
                    raise OSError()
                size = transfers.chunks(cfg, url, headers, source, request, progress)
            return {'saved': name, 'scope': 'private', 'bytes': size}
        data = request(link, limit=64 * MB)
        mime = 'application/octet-stream'
    else:
        raise ValueError()
    transfers.retry(lambda: request(url, 'PUT', {**headers, 'If-None-Match': '*', 'Content-Type': mime}, data))
    return {'saved': name, 'scope': args.get('scope', 'private'), 'bytes': len(data)}


def lookup(cfg, uid):
    if not isinstance(uid, str) or not re.fullmatch('[a-f0-9]{24}', uid):
        raise ValueError()
    for _, _, state, item in transfers.history(uid):
        if item['account'] == transfers.account(cfg, item['scope']):
            return state, item
    raise ValueError()


def run(cfg, route, args):
    if route in ('/status', '/retry-video'):
        state, item = lookup(cfg, args.get('transfer'))
        if route == '/status':
            return {'status': state, 'path': item['path'], **item.get('progress', {})}
        if (state in ('w toku', 'zapisano') or 'args' not in item
                or item['scope'] != 'private' or item['route'] != '/upload'
                or item['path'].rsplit('.', 1)[-1].lower() not in transfers.VIDEO):
            raise ValueError()
        # The caller cannot redirect a retry to another folder or public share.
        return run(cfg, '/upload', dict(item['args'], openaiFileIdRefs=args['openaiFileIdRefs']))
    if route not in ('/text', '/upload'):
        return execute(cfg, route, args)
    name = args['path']
    path(name)
    scope = args.get('scope', 'private')
    destination(cfg, scope, name)
    ext = name.rsplit('.', 1)[-1].lower()
    if '.' not in name.split('/')[-1] or ext not in TEXT | MEDIA:
        raise ValueError()
    if route == '/upload':
        attachment(args, ext)
    elif ext not in TEXT or not isinstance(args.get('text'), str):
        raise ValueError()
    atlas = args.get('atlas')
    if atlas:
        if atlas not in ('Ćwiczenia', 'Anatomia') or '/' in name or ext not in TEXT | MEDIA:
            raise ValueError()
        category = 'Opisy' if ext in TEXT else 'Filmy' if ext in transfers.VIDEO else 'Obrazy'
        folders = [atlas, atlas + '/' + category]
    else:
        folders = []

    target = folders[-1] + '/' + name if folders else name

    def upload(progress):
        for folder in folders:
            try:
                execute(cfg, '/folder', dict(scope=scope, path=folder))
            except HTTPError as exc:
                if exc.code != 405:
                    raise
        return execute(cfg, route, dict(args, path=target), progress)

    video = route == '/upload' and ext in transfers.VIDEO and scope == 'private'
    return transfers.submit(cfg, route, args, upload, video, target)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def reply(self, status, value):
        body = json.dumps(value, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        expected = 'Bearer ' + os.environ['GPT_KEY']
        if not hmac.compare_digest(self.headers.get('Authorization', '').encode(), expected.encode()):
            return self.reply(401, {'error': 'Unauthorized'})
        try:
            self.connection.settimeout(25)
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= MB:
                raise OverflowError()
            args = json.loads(self.rfile.read(size))
            if not isinstance(args, dict):
                raise ValueError()
            result = run(os.environ, self.path, args)
        except HTTPError as exc:
            self.reply(exc.code if exc.code in (403, 404, 409, 412, 423, 507) else 502,
                       {'upstream_status': exc.code})
        except BlockingIOError:
            self.reply(429, {'error': 'Video workers busy. Retry later.'})
        except OverflowError:
            self.reply(413, {'error': 'Size limit exceeded'})
        except (ValueError, KeyError, TypeError, AttributeError, RecursionError):
            self.reply(400, {'error': 'Invalid parameters or disabled destination'})
        except (OSError, ET.ParseError):
            self.reply(502, {'error': 'Transfer failed'})
        else:
            self.reply(200, result)


if __name__ == '__main__':
    settings.cipher()
    for key, value in settings.load().items():
        if key.startswith("NC_") or key == "GPT_KEY":
            os.environ.setdefault(key, value)
    if len(os.environ['GPT_KEY']) < 32:
        raise SystemExit('GPT_KEY too short')
    destination(os.environ, 'private', '')
    server = ThreadingHTTPServer(('127.0.0.1', 8787), Handler)
    transfers.query("UPDATE jobs SET state='przerwano' WHERE state='w toku'")
    server.serve_forever()
