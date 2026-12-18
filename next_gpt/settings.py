"""Encrypted configuration. Keep the key outside the settings directory."""
import json
import os
import tempfile
from pathlib import Path
from cryptography.fernet import Fernet, InvalidToken

CONFIG = Path.home() / '.config' / 'next_gpt' / 'settings.json'


def cipher():
    try:
        return Fernet(os.environ['NEXT_GPT_MASTER_KEY'].encode())
    except (KeyError, ValueError) as exc:
        raise RuntimeError('Brak poprawnego NEXT_GPT_MASTER_KEY') from exc


def load(file=CONFIG):
    if not file.exists():
        return {}
    if file.stat().st_mode & 0o077:
        raise PermissionError(f'Use chmod 600 {file}')
    raw = file.read_bytes()
    if raw.lstrip().startswith(b'{'):
        cfg = json.loads(raw)
        save(cfg, file)
        return cfg
    try:
        return json.loads(cipher().decrypt(raw))
    except InvalidToken as exc:
        raise RuntimeError('Błędny klucz lub uszkodzona konfiguracja') from exc


def save(cfg, file=CONFIG):
    payload = cipher().encrypt(json.dumps(cfg).encode())
    file.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=file.parent, delete=False) as tmp:
        try:
            tmp.write(payload)
            tmp.flush()
            os.fsync(tmp.fileno())
            os.replace(tmp.name, file)
        finally:
            Path(tmp.name).unlink(missing_ok=True)
