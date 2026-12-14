"""Local JSON source of truth and transient SQLite index."""
import json
import os
import re
import sqlite3
import tempfile
import time
import uuid
from pathlib import Path

FIELDS = {"id", "title", "updatedAt", "category", "description", "instructions", "precautions", "equipment", "bodyRegion", "difficulty", "sets", "repetitions", "durationSeconds", "restSeconds", "mediaReference", "items"}
CATEGORIES = {"gymnastics", "fitness", "rehabilitation"}

def data_path():
    return Path(os.environ.get("PHYSIO_DATA", str(Path.home() / ".local/share/nextcloud-physiotherapy/library.json"))).expanduser()

def validate(doc):
    if not isinstance(doc, dict) or set(doc) != {"schemaVersion", "exercises", "plans"} or type(doc["schemaVersion"]) is not int or doc["schemaVersion"] != 1:
        raise ValueError("Invalid library format")
    for kind in ("exercises", "plans"):
        seen = set()
        if not isinstance(doc[kind], list):
            raise ValueError("Expected record list")
        for r in doc[kind]:
            if not isinstance(r, dict) or set(r) - FIELDS or not isinstance(r.get("id"), str) or not re.fullmatch(r"[a-f0-9]{32}", r["id"]) or r["id"] in seen:
                raise ValueError("Invalid or duplicate ID")
            seen.add(r["id"])
            if not isinstance(r.get("title"), str) or not r["title"].strip() or len(r["title"]) > 160 or type(r.get("updatedAt")) is not int or r["updatedAt"] < 0:
                raise ValueError("Invalid record")
            if kind == "exercises" and r.get("category") not in CATEGORIES:
                raise ValueError("Invalid category")
            if kind == "plans":
                items = r.get("items", [])
                if not isinstance(items, list) or len(items) > 100:
                    raise ValueError("Invalid plan items")
                for item in items:
                    if not isinstance(item, dict) or set(item) - {"exerciseId","section","notes","title","instructions","precautions","equipment","sets","repetitions","durationSeconds","restSeconds"}:
                        raise ValueError("Invalid plan item")
    return doc

class Library:
    def __init__(self, path=None):
        self.path = Path(path) if path is not None else data_path()
        self.db = sqlite3.connect(":memory:")
        self.db.row_factory = sqlite3.Row
        self.db.execute("CREATE TABLE records(kind TEXT, id TEXT, title TEXT, category TEXT, body TEXT, PRIMARY KEY(kind,id))")
        self.doc = validate(json.loads(self.path.read_text(encoding="utf-8"))) if self.path.exists() else {"schemaVersion":1,"exercises":[],"plans":[]}
        self.reindex()

    def reindex(self):
        with self.db:
            self.db.execute("DELETE FROM records")
            for kind in ("exercises","plans"):
                self.db.executemany("INSERT INTO records VALUES (?,?,?,?,?)", [(kind,r["id"],r["title"],r.get("category",""),json.dumps(r,ensure_ascii=False)) for r in self.doc[kind]])

    def query(self, kind="exercises", term=""):
        if kind not in ("exercises","plans"):
            raise ValueError("Invalid kind")
        rows=self.db.execute("SELECT body FROM records WHERE kind=? AND instr(lower(title),lower(?))>0 ORDER BY title,id",(kind,term))
        return [json.loads(row["body"]) for row in rows]

    def save(self, doc):
        validate(doc)
        self.path.parent.mkdir(parents=True,exist_ok=True)
        fd,tmp=tempfile.mkstemp(prefix=".library-",dir=self.path.parent)
        try:
            with os.fdopen(fd,"w",encoding="utf-8") as out:
                json.dump(doc,out,ensure_ascii=False,indent=2)
                out.flush()
                os.fsync(out.fileno())
            os.replace(tmp,self.path)
        finally:
            if os.path.exists(tmp):
                os.unlink(tmp)
        self.doc=doc
        self.reindex()

    def add_exercise(self,title,category):
        record={"id":uuid.uuid4().hex,"title":title.strip(),"category":category,"updatedAt":int(time.time())}
        doc=json.loads(json.dumps(self.doc))
        doc["exercises"].append(record)
        self.save(doc)
        return record

    def close(self):
        self.db.close()
