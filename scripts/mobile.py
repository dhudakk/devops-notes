"""Check course pages for horizontal overflow at phone, tablet and desktop widths.

Usage: python scripts/mobile.py COURSE [SLUG ...]
  Needs `npx astro preview --port 4329` running. Without slugs, every page of the
  course in dist/ is checked, in Slovak and English. Set CHROMIUM to use a specific
  browser binary; otherwise the newest cached Playwright headless shell is used.
"""
import os
import pathlib
import sys

from playwright.sync_api import sync_playwright

course, slugs = sys.argv[1], sys.argv[2:]
base = 'http://localhost:4329/devops-notes/'
if not slugs:
    dist = pathlib.Path(__file__).resolve().parent.parent / 'dist' / course
    slugs = sorted('' if p.parent == dist else f'{p.parent.relative_to(dist)}/' for p in dist.glob('**/index.html'))
pages = [f'{course}/{s}' for s in slugs] + [f'en/{course}/{s}' for s in slugs]


def chromium():
    if os.environ.get('CHROMIUM'):
        return os.environ['CHROMIUM']
    cache = pathlib.Path.home() / 'Library/Caches/ms-playwright'
    shells = sorted(cache.glob('chromium_headless_shell-*/chrome-headless-shell-*/chrome-headless-shell'))
    return str(shells[-1]) if shells else None


bad = 0
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chromium())
    for w in (360, 390, 768, 1280):
        ctx = b.new_context(viewport={'width': w, 'height': 800}, device_scale_factor=1)
        pg = ctx.new_page()
        for path in pages:
            pg.goto(base + path, wait_until='networkidle')
            r = pg.evaluate('''() => {
              const doc = document.documentElement;
              const over = [];
              for (const el of document.querySelectorAll('.sl-markdown-content *')) {
                const rc = el.getBoundingClientRect();
                if (rc.right > doc.clientWidth + 1 && !el.closest('pre, .expressive-code, table')) over.push(el.tagName + '.' + el.className.toString().slice(0,30));
              }
              return {page: doc.scrollWidth, client: doc.clientWidth, over: [...new Set(over)].slice(0,5)};
            }''')
            if r['page'] > r['client'] or r['over']:
                print(w, path, 'OVERFLOW', r); bad += 1
        ctx.close()
    b.close()
print(f'{len(pages)} pages x 4 widths, {bad} overflowing')
sys.exit(1 if bad else 0)
