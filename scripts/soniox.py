"""Transcribe audio parts with Soniox, mirroring the transcribe app's context.

Usage: python3 -I soniox.py OUT_DIR PART1.mp3 [PART2.mp3 ...]
Writes OUT_DIR/<part>.json (raw transcript JSON) for each part, one after another.
The API key is read from the transcriber's .env and never printed or written.
The transcriber lives in ~/transcribe; set TRANSCRIBE_DIR to use another folder.
"""
import json
import os
import re
import sys
import time
import urllib.request
import urllib.error
import uuid
from pathlib import Path

TRANSCRIBE = Path(os.environ.get("TRANSCRIBE_DIR", Path.home() / "transcribe"))
ENV = TRANSCRIBE / ".env"
LIB = TRANSCRIBE / "src-tauri" / "src" / "lib.rs"
API = "https://api.soniox.com/v1"
MAX_CONTEXT_CHARS = 9_000


def read_env():
    env = {}
    for line in ENV.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        v = v.strip()
        if len(v) >= 2 and v[0] == v[-1] and v[0] in "'\"":
            v = v[1:-1]
        env[k.strip()] = v
    return env


def dumps(v):
    # serde_json::to_string: compact, non-ASCII kept as UTF-8, keys sorted (BTreeMap).
    return json.dumps(v, ensure_ascii=False, separators=(",", ":"), sort_keys=True)


def term_groups():
    src = LIB.read_text()
    order = re.search(r"const TERM_GROUPS: &\[&\[&str\]\] = &\[(.*?)\];", src, re.S).group(1)
    names = re.findall(r"[A-Z_]+_TERMS", order)
    groups = []
    for name in names:
        body = re.search(rf"const {name}: &\[&str\] = &\[(.*?)\];", src, re.S).group(1)
        groups.append([json.loads('"' + s + '"') for s in re.findall(r'"((?:[^"\\]|\\.)*)"', body)])
    return groups


def context_general():
    return [
        {"key": "domain", "value": "DevOps and software engineering lectures, courses, and technical meetings"},
        {"key": "topics", "value": "Python, Bash and Linux, basic networking, Git, GitLab CI/CD, Docker, Kubernetes (K8s), Helm, Ansible (playbooks, inventory, roles, ansible-vault, Jinja2), Terraform, Google Cloud Platform (GCP), Apache Airflow, and the software development life cycle (SDLC)"},
        {"key": "content", "value": "Live coding, terminal commands, configuration files such as Dockerfile, .gitlab-ci.yml, values.yaml and Terraform files, and cloud console walkthroughs"},
        {"key": "terminology", "value": "Write tools, commands, file names, and acronyms in their standard spelling and casing (kubectl, gcloud, Dockerfile, CI/CD, K8s, __init__), even when they are spoken inside Slovak sentences"},
        {"key": "languages", "value": "Slovak and English; speakers often mix English technical terms into Slovak sentences"},
    ]


def build_terms(configured, budget):
    custom = [t.strip() for t in (configured or "").split(",") if t.strip()]
    built_in = [t for g in term_groups() for t in g]
    terms, used = [], 0
    for term in custom + built_in:
        if term in terms:
            continue
        cost = len(dumps(term).encode()) + 1
        if used + cost > budget:
            continue
        used += cost
        terms.append(term)
    return terms


def soniox_context(env):
    general = context_general()
    skeleton = len(dumps({"general": general, "terms": []}).encode())
    terms = build_terms(env.get("SONIOX_TERMS"), MAX_CONTEXT_CHARS - skeleton)
    return {"general": general, "terms": terms}


class Api:
    def __init__(self, key):
        self.key = key

    def req(self, method, path, body=None, ctype=None):
        headers = {"Authorization": f"Bearer {self.key}"}
        if ctype:
            headers["Content-Type"] = ctype
        r = urllib.request.Request(API + path, data=body, method=method, headers=headers)
        try:
            with urllib.request.urlopen(r, timeout=600) as resp:
                data = resp.read()
                return json.loads(data) if data else None
        except urllib.error.HTTPError as e:
            raise RuntimeError(f"{method} {path} -> HTTP {e.code}: {e.read().decode(errors='replace')[:500]}")

    def upload(self, path):
        boundary = uuid.uuid4().hex
        head = (f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; "
                f"filename=\"{path.name}\"\r\nContent-Type: audio/mpeg\r\n\r\n").encode()
        body = head + path.read_bytes() + f"\r\n--{boundary}--\r\n".encode()
        return self.req("POST", "/files", body, f"multipart/form-data; boundary={boundary}")["id"]


def transcribe(api, ctx, part, out_dir):
    file_id = tid = None
    try:
        print(f"[{part.name}] uploading", flush=True)
        file_id = api.upload(part)
        body = {"model": "stt-async-v5", "file_id": file_id, "language_hints": ["sk", "en"],
                "enable_language_identification": True, "context": ctx}
        tid = api.req("POST", "/transcriptions", json.dumps(body).encode(), "application/json")["id"]
        print(f"[{part.name}] transcription created", flush=True)
        while True:
            st = api.req("GET", f"/transcriptions/{tid}")
            if st["status"] == "completed":
                break
            if st["status"] == "error":
                raise RuntimeError(f"Soniox error: {st.get('error_type')}: {st.get('error_message')}")
            time.sleep(15)
        tr = api.req("GET", f"/transcriptions/{tid}/transcript")
        (out_dir / f"{part.stem}.json").write_text(json.dumps(tr, ensure_ascii=False))
        print(f"[{part.name}] done, {len(tr.get('tokens', []))} tokens", flush=True)
    finally:
        for kind, i in (("transcriptions", tid), ("files", file_id)):
            if i:
                try:
                    api.req("DELETE", f"/{kind}/{i}")
                    print(f"[{part.name}] deleted {kind[:-1]}", flush=True)
                except Exception as e:  # report, keep cleaning up
                    print(f"[{part.name}] delete {kind[:-1]} failed: {e}", flush=True)


def main():
    out_dir = Path(sys.argv[1])
    out_dir.mkdir(parents=True, exist_ok=True)
    env = read_env()
    ctx = soniox_context(env)
    print(f"context: {len(dumps(ctx).encode())} chars, {len(ctx['terms'])} terms "
          f"({len([t for t in (env.get('SONIOX_TERMS') or '').split(',') if t.strip()])} from SONIOX_TERMS)", flush=True)
    if len(sys.argv) == 2:
        return
    api = Api(env["SONIOX_API_KEY"])
    for p in sys.argv[2:]:
        transcribe(api, ctx, Path(p), out_dir)


if __name__ == "__main__":
    main()
