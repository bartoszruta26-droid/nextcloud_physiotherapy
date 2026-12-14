import json
import tempfile
import unittest
from pathlib import Path
from clients.core import Library, validate

class LocalTest(unittest.TestCase):
    def test_roundtrip(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"library.json"
            lib=Library(p)
            a=lib.add_exercise("Ruch", "rehabilitation")
            self.assertEqual(lib.query(term="ruch")[0]["id"],a["id"])
            lib.close()
            self.assertEqual(list(Path(d).iterdir()),[p])
            lib=Library(p)
            self.assertEqual(lib.query()[0]["title"],"Ruch")
            self.assertEqual(lib.db.execute("PRAGMA database_list").fetchone()[2],"")
            lib.close()
    def test_invalid(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"library.json"
            lib=Library(p)
            with self.assertRaises(ValueError):lib.add_exercise("","fitness")
            self.assertFalse(p.exists())
            lib.close()
    def test_secret_field(self):
        with self.assertRaises(ValueError):validate({"schemaVersion":1,"plans":[],"exercises":[{"id":"a"*32,"title":"X","updatedAt":1,"category":"fitness","password":"x"}]})
if __name__=="__main__":unittest.main()
