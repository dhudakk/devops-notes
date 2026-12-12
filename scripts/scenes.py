"""Find stable screens among keyframes and draw contact sheets.

Usage: python scripts/scenes.py WORK_DIR
  WORK_DIR/frames/kf/kf_*.jpg (480 px keyframes) and WORK_DIR/frames/kf_times.txt as
  written by the ffmpeg step; writes WORK_DIR/frames/stable.txt and WORK_DIR/sheets/.
  The crop box defaults to the Webex layout of the GitLab CI/CD recordings; for another
  layout set SCENES_BOX=x0,y0,x1,y1 (pixels in the 480 px thumbnail).
"""
import os, sys, numpy as np
from PIL import Image, ImageDraw
from pathlib import Path
S = Path(sys.argv[1]); kf = S/'frames/kf'
times = [float(x) for x in (S/'frames/kf_times.txt').read_text().split()]
files = sorted(kf.glob('kf_*.jpg'))
assert len(files) == len(times)
# shared screen in 480x270 thumb; default Webex: x 38..441, y 25..244 (above taskbar)
BOX = tuple(int(v) for v in os.environ.get('SCENES_BOX', '38,25,441,244').split(','))
def load(f): return np.asarray(Image.open(f).convert('L').crop(BOX), dtype=np.int16)
prev = load(files[0]); picks = [0]; scores=[]
for i in range(1, len(files)):
    cur = load(files[i]); d = np.abs(cur - prev)
    frac = (d > 25).mean()          # share of pixels that changed visibly
    scores.append(frac)
    if frac > 0.04: picks.append(i)
    prev = cur
# Keep the last frame of each stable run before a change (content fully shown), plus change frames
stable = []
for a, b in zip(picks, picks[1:] + [len(files)]):
    j = b - 1                       # last frame before next change
    if times[j] - times[a] >= 3:    # visible for at least ~3 s
        stable.append(j)
print(len(picks), 'changes;', len(stable), 'stable segments')
(S/'frames/stable.txt').write_text('\n'.join(f'{j} {times[j]:.1f}' for j in stable))
# contact sheets, 4x5 thumbs at 480 wide each -> 1920x~1100
def hms(t): t=int(t); return f'{t//3600:02d}:{t%3600//60:02d}:{t%60:02d}'
out = S/'sheets'; out.mkdir(exist_ok=True)
for k in range(0, len(stable), 20):
    sheet = Image.new('RGB', (4*480, 5*285), 'white'); dr = ImageDraw.Draw(sheet)
    for n, j in enumerate(stable[k:k+20]):
        im = Image.open(files[j]); x, y = (n%4)*480, (n//4)*285
        sheet.paste(im, (x, y+15)); dr.text((x+4, y+1), f'#{j} {hms(times[j])}', fill='red')
    sheet.save(out/f'sheet_{k//20:03d}.jpg', quality=80)
print(len(list(out.glob('*.jpg'))), 'sheets')
