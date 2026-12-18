from tempfile import TemporaryDirectory
from pathlib import Path
from unittest.mock import patch
from cryptography.fernet import Fernet
import os
import transfers


def isolate(case):
    tmp = case.enterContext(TemporaryDirectory())
    case.enterContext(patch.object(transfers, 'DB', Path(tmp) / 'history.db'))
    case.enterContext(patch.dict(os.environ, NEXT_GPT_MASTER_KEY=Fernet.generate_key().decode()))
