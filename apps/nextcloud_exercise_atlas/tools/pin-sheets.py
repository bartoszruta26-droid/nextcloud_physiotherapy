"""Build numbered review sheets from pinterest-history.mjs JSON. Requires Pillow and curl."""
import csv
import hashlib
import io
import json
import re
import subprocess
import sys
import warnings
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageDraw, ImageOps

Image.MAX_IMAGE_PIXELS = 12000000
warnings.simplefilter('error', Image.DecompressionBombWarning)


def download(row):
    url = row.get('thumbnail')
    if not isinstance(url, str) or not re.fullmatch(r'https://i\.pinimg\.com/[A-Za-z0-9_./%-]+', url):
        return None, '', 'missing-or-invalid-url'
    try:
        data = subprocess.run(['curl', '-q', '-fs', '--max-time', '25', '--retry', '1',
                               '--max-filesize', '5000000', url], check=True, stdout=subprocess.PIPE).stdout
        with Image.open(io.BytesIO(data), formats=['JPEG', 'PNG', 'WEBP', 'GIF']) as original:
            image = ImageOps.exif_transpose(original)
            image.thumbnail((220, 260))
            return image.convert('RGB'), hashlib.sha256(data).hexdigest(), 'ok'
    except subprocess.CalledProcessError as error:
        return None, '', 'curl-' + str(error.returncode)
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError, Image.DecompressionBombWarning):
        return None, '', 'decode-error'


def main(source, destination):
    rows = json.loads(Path(source).read_text(encoding='utf8'))
    if not isinstance(rows, list) or not 1 <= len(rows) <= 20000:
        raise ValueError('Expected 1 to 20000 pins')
    seen = set()
    for row in rows:
        key = row['board'], row['id']
        if key[0] not in ('functional-training', 'pilates', 'joga', 'qigong') or not isinstance(key[1], str) or not re.fullmatch(r'(?:[0-9]{5,24}|e1_[A-Za-z0-9_-]{20,128})', key[1]) or key in seen:
            raise ValueError('Invalid or duplicate board/pin')
        seen.add(key)
    out = Path(destination)
    out.mkdir(parents=True, exist_ok=False)
    known = {}
    manifest = Path(__file__).with_name('pin-images.tsv')
    if manifest.exists():
        with manifest.open(encoding='utf8') as reference:
            for entry in csv.DictReader(reference, delimiter='\t'):
                known.setdefault(entry['sha256'], []).append(entry['board']+'/'+entry['id'])
    hashes = {}
    failed = 0
    with (out / 'review.csv').open('w', newline='', encoding='utf8') as file, ThreadPoolExecutor(4) as pool:
        report = csv.writer(file)
        report.writerow(['number', 'board', 'pin', 'sheet', 'status', 'sha256', 'same_image_as', 'catalogue_image_matches'])
        for start in range(0, len(rows), 20):
            batch = rows[start:start + 20]
            name = 'sheet-%04d.jpg' % (start // 20 + 1)
            sheet = Image.new('RGB', (920, 1500), 'white')
            draw = ImageDraw.Draw(sheet)
            for i, (image, digest, status) in enumerate(pool.map(download, batch)):
                number = start + i + 1
                row = batch[i]
                x, y = i % 4 * 230, i // 4 * 300
                if image is None:
                    failed += 1
                    draw.text((x+5, y+120), status, fill='red')
                else:
                    sheet.paste(image, (x+5, y))
                draw.text((x+5, y+264), str(number)+' '+row['board'], fill='black')
                draw.text((x+5, y+280), row['id'], fill='black')
                report.writerow([number, row['board'], 'https://www.pinterest.com/pin/'+row['id']+'/',
                                 name, status, digest, hashes.get(digest, ''), ' '.join(known.get(digest, []))])
                if digest:
                    hashes.setdefault(digest, number)
            sheet.save(out / name, quality=92)
            file.flush()
    print(len(rows), 'pins,', failed, 'failed,', len(hashes), 'distinct images')
    return 2 if failed else 0


if __name__ == '__main__':
    sys.exit(main(*sys.argv[1:]))
