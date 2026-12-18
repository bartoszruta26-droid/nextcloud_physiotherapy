"""Local configuration shared by the setup UI and the bridge."""
import json
import os
import tempfile
from pathlib import Path

CONFIG = Path.home() / '.config' / 'next_gpt' / 'settings.json'


def load(file=CONFIG):
    if not file.exists():
        return {}
    if file.stat().st_mode & 0o077:
        raise PermissionError(f'Use chmod 600 {file}')
    return json.loads(file.read_text(encoding='utf-8'))


def save(cfg, file=CONFIG):
    file.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=file.parent, mode='w', delete=False) as tmp:
        try:
            json.dump(cfg, tmp)
            tmp.flush()
            os.fsync(tmp.fileno())
            os.replace(tmp.name, file)
        finally:
            Path(tmp.name).unlink(missing_ok=True)
