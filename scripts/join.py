"""Join Soniox part transcripts and write a readable version.

Usage: python3 -I join.py OUT_DIR OFFSET2_S OVERLAP_S part1.json part2.json
"""
import json
import sys
from pathlib import Path

out = Path(sys.argv[1])
offset_ms = int(float(sys.argv[2]) * 1000)
overlap_ms = int(float(sys.argv[3]) * 1000)
p1 = json.loads(Path(sys.argv[4]).read_text())["tokens"]
p2 = json.loads(Path(sys.argv[5]).read_text())["tokens"]
for t in p2:
    t["start_ms"] += offset_ms
    t["end_ms"] += offset_ms

lo, hi = offset_ms + 1000, offset_ms + overlap_ms - 1000


def gaps(tokens):
    res = []
    for a, b in zip(tokens, tokens[1:]):
        if lo <= a["end_ms"] and b["start_ms"] <= hi:
            res.append((b["start_ms"] - a["end_ms"], a["end_ms"], b["start_ms"]))
    return res


# Best pause in part 1's overlap; prefer one that part 2 also sees as a pause.
g2 = gaps(p2)
best = None
for size, s, e in sorted(gaps(p1), reverse=True):
    mid = (s + e) // 2
    if any(s2 <= mid <= e2 for _, s2, e2 in g2):
        best = (size, mid)
        break
if best is None:
    best = (0, (lo + hi) // 2)
cut = best[1]
tokens = [t for t in p1 if t["start_ms"] < cut] + [t for t in p2 if t["start_ms"] >= cut]
print(f"join at {cut/1000:.2f}s (pause {best[0]} ms); {len(tokens)} tokens")
(out / "transcript_raw.json").write_text(json.dumps({"tokens": tokens, "join_ms": cut,
                                                     "part2_offset_ms": offset_ms}, ensure_ascii=False))


def ts(ms):
    s = ms // 1000
    return f"{s // 3600:02d}:{s % 3600 // 60:02d}:{s % 60:02d}"


paras, cur, start, last_end = [], "", None, 0
for t in tokens:
    if t.get("text", "") in ("<end>", "<fin>"):
        continue
    gap = t["start_ms"] - last_end
    long_para = start is not None and t["start_ms"] - start > 60_000
    if start is not None and (gap > 2500 or (long_para and cur.rstrip().endswith((".", "?", "!")) and t["text"].startswith(" "))):
        paras.append((start, cur.strip()))
        cur, start = "", None
    if start is None:
        start = t["start_ms"]
    cur += t["text"]
    last_end = t["end_ms"]
if cur.strip():
    paras.append((start, cur.strip()))
(out / "transcript.txt").write_text("\n\n".join(f"[{ts(s)}] {p}" for s, p in paras) + "\n")
print(f"{len(paras)} paragraphs")
