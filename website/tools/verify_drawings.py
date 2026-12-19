"""Verify print strings and compare traced segments with the PDF vector strokes.

Run with Python 3, PyMuPDF, numpy, scipy and the JS project dependencies.
The optional original ZIP enables byte-level identity checks.
"""
from collections import Counter
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import zipfile

import fitz
import numpy as np
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parent.parent
FILES = ROOT / 'public/assets/lumina/plans'
SCALES = {'01': 19, '12': 19.56, 'basement': 11.56, 'ground': 14.55, 'terrace': 19.1}
# Sheet-scale visual regression thresholds, not physical construction tolerances.
RADIUS = 3.7
MIN_FRACTION = .90
QUERY = """import {plansFor} from './src/residence/levels.ts';
import {levels, variants} from './src/residence/plan.ts';
const data = Object.fromEntries(levels.flatMap(l=>plansFor(l.id).map(p=>[p.id,p])));
console.log(JSON.stringify({data,variants}));"""


def clean(s):
    return re.sub(r'\s+', '', s.replace('×', 'x').lower())


def stroke_cloud(page):
    scale = 680 / max(page.rect.width, page.rect.height)
    matrix = page.rotation_matrix * fitz.Matrix(scale, scale)
    points = []
    for drawing in page.get_drawings():
        if page.rect.height < page.rect.width and (drawing['rect']*matrix).y0 > 425:
            continue  # Exclude the unit sheet title block.
        for cmd in drawing['items']:
            if cmd[0] != 'l':
                continue
            a, b = cmd[1]*matrix, cmd[2]*matrix
            if abs(b-a) >= 1:
                points.extend(np.linspace(tuple(a), tuple(b), max(2, int(abs(b-a)*2))))
    return cKDTree(points)


def check_sheet(page, drawing, variant):
    key = drawing['id']
    text = clean(page.get_text())
    labels = Counter()
    for space in drawing['spaces']:
        label = clean(space['print'])
        match = re.match(r'([\d.]+x[\d.]+)', label)
        if match:
            labels[match[1]] += 1
        if label.endswith('m²'):
            assert label[:-2]+'sqm' in text.replace('sq.m','sqm'), (key,label)
    for dim, count in labels.items():
        assert text.count(dim) >= count, (key, dim, count)
    if variant:
        names = ('reraCarpetSqFt','exclusiveBalconySqFt','plinthSqFt','superBuiltUpSqFt')
        printed = [float(x) for x in re.findall(r'(\d+(?:\.\d+)?)\s*sq\.ft',page.get_text(),re.I)]
        assert [variant[n] for n in names] == printed, (key, printed)
    tree = stroke_cloud(page)
    scale = SCALES.get(key, 22.04)
    deltas = []
    for seg in drawing['segments']:
        a, b, c, d = seg['line']
        points = np.linspace([a,b], [c,d], 9)*scale
        dist = tree.query(points)[0]
        deltas.extend(dist)
        if np.median(dist) > RADIUS:
            print('  Review', seg['kind'], np.round(points[[0,-1]]).astype(int).flatten().tolist(),
                  round(float(np.median(dist)),2))
    fraction = np.mean(np.array(deltas) <= RADIUS)
    print(f"{key:24s} {len(drawing['spaces']):2} spaces   {len(drawing['segments']):3} segments   "
          f"{fraction:5.1%} samples within {RADIUS} sheet units of CAD strokes")
    assert fraction >= MIN_FRACTION, (key, fraction)


def main():
    sheets = set(FILES.glob('*.pdf'))
    assert len(sheets) == 11
    if len(sys.argv) > 1:
        with zipfile.ZipFile(sys.argv[1]) as z:
            originals = Counter(hashlib.sha256(z.read(k)).digest()
                                for k in z.namelist() if k.lower().endswith('.pdf'))
            assert originals == Counter(hashlib.sha256(p.read_bytes()).digest() for p in sheets)
            print('All 11 files agree with the supplied ZIP.')
    command = ['node','--import','tsx','--input-type=module','-e',QUERY]
    result = json.loads(subprocess.check_output(command,cwd=ROOT))
    variants = {v['id']:v for v in result['variants']}
    checked = set()
    for key, drawing in result['data'].items():
        path = ROOT / 'public' / drawing['pdf'].lstrip('/')
        if key in ('a-level-1','b-level-01','b-level-12','c-level-1'):
            continue  # Included in the registered first or twelfth floor.
        checked.add(path)
        with fitz.open(path) as document:
            check_sheet(document[0], drawing, variants.get(key))
    assert sheets <= checked
    print('Registration measures proximity only. Original drawings govern construction details.')


if __name__ == '__main__':
    main()
