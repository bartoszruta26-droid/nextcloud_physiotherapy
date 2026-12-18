"""Bounded transfer journal. No binary attachment data in the journal."""
import hashlib
import json
import os
import secrets
import sqlite3
import time
from contextlib import closing
from threading import BoundedSemaphore, Thread
from urllib.error import HTTPError

import settings

DB = settings.CONFIG.with_name('history.db')
SLOTS = BoundedSemaphore(2)
VIDEO = {'mov', 'mp4', 'webm'}
CHUNK = 10 * 1024**2


def query(sql, params=()):
    DB.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    os.close(os.open(DB, os.O_CREAT | os.O_WRONLY, 0o600))
    with closing(sqlite3.connect(DB)) as db, db:
        db.execute('CREATE TABLE IF NOT EXISTS jobs (id TEXT PRIMARY KEY, ts INTEGER, state TEXT, payload BLOB)')
        return db.execute(sql, params).fetchall()


def history(uid=None):
    rows = (query('SELECT * FROM jobs WHERE id=?', (uid,)) if uid is not None
            else query("SELECT * FROM jobs ORDER BY (state='w toku') DESC, rowid DESC LIMIT 100"))
    for uid, ts, state, blob in rows:
        try:
            item = json.loads(settings.cipher().decrypt(blob))
        except settings.InvalidToken:
            continue
        yield uid, ts, state, item


def retry(call):
    for attempt in range(3):
        try:
            return call()
        except OSError as exc:
            if attempt == 2 or (isinstance(exc, HTTPError) and exc.code not in (408, 429, 500, 502, 503, 504)):
                raise
            time.sleep(2**attempt)


def chunks(cfg, url, headers, source, request, progress=None):
    length = int(source.headers['Content-Length'] or 0)
    if not 0 < length <= 8 * 1024**3:
        raise OverflowError()
    digest = hashlib.sha256()
    if progress:
        progress(0, length, 0)
    base = cfg['NC_URL'].rstrip('/') + '/remote.php/dav/uploads/'
    from urllib.parse import quote
    staging = base + quote(cfg['NC_LOGIN'], safe='') + '/' + secrets.token_hex(16)
    auth = {**headers, 'Destination': url, 'OC-Total-Length': str(length)}
    request(staging, 'MKCOL', auth)
    try:
        remaining = length
        index = 1
        while remaining:
            size = min(CHUNK, remaining)
            # Network streams may return a short read without reaching EOF.
            data = bytearray()
            while len(data) < size:
                block = source.read(size - len(data))
                if not block:
                    raise OSError('Incomplete input')
                data.extend(block)
            data = bytes(data)
            part = f'{staging}/{index:05d}'
            retry(lambda: request(part, 'PUT', auth, data))
            digest.update(data)
            remaining -= size
            if progress:
                progress(length - remaining, length, index)
            index += 1
        request(staging + '/.file', 'MOVE', {**auth, 'Overwrite': 'F'})
    except Exception:
        try:
            request(staging, 'DELETE', headers)
        except OSError:
            pass
        raise
    if progress:
        progress(length, length, index - 1, digest.hexdigest())
    return length


def account(cfg, scope):
    keys = ['NC_URL', 'NC_LOGIN', 'NC_FOLDER'] if scope == 'private' else ['NC_URL', 'NC_SHARE_TOKEN']
    return hashlib.sha256(json.dumps([cfg.get(k) for k in keys]).encode()).hexdigest()


def submit(cfg, route, args, execute, background, target):
    uid = secrets.token_hex(12)
    scope = args.get('scope', 'private')
    item = dict(scope=scope, path=target, route=route, account=account(cfg, scope))
    key = settings.cipher()

    def record(state, failed=False):
        payload = dict(item)
        if failed or state == 'w toku':
            payload['args'] = args
        query('INSERT OR REPLACE INTO jobs VALUES (?,?,?,?)',
              (uid, int(time.time()), state, key.encrypt(json.dumps(payload).encode())))
        query("DELETE FROM jobs WHERE state != 'w toku' AND rowid NOT IN (SELECT rowid FROM jobs ORDER BY rowid DESC LIMIT 100)")

    def progress(sent, total, parts, checksum=None):
        # A completed PUT for the last part does not confirm the final MOVE.
        item['progress'] = dict(sent=sent, total=total, parts=parts,
                                percent=min(99, sent * 100 // total))
        if checksum:
            item['progress'].update(percent=100, sha256=checksum)
        else:
            record('w toku')

    def work():
        try:
            result = execute(progress)
        except Exception as exc:
            record('HTTP ' + str(exc.code) if isinstance(exc, HTTPError) else 'błąd', True)
            if not background:
                raise
        else:
            record('zapisano')
            return result
        finally:
            if background:
                SLOTS.release()

    if background and not SLOTS.acquire(False):
        raise BlockingIOError('Video workers busy')
    try:
        record('w toku')
        if background:
            try:
                Thread(target=work, daemon=False).start()
            except Exception:
                record('błąd', True)
                raise
            return {'transfer': uid, 'status': 'w toku'}
    except Exception:
        if background:
            SLOTS.release()
        raise
    return work()
