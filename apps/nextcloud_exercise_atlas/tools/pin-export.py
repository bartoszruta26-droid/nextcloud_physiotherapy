"""Convert selected local pin files to pin-sheets input. Never reads an entire ZIP."""
import argparse
import csv
import json
import re
import sys
from collections import Counter
from pathlib import Path

BOARDS = {
    '750764269071769915': ('functional-training', 220),
    '750764269072150987': ('joga', 380),
    '750764269072149535': ('pilates', 1029),
    '750764269072149492': ('qigong', 443),
}
IMAGE = re.compile(r'https://i[.]pinimg[.]com/(?:originals|[0-9]+x[0-9]*)/(?:[a-f0-9]{2}/){3}[a-f0-9]{32}[.](?:jpg|jpeg|png|webp)')
PIN = re.compile(r'(?:https://(?:www[.]|pl[.])?pinterest[.]com/pin/)?([0-9]{5,24})/?')


def records(path):
    with path.open(encoding='utf-8-sig', newline='') as stream:
        if path.suffix.lower() == '.csv':
            for row in csv.DictReader(stream, strict=True):
                yield row, None
            return
        data = json.load(stream, parse_int=str)
        parent = None
        if isinstance(data, dict):
            data = data.get('data', data)
        if isinstance(data, dict):
            parent = data.get('board')
            data = data.get('pins')
        if not isinstance(data, list):
            raise ValueError()
        for row in data:
            yield row, parent


def resolve(value, names):
    if isinstance(value, dict):
        value = value.get('id', value.get('name'))
    if not isinstance(value, str):
        return None
    if value in BOARDS:
        return BOARDS[value][0]
    if names:
        slug = value.strip().casefold().replace(' ', '-')
        if slug in {name for name, _ in BOARDS.values()}:
            return slug


def convert(args):
    result, stats, conflicts = {}, Counter(), set()
    for path in args.files:
        for row, parent in records(path):
            if not isinstance(row, dict):
                raise ValueError()
            boards = [resolve(row[k], args.names) for k in ('board_id', 'board', args.board) if k in row and row[k] not in (None, '')]
            if parent is not None:
                boards.append(resolve(parent, args.names))
            if not boards or not boards[0] or len(set(boards)) != 1:
                stats['excluded'] += 1
                continue
            board = boards[0]
            raw = row.get(args.pin) or row.get('pin_id') or row.get('pin_url') or row.get('id')
            match = PIN.fullmatch(raw) if isinstance(raw, str) else None
            if not match:
                stats['invalid_id'] += 1
                continue
            pid = match[1]
            key = board, pid
            images = row.get('images') or {}
            image = row.get(args.image) or row.get('thumbnail')
            if not image and isinstance(images, dict):
                small = images.get('236x')
                if isinstance(small, dict):
                    image = small.get('url')
            if not isinstance(image, str) or not IMAGE.fullmatch(image):
                image = None
            if key in result:
                stats['duplicates'] += 1
                old = result[key]['thumbnail']
                if old and image and old.split('/')[-1] != image.split('/')[-1]:
                    conflicts.add(key)
                image = old or image
            result[key] = dict(board=board, id=pid, title='', section='',
                               thumbnail=None if key in conflicts else image)
    counts = Counter(board for board, _ in result)
    stats['missing_image'] = sum(not r['thumbnail'] for r in result.values())
    stats['conflicts'] = len(conflicts)
    stats['total'] = len(result)
    print(dict(stats), file=sys.stderr)
    for name, expected in BOARDS.values():
        print(name, counts[name], '/', expected, file=sys.stderr)
    if not result:
        raise ValueError()
    json.dump([result[k] for k in sorted(result)], sys.stdout, indent=2)
    return 2 if (stats['invalid_id'] or stats['missing_image'] or
                 any(counts[n] != size for n, size in BOARDS.values())) else 0


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('files', nargs='+', type=Path)
    parser.add_argument('--names', action='store_true', help='Allow exact board names in addition to IDs')
    parser.add_argument('--board', default='board_name')
    parser.add_argument('--pin', default='pin_id')
    parser.add_argument('--image', default='image_url')
    try:
        sys.exit(convert(parser.parse_args()))
    except (ValueError, OSError, csv.Error):
        sys.exit('Unreadable file, unsupported format or no matching pins')
