"""Parse every ```yaml and ```toml block in the given MDX files.

Usage: python scripts/checkyaml.py src/content/docs/COURSE/*.mdx src/content/docs/en/COURSE/*.mdx
"""
import re, sys, yaml, pathlib
bad = 0; n = 0
for f in sys.argv[1:]:
    text = pathlib.Path(f).read_text()
    for m in re.finditer(r'^([ \t]*)```(yaml|toml)[^\n]*\n(.*?)^\1```', text, re.S | re.M):
        indent, lang, body = m.group(1), m.group(2), m.group(3)
        body = '\n'.join(l[len(indent):] if l.startswith(indent) else l for l in body.split('\n'))
        n += 1
        try:
            if lang == 'yaml': yaml.safe_load(body)
            else:
                import tomllib; tomllib.loads(body.replace('<RUNNER_TOKEN>', 'x'))
        except Exception as e:
            bad += 1; print(f'{f}: {lang} block at char {m.start()}: {e}'.splitlines()[0])
print(f'{n} blocks checked, {bad} failed')
sys.exit(1 if bad else 0)
