"""Usage: grab.py VIDEO KF_TIMES OUT_DIR prefix idx [idx...]  — full-res crop of the shared screen, layout auto-detected.

The crop boxes are measured for the Webex layout of the GitLab CI/CD recordings (1920x1080).
For another layout set GRAB_BOX=x0,y0,x1,y1 (full-resolution pixels) to skip the auto-detection.
"""
import os, sys, subprocess, io
from PIL import Image
video, times, out, prefix = sys.argv[1:5]
t = open(times).read().split()
for idx in sys.argv[5:]:
    ts = t[int(idx)] if not idx.startswith('t') else idx[1:]
    png = subprocess.run(['ffmpeg','-nostdin','-v','error','-ss',ts,'-i',video,'-frames:v','1','-f','image2pipe','-vcodec','png','-'],capture_output=True).stdout
    im = Image.open(io.BytesIO(png)).convert('RGB')
    if os.environ.get('GRAB_BOX'):
        box = tuple(int(v) for v in os.environ['GRAB_BOX'].split(','))
    else:
        full = sum(im.getpixel((960,150)))/3 > 150      # screen reaches the top → no participant strip
        box = (153,100,1767,978) if full else (287,248,1633,1005)
    im.crop(box).save(f'{out}/{prefix}_{idx}.jpg', quality=92)
