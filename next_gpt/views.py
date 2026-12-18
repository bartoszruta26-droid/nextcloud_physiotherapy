"""Escaped HTML for the local panel only."""
from datetime import datetime
from html import escape
from urllib.parse import urlencode, quote

import bridge
import transfers


def browser(cfg, token, scope, folder):
    items = bridge.run(cfg, '/list', dict(scope=scope, path=folder))
    def button(target, label):
        return f'<button name="folder" value="{escape(target)}">{escape(label)}</button>'
    html = f'<h2>Pliki • {escape(scope)}</h2><p>/{escape(folder)}</p>'
    html += f'<form method="post"><input type="hidden" name="token" value="{token}"><input type="hidden" name="action" value="{scope}-browse">'
    if folder:
        html += button(folder.rpartition('/')[0], '↑ Wstecz')
    html += '<div class="grid">'
    for item in items['entries']:
        name = item['name']
        target = '/'.join(filter(None, (folder, name)))
        try:
            bridge.path(target)
        except ValueError:
            continue
        if item['folder']:
            html += button(target, '📁 ' + name)
        else:
            ext = name.rsplit('.', 1)[-1].lower()
            icon = '📄'
            if ext in bridge.MEDIA:
                query = escape(urlencode(dict(scope=scope, path=target)))
                icon = f'<img loading="lazy" width="128" height="96" alt="Brak podglądu" src="/{token}/thumb?{query}">'
            html += f'<div>{icon}<br>{escape(name)}</div>'
    if items['truncated']:
        html += '<p>Pokazano pierwsze 200 pozycji.</p>'
    return html + '</div></form>'


def thumbnail(cfg, scope, name):
    url, auth = bridge.destination(cfg, scope, name)
    if name.rsplit('.', 1)[-1].lower() not in bridge.MEDIA:
        raise ValueError()
    base = cfg['NC_URL'].rstrip('/') + '/index.php'
    if scope == 'private':
        url = base + '/core/preview.png'
        name = cfg['NC_FOLDER'] + '/' + name
    else:
        url = base + '/apps/files_sharing/publicpreview/' + quote(cfg['NC_SHARE_TOKEN'], safe='')
    query = urlencode(dict(file='/' + name, x=192, y=144, a=1))
    data = bridge.request(url + '?' + query, headers=auth, limit=2*bridge.MB)
    for prefix, mime in [(b'\xff\xd8\xff', 'image/jpeg'), (b'\x89PNG\r\n\x1a\n', 'image/png'),
                         (b'GIF8', 'image/gif'), (b'RIFF', 'image/webp')]:
        if data.startswith(prefix) and (prefix != b'RIFF' or data[8:12] == b'WEBP'):
            return data, mime
    raise ValueError()


def journal(token):
    html = '<h2>Historia wysyłek</h2>'
    for uid, ts, state, item in transfers.history():
        date = datetime.fromtimestamp(ts).strftime('%d.%m %H:%M')
        html += f'<p>{date} · {escape(item["scope"])} · {escape(item["path"])} · {escape(state)}</p>'
        if 'progress' in item:
            prog = item['progress']
            html += (f'<progress max="100" value="{prog["percent"]}"></progress> '
                     f'{prog["percent"]}% · {prog["parts"]} cz. · '
                     f'{prog["sent"]:,} / {prog["total"]:,} B')
            if 'sha256' in prog:
                html += f'<p style="overflow-wrap:anywhere">SHA-256 · {escape(prog["sha256"])}</p>'
        if (state != 'w toku' and 'args' in item and item['scope'] == 'private'
                and item['path'].rsplit('.', 1)[-1].lower() in transfers.VIDEO):
            html += f'<p>Po wygaśnięciu linku użyj retryVideo z nowym plikiem i ID {escape(uid)}.</p>'
        if 'args' in item and state != 'w toku':
            html += f'<form method="post"><input type="hidden" name="token" value="{token}"><button name="action" value="retry-{uid}">Ponów wysyłkę</button></form>'
    return html


def repeat(cfg, uid):
    state, item = bridge.lookup(cfg, uid)
    if state != 'w toku' and 'args' in item:
        return bridge.run(cfg, item['route'], item['args'])
    raise ValueError()
