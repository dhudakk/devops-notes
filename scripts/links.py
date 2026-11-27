"""Check internal links, anchors and images in the built site for one course.

Usage: python scripts/links.py COURSE     (after npm run build; e.g. gitlab-cicd)
"""
import html
import pathlib
import re
import sys
import urllib.parse

course = sys.argv[1]
dist = pathlib.Path(__file__).resolve().parent.parent / 'dist'
pages = list(dist.glob(f'{course}/**/index.html')) + list(dist.glob(f'en/{course}/**/index.html'))
if not pages:
    sys.exit(f'no built pages for {course} in {dist} — run npm run build')
bad = checked = 0
for p in pages:
    s = p.read_text(); main = s[s.find('<main'):]
    for href in re.findall(r'href="(/devops-notes/[^"]*)"', main):
        href = html.unescape(href); checked += 1
        path, _, frag = href.partition('#'); frag = urllib.parse.unquote(frag)
        rel = path[len('/devops-notes/'):]
        t = dist / rel / 'index.html' if not pathlib.Path(rel).suffix else dist / rel
        if not t.exists(): print('MISSING PAGE', p.relative_to(dist), href); bad += 1; continue
        if frag and f'id="{frag}"' not in t.read_text(): print('MISSING ANCHOR', p.relative_to(dist), href); bad += 1
    for src in re.findall(r'src="(/devops-notes/images/[^"]*)"', main):
        checked += 1
        if not (dist / src[len('/devops-notes/'):]).exists(): print('MISSING IMG', src); bad += 1
print(f'{len(pages)} pages, {checked} links/images, {bad} broken')
sys.exit(1 if bad else 0)
