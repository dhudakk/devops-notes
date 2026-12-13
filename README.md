# DevOps Notes

My notebook for the DevOps exam, published at <https://dhudakk.github.io/devops-notes/>. Built with Astro and Starlight, in Slovak (default) and English. The exam is open-book, so the site is laid out for fast lookup: full-text search (`Ctrl+K` / `⌘K`), a key-points box on every chapter, and a one-page cheat sheet per course.

Each topic is a **course** made of **chapters**. Every chapter has the same shape, so revising is predictable:

1. **Key points** box at the top — what to remember.
2. The explanation, with runnable examples.
3. **Test yourself** — questions with hidden answers.
4. **Exercises** — a link to the chapter's exercises on the course's Exercises page.

Each course also has an overview (chapter list), a one-page **cheat sheet**, and a sources page.

Two sections sit above the courses in the sidebar:

- **TAC** (`tac/`) — prep for the TAC exam: the format, a three-day prep plan (`priprava.mdx`, exercise picks in `src/lib/prep.ts`, rendered by `PrepBlock` / `PrepSummary` with times read from the Exercises pages), and one page of copy-ready skeletons per tool (`kind: tac`).
- **Exercises** (`cvicenia/`) — every course's exercises on one page (`cvicenia/<course>.mdx`, `kind: exercises`), grouped by chapter, each with a `<Duration min={N} />` time estimate. Chapters keep only a link to their section there.

## Local development

Requires Node.js 22.12 or newer.

```bash
npm install
npm run dev      # local server, address printed by Astro
npm run build    # type check + static build into dist/
npm run preview  # serve the built site
```

Every push to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`.

## Project layout

```text
src/
  courses.ts               ← list of courses (the one place to register a new one)
  content/docs/
    index.mdx              ← home page
    python-basics/         ← one folder per course (Slovak)
    python-advanced/
      mudrosti/            ← sub-section: Mirek's tips (kind: wisdom)
      index.mdx            ← course overview
      zaklady.mdx …        ← chapters
      tahak.mdx            ← cheat sheet
      zdroje.mdx           ← sources
    tac/                   ← TAC exam prep: plan and one skeleton page per tool
    cvicenia/              ← all exercises, one page per course (cvicenia/git.mdx …)
    en/python-basics/      ← English versions, same file names
  components/              ← KeyPoints, Question, Solution, course grid, chapter list…
  styles/custom.css        ← theme
scripts/                   ← tools for making notes from lecture recordings (below)
```

## Adding a new course (e.g. Python Advanced)

1. In `src/courses.ts`, change the course's `status` from `'planned'` to `'active'` (or add a new entry). Its `id` is the folder name — here `python-advanced`.
2. Create `src/content/docs/python-advanced/index.mdx`:

   ```mdx
   ---
   title: Python – pokročilé
   description: One or two sentences about what the course covers.
   kind: overview
   sidebar:
     order: 0
     label: Prehľad kurzu
   ---

   import ChapterList from '../../../components/ChapterList.astro';

   ## Kapitoly

   <ChapterList course="python-advanced" />
   ```

3. Add chapters (see the template below), and optionally `tahak.mdx` (`kind: cheatsheet`, `sidebar.order: 90`) and `zdroje.mdx` (`kind: sources`, `sidebar.order: 99`).
4. Add English versions under `src/content/docs/en/python-advanced/` with the **same file names** (one more `../` in import paths). Missing English pages fall back to Slovak automatically.

The sidebar group, the home-page card, and chapter numbering (“Chapter 3 of 8”) appear automatically. Course order in the sidebar and on the home page follows the order in `courses.ts`.

### Lessons by day

For courses taught day by day, add `day: 1` (2, 3…) to a chapter's frontmatter. The chapter list and the page header then show “Deň 1” / “Day 1”. Chapters are still numbered by `sidebar.order`, so one day can span several chapters.

### Sub-sections inside a course (e.g. Mirekove múdrosti)

A sub-folder inside a course folder becomes a nested sidebar group automatically — `python-advanced/mudrosti/` holds the instructor's tips. Give such pages `kind: wisdom` and a `sidebar.order` (91, 92…) to place the group after the chapters. Register the folder's display name in `sectionLabels` in `src/courses.ts`; otherwise the sidebar shows the raw folder name. To add a new tip, put a `## Heading` section on the matching page and end it with `<p class="wisdom-day">Deň N</p>`.

### Notes from lecture recordings

`scripts/` holds the tools for turning a lecture video into notes. Set them up once:

```bash
python3 -m venv scripts/.venv && scripts/.venv/bin/pip install -r scripts/requirements.txt
```

| Script | What it does |
| --- | --- |
| `soniox.py OUT_DIR part1.mp3 …` | transcribes audio with Soniox (key and terms from `~/transcribe/.env`, or `TRANSCRIBE_DIR`); deletes the uploaded file and transcription afterwards |
| `join.py OUT_DIR OFFSET OVERLAP p1.json p2.json` | joins two transcript parts at a pause in the overlap and writes `transcript.txt` |
| `scenes.py WORK_DIR` | finds stable screens among keyframes and draws contact sheets |
| `grab.py VIDEO TIMES OUT_DIR prefix idx …` | full-resolution crop of the shared screen at chosen frames |
| `checkyaml.py FILE.mdx …` | parses every YAML/TOML block in the pages |
| `links.py COURSE` | checks links, anchors, and images in `dist/` |
| `mobile.py COURSE [SLUG …]` | checks for horizontal overflow at 360–1280 px (needs `npx astro preview --port 4329`) |

The crop boxes in `scenes.py` and `grab.py` default to one Webex layout. For another layout, measure the shared screen and set `SCENES_BOX=x0,y0,x1,y1` (480 px thumbnail) and `GRAB_BOX=x0,y0,x1,y1` (full resolution); a Teams share of a centred window was `47,28,433,269` and `188,112,1732,1076`.

### Keep secrets out

The site is public. Replace API keys, passwords, IP addresses, and classmates' names from slides or transcripts with placeholders such as `<API_KEY>` and `<IP>`.

## Chapter template

```mdx
---
title: Názov kapitoly
description: One line shown under the title and in the chapter list.
kind: chapter
sidebar:
  order: 3              # position in the course
  label: 03 · Krátky názov
---

import KeyPoints from '../../../components/KeyPoints.astro';
import Question from '../../../components/Question.astro';

<KeyPoints>
- The 3–5 things to remember.
</KeyPoints>

## Section

Explanation and examples.

## Otestuj sa

<Question q="Question text, `code` in backticks?">
Answer (Markdown allowed).
</Question>

## Cvičenia

Cvičenia k tejto kapitole sú spolu s ostatnými na stránke [Cvičenia → Kurz](/devops-notes/cvicenia/<course>/#3--krátky-názov): 2 cvičenia, spolu ~15 min.
```

The exercises themselves go on the course's page in `cvicenia/<course>.mdx`, under a `## 3 · Krátky názov` heading for the chapter:

```mdx
## 3 · Krátky názov

<p class="exercise-source">Z kapitoly [Názov kapitoly](/devops-notes/<course>/<chapter>/) · 2 cvičenia · ~15 min</p>

### 3.1 · Exercise name

<Duration min={10} />

What to build.

<p class="practises">Precvičíš: `topic`, `topic`.</p>

<Solution variant="hint">
Optional hint.
</Solution>

<Solution>
Solution code and a short explanation.
</Solution>
```

`min` is how long the exercise should take someone who knows the material. The overview table on `cvicenia/` adds these up by itself; update the chapter's row in the table at the top of the course page and the count in its pointer by hand.

Use single quotes for a `q` that contains double quotes: `<Question q='What does `print("a")` do?'>`.

### Drawing a DAG

`Pipeline` draws tasks as boxes joined by arrows. A string is one task, an object adds an Airflow state colour, an array is a set of parallel tasks, and `{ group, steps }` is a task group:

```mdx
import Pipeline from '../../../components/Pipeline.astro';

<Pipeline steps={['scrape_data', 'process_data']} caption="Optional text under the diagram." />
<Pipeline steps={[{ label: 'scrape_data', state: 'failed' }, { label: 'process_data', state: 'upstream_failed' }]} />
<Pipeline steps={[['ping', 'http_check'], 'scrape_data']} />
<Pipeline steps={[{ group: 'Healthcheck', steps: ['ping', 'http_check'] }, 'scrape_data']} />
```

Keep labels short — they do not wrap, and long ones overflow on phones.
