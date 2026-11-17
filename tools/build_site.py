#!/usr/bin/env python3
"""Build the course website into _site/ (or another folder).

    tools/build_site.py            # copy pages and published materials into _site/
    tools/build_site.py --pdf      # also build the lecture PDFs whose slides changed
    tools/build_site.py --pdf --force  # rebuild every lecture PDF
    tools/build_site.py --out DIR  # write somewhere else

What gets published is listed in site/content.json: lectures, simulators and practice sheets
whose entry has "released": true. Practice sheets are copied with the term and section taken out
of their header, and their site PDF is printed from that copy. Quizzes and assignments are never
put on the website (their entries in content.json are used by tools/sync_drive.sh only), and
neither are term, section, room or consultation details. Lecture titles and slide counts come from
each deck.js, and slide titles from each slide's .frametitle.

Preview with:  python3 -m http.server -d _site 8000
"""
import argparse
import hashlib
import html
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE_SRC = ROOT / 'site'


def warn(msg):
    print(f'warning: {msg}', file=sys.stderr)


def make_pdf(*args):
    subprocess.run([str(ROOT / 'tools' / 'make_pdf.sh'), *map(str, args)], check=True)


def lecture_hash(folder):
    """Hash everything a lecture PDF is made from: its slides, deck.js, thumbs/, the shared theme
    and make_pdf.sh. The PDF is rebuilt only when this changes (stored in .LectureNN.pdf.hash)."""
    files = [*folder.glob('slide*.html'), folder / 'deck.js', *folder.glob('thumbs/**/*'),
             *(ROOT / 'lectures' / 'theme').rglob('*'), ROOT / 'tools' / 'make_pdf.sh']
    h = hashlib.sha1()
    for f in sorted(f for f in files if f.is_file()):
        h.update(f.relative_to(ROOT).as_posix().encode() + b'\0' + f.read_bytes() + b'\0')
    return h.hexdigest()


def read_deck(folder):
    """Parse window.DECK = { title: '…', num: '…', label: '…', total: N } from deck.js."""
    src = (folder / 'deck.js').read_text(encoding='utf-8')
    deck = {k: v for k, v in re.findall(r"(\w+):\s*'((?:[^'\\]|\\.)*)'", src)}
    m = re.search(r'total:\s*(\d+)', src)
    deck['total'] = int(m.group(1)) if m else 0
    return deck


def slide_title(path):
    src = path.read_text(encoding='utf-8')
    m = re.search(r'<div class="frametitle">(.*?)</div>', src, re.S)
    if not m:
        return ''
    t = re.sub(r'<span class="ftag[^"]*">.*?</span>', '', m.group(1), flags=re.S)
    return html.unescape(re.sub(r'<[^>]+>', '', t)).strip()


def copy(src, dst):
    dst.parent.mkdir(parents=True, exist_ok=True)
    if src.is_dir():
        shutil.copytree(src, dst, dirs_exist_ok=True)
    else:
        shutil.copy2(src, dst)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--out', default=str(ROOT / '_site'))
    ap.add_argument('--pdf', action='store_true', help='build the PDFs with tools/make_pdf.sh first')
    ap.add_argument('--force', action='store_true', help='with --pdf, rebuild lecture PDFs even if unchanged')
    a = ap.parse_args()

    out = Path(a.out).resolve()
    if out == ROOT or ROOT.is_relative_to(out):
        sys.exit(f'error: refusing to write into {out}')
    content = json.loads((SITE_SRC / 'content.json').read_text(encoding='utf-8'))
    glossary = json.loads((SITE_SRC / 'glossary.json').read_text(encoding='utf-8'))

    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)

    # Site pages and assets.
    for p in SITE_SRC.iterdir():
        if p.suffix != '.json':
            copy(p, out / p.name)
    (out / '.nojekyll').touch()

    # Lectures.
    copy(ROOT / 'lectures' / 'theme', out / 'lectures' / 'theme')
    lectures = []
    for lec in content['lectures']:
        if not lec.get('released'):
            continue
        d = ROOT / 'lectures' / lec['dir']
        slides = sorted(d.glob('slide*.html'), key=lambda p: int(re.sub(r'\D', '', p.stem)))
        deck = read_deck(d)
        if deck['total'] != len(slides):
            warn(f"{lec['dir']}/deck.js says total {deck['total']}, found {len(slides)} slides")
        pdf = d / f"{lec['dir']}.pdf"
        if a.pdf:
            stamp = d / f".{pdf.name}.hash"
            digest = lecture_hash(d)
            if not a.force and pdf.exists() and stamp.exists() and stamp.read_text().strip() == digest:
                print(f"{lec['dir']}: PDF up to date")
            else:
                make_pdf(lec['dir'])
                stamp.write_text(digest + '\n')
        dst = out / 'lectures' / lec['dir']
        for f in slides + [d / 'deck.js']:
            copy(f, dst / f.name)
        if (d / 'thumbs').is_dir():
            copy(d / 'thumbs', dst / 'thumbs')
        if pdf.exists():
            copy(pdf, dst / pdf.name)
        else:
            warn(f'no PDF for {lec["dir"]} (run with --pdf)')
        titles = [slide_title(f) for f in slides]
        titles[0] = titles[0] or 'Title page'
        lectures.append({**lec, 'title': deck.get('title', lec['dir']), 'num': deck.get('num', ''),
                         'label': deck.get('label', ''), 'total': len(slides), 'slides': titles,
                         'pdf': pdf.name if pdf.exists() else None})
    listed = {l['dir'] for l in content['lectures']}
    for d in sorted((ROOT / 'lectures').glob('*/deck.js')):
        if d.parent.name not in listed:
            warn(f'lectures/{d.parent.name} is not listed in site/content.json')

    # Simulators: single self-contained files, copied as they are.
    sims = []
    for s in content['simulators']:
        if not s.get('released'):
            continue
        f = ROOT / 'simulations' / f"{s['id']}_simulator.html"
        if not f.exists():
            warn(f'missing simulator {f.name}')
            continue
        copy(f, out / 'simulations' / f.name)
        sims.append({**s, 'file': f'simulations/{f.name}'})
    copy(ROOT / 'simulations' / 'LICENSE', out / 'simulations' / 'LICENSE.txt')
    listed = {s['id'] for s in content['simulators']}
    for f in sorted((ROOT / 'simulations').glob('*_simulator.html')):
        if f.name.removesuffix('_simulator.html') not in listed:
            warn(f'simulations/{f.name} is not listed in site/content.json')

    # Practice sheets: A4 pages with worked answers. They load fonts and the logo from
    # ../../lectures/theme, so they keep their assignments/practice/ path.
    practice = []
    for pr in content.get('practice', []):
        if not pr.get('released'):
            continue
        f = ROOT / 'assignments' / pr['dir'] / pr['paper']
        if not f.exists():
            warn(f'missing practice sheet {f.name}')
            continue
        src = re.sub(r'\s*·\s*(?:Fall|Spring|Summer)\s+\d{4}\s*·\s*Section\s+\d+', '', f.read_text(encoding='utf-8'))
        if re.search(r'\b(?:Fall|Spring|Summer)\s+\d{4}|\bSection\s+\d+', src):
            sys.exit(f'error: {f.name} still names a term or section')
        dst = out / 'assignments' / pr['dir'] / pr['paper']
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_text(src, encoding='utf-8')
        pdf = dst.with_suffix('.pdf')
        if a.pdf:
            make_pdf(dst)
        elif not pdf.exists():
            warn(f'no PDF for practice sheet {f.name} (run with --pdf)')
        practice.append({'id': Path(pr['paper']).stem, 'title': pr['title'], 'lecture': pr.get('lecture'),
                         'file': f"assignments/{pr['dir']}/{pr['paper']}",
                         'pdf': f"assignments/{pr['dir']}/{pdf.name}" if pdf.exists() else None})

    assert not list(out.rglob('instructor')), 'instructor/ folder leaked into the site'

    # Only public course details: no term, section, rooms or hours.
    course = {k: content['course'][k] for k in ('code', 'name', 'dept', 'instructor', 'initials', 'repo')}
    data = {'course': course, 'lectures': lectures, 'simulators': sims, 'practice': practice, 'links': content['links'],
            'glossary': sorted(glossary, key=lambda t: t['term'].lower())}
    (out / 'assets' / 'data.js').write_text(
        '// Generated by tools/build_site.py from site/content.json and site/glossary.json.\n'
        'window.SITE = ' + json.dumps(data, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')

    # Tag each asset link with a hash of its contents, so a browser never pairs a new page with an
    # old cached script or stylesheet (GitHub Pages lets browsers keep files for 10 minutes).
    tags = {f'assets/{p.name}': hashlib.sha1(p.read_bytes()).hexdigest()[:10]
            for p in (out / 'assets').iterdir() if p.suffix in ('.css', '.js')}
    for page in out.glob('*.html'):
        src = page.read_text(encoding='utf-8')
        for name, tag in tags.items():
            src = src.replace(f'"{name}"', f'"{name}?v={tag}"')
        page.write_text(src, encoding='utf-8')

    size = sum(p.stat().st_size for p in out.rglob('*') if p.is_file()) / 2**20
    print(f'wrote {out} ({len(lectures)} lectures, {len(sims)} simulators, {len(practice)} practice sheets, {size:.1f} MB)')


if __name__ == '__main__':
    main()
