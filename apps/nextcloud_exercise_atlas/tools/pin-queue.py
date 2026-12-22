"""Reconcile pin-sheets review.csv against the local catalogue without merging aliases."""
import csv
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BOARDS = {'functional-training', 'joga', 'pilates', 'qigong'}
ID = re.compile(r'(?:[0-9]{5,24}|e1_[A-Za-z0-9_-]{20,128})')


def catalogue():
    source = (ROOT / 'js/pin-catalogue.js').read_text(encoding='utf8')
    entries = json.loads(source[source.index('['):source.rindex(']') + 1])
    known, aliases, images = {}, defaultdict(list), defaultdict(list)
    for entry in entries:
        key = entry['board'], entry['id']
        if key in known:
            raise ValueError('Duplicate catalogue key')
        known[key] = entry
        if entry.get('possiblePinId'):
            aliases[key[0], entry['possiblePinId']].append(key)
    with (ROOT / 'tools/pin-images.tsv').open(encoding='utf8') as stream:
        for record in csv.DictReader(stream, delimiter='\t'):
            key = record['board'], record['id']
            if key in known:
                images[record['sha256']].append(key)
    return known, aliases, images


def main(history, review, destination):
    known, aliases, images = catalogue()
    rows = json.loads(Path(history).read_text(encoding='utf8'))
    with Path(review).open(encoding='utf8', newline='') as stream:
        report = list(csv.DictReader(stream))
    if not rows or len(rows) != len(report):
        raise ValueError('Missing or incomplete review')
    batches = defaultdict(list)
    seen, previous = set(), {}
    for number, (row, result) in enumerate(zip(rows, report), 1):
        board, pid = row['board'], row['id']
        key = board, pid
        sheet = 'sheet-%04d.jpg' % ((number - 1) // 20 + 1)
        if (board not in BOARDS or not ID.fullmatch(pid) or key in seen or
                result['number'] != str(number) or result['board'] != board or
                result['sheet'] != sheet or result['pin'] != 'https://www.pinterest.com/pin/'+pid+'/'):
            raise ValueError('Mismatched or duplicate pin at row %d' % number)
        seen.add(key)
        digest = result['sha256']
        matches = images.get(digest, [])
        if result['status'] != 'ok' or not re.fullmatch('[a-f0-9]{64}', digest):
            state = 'retry'
        elif key in known:
            if key not in matches:
                state = 'changed'
            elif known[key]['section'] == 'Do weryfikacji':
                state = 'unclear'
            else:
                state = 'known'
        elif key in aliases:
            state = 'alias' if any(k in matches for k in aliases[key]) else 'alias-conflict'
        elif matches or digest in previous:
            state = 'same-image'
        else:
            state = 'new'
        batches[state].append(dict(row, reviewNumber=number, sheet=sheet,
                                  imageMatches=matches, possibleAliases=aliases.get(key, []),
                                  previousNumber=previous.get(digest)))
        if state != 'retry':
            previous.setdefault(digest, number)
    out = Path(destination)
    out.mkdir(exist_ok=False)
    for state, items in sorted(batches.items()):
        (out / (state+'.json')).write_text(json.dumps(items, indent=2, ensure_ascii=False), encoding='utf8')
        print(state, len(items), dict(Counter(item['board'] for item in items)))
    return 2 if 'retry' in batches else 0


if __name__ == '__main__':
    sys.exit(main(*sys.argv[1:]))
