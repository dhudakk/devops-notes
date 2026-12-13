// Generates the TAC prep pages (src/content/docs/tac/priprava/<tool>.mdx and en/…)
// from the Exercises pages (cvicenia/<course>.mdx): a shorter selection of exercises
// for each exam task, in course order, with tasks and solutions copied as they are.
//
// Usage: node scripts/prep.mjs   (run again after changing the selection or an exercise)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

/** The selection: for each prep page, which exercises from which course, in course order. */
const plan = [
  { id: 'git', title: 'Git', tac: 20, order: 1, parts: [
    { course: 'git', ids: ['3.2', '5.3', '6.2', '6.4', '9.1', '10.2', '10.3', '11.3', '11.4', '12.1', '12.2', '12.3'] },
  ] },
  { id: 'docker', title: 'Docker', tac: 45, order: 2, parts: [
    { course: 'docker', ids: ['3.1', '4.1', '4.2', '6.2', '7.1', '8.1', '9.1', '12.2', '13.1', '13.2'] },
  ] },
  { id: 'gitlab', title: 'GitLab CI/CD', tac: 45, order: 3, parts: [
    { course: 'gitlab-cicd', ids: ['2.1', '4.1', '4.2', '8.1', '11.1'] },
    { course: 'magenta-cicd', prefix: 'Magenta ', ids: ['3.1', '5.1', '7.2', '11.2'] },
  ] },
  { id: 'kubernetes', title: 'Kubernetes', tac: 45, order: 4, parts: [
    { course: 'kubernetes', ids: ['3.1', '4.1', '5.1', '6.1', '9.1', '10.1', '12.1', '16.1'] },
  ] },
  { id: 'ansible', title: 'Ansible', tac: 30, order: 5, parts: [
    { course: 'ansible', ids: ['3.1', '3.3', '5.1', '5.4', '6.1', '6.2', '7.3', '8.3', '9.1', '13.2'] },
  ] },
  { id: 'terraform', title: 'Terraform', tac: 45, order: 6, parts: [
    { course: 'terraform', ids: ['2.1', '2.2', '3.2', '3.3', '4.1', '4.2', '6.1', '6.2', '8.1', '8.2', '9.1', '10.2', '14.2'] },
  ] },
];

const DOCS = 'src/content/docs';
const BASE = '/devops-notes';

const L = {
  sk: {
    dir: `${DOCS}/tac/priprava`,
    url: (course) => `${BASE}/cvicenia/${course}/`,
    imports: '../../../../components',
    count: (n) => (n === 1 ? '1 cvičenie' : n <= 4 ? `${n} cvičenia` : `${n} cvičení`),
    time: (m) => `~${fmt(m)}`,
    title: (t) => `${t} – príprava`,
    description: (t, n, m, tac) =>
      `${L.sk.count(n)} z kurzu ${t} od základov, spolu približne ${fmt(m)}. Na TAC ${tac} minút.`,
    intro: (t, links, tac) =>
      `Výber z ${links} v poradí kapitol kurzu, od jednoduchších po náročnejšie. Rob ich za sebou a riešenie otvor, až keď máš vlastné. Na TAC má ${t} **${tac} minút**.`,
    head: '| Kapitola | Cvičenia | Čas |',
    total: 'Spolu',
    source: (title, url, n, m) =>
      `<p class="exercise-source">Z kapitoly [${title}](${url}) · ${L.sk.count(n)} · ~${fmt(m)}</p>`,
    sourceRe: /<p class="exercise-source">Z kapitoly \[([^\]]+)\]\(([^)]+)\)/,
    exercisesLink: (course, label) => `[Cvičenia → ${label}](${BASE}/cvicenia/${course}/)`,
  },
  en: {
    dir: `${DOCS}/en/tac/priprava`,
    url: (course) => `${BASE}/en/cvicenia/${course}/`,
    imports: '../../../../../components',
    count: (n) => `${n} ${n === 1 ? 'exercise' : 'exercises'}`,
    time: (m) => `~${fmt(m)}`,
    title: (t) => `${t} prep`,
    description: (t, n, m, tac) =>
      `${L.en.count(n)} from the ${t} course, from the basics, about ${fmt(m)} in total. ${tac} minutes at the TAC.`,
    intro: (t, links, tac) =>
      `A selection from ${links} in the order of the course chapters, from simpler to harder. Do them one after another and open the solution only once you have your own. At the TAC, ${t} gets **${tac} minutes**.`,
    head: '| Chapter | Exercises | Time |',
    total: 'Total',
    source: (title, url, n, m) =>
      `<p class="exercise-source">From the chapter [${title}](${url}) · ${L.en.count(n)} · about ${fmt(m)}</p>`,
    sourceRe: /<p class="exercise-source">From the chapter \[([^\]]+)\]\(([^)]+)\)/,
    exercisesLink: (course, label) => `[Exercises → ${label}](${BASE}/en/cvicenia/${course}/)`,
  },
};

function fmt(m) {
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
}

/** github-slugger, as Starlight makes heading ids. */
function slug(text) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '')
    .replace(/ /g, '-');
}

/** One Exercises page → its chapters, each with its exercises keyed by number. */
function parse(lang, course) {
  const file = `${lang === 'en' ? `${DOCS}/en` : DOCS}/cvicenia/${course}.mdx`;
  const text = readFileSync(file, 'utf8');
  const label = text.match(/^\s*label: "?([^"\n]+)"?$/m)[1];
  const chapters = [];
  for (const section of text.split('\n## ').slice(1)) {
    const [, num, name] = section.match(/^(\d+) · (.+)/);
    const src = section.match(L[lang].sourceRe);
    const exercises = new Map();
    for (const part of section.split('\n### ').slice(1)) {
      const id = part.match(/^(\d+\.\d+) ·/)[1];
      const min = Number(part.match(/<Duration min=\{(\d+)\}/)[1]);
      // Links to other places on the Exercises page must point back to it.
      const body = `### ${part.trimEnd()}`.replace(/\]\(#/g, `](${L[lang].url(course)}#`);
      exercises.set(id, { min, body });
    }
    chapters.push({ num, name: name.trim(), title: src[1], url: src[2], exercises });
  }
  return { label, chapters };
}

for (const lang of ['sk', 'en']) {
  const t = L[lang];
  mkdirSync(t.dir, { recursive: true });
  for (const page of plan) {
    const sections = [];
    const links = [];
    for (const part of page.parts) {
      const { label, chapters } = parse(lang, part.course);
      links.push(t.exercisesLink(part.course, label));
      const wanted = new Set(part.ids);
      for (const ch of chapters) {
        const picked = [...ch.exercises].filter(([id]) => wanted.delete(id) || false).map(([, e]) => e);
        if (!picked.length) continue;
        const heading = `${part.prefix ?? ''}${ch.num} · ${ch.name}`;
        const min = picked.reduce((a, e) => a + e.min, 0);
        sections.push({ heading, count: picked.length, min, title: ch.title, url: ch.url, picked });
      }
      if (wanted.size) throw new Error(`${part.course}: exercises not found: ${[...wanted].join(', ')}`);
    }
    const count = sections.reduce((a, s) => a + s.count, 0);
    const total = sections.reduce((a, s) => a + s.min, 0);

    const out = [
      '---',
      `title: "${t.title(page.title)}"`,
      `description: "${t.description(page.title, count, total, page.tac)}"`,
      'kind: tac',
      'sidebar:',
      `  order: ${page.order}`,
      `  label: "${page.title} · ~${fmt(total)}"`,
      '---',
      '',
      '{/* Generated by scripts/prep.mjs from the Exercises pages — edit the selection there, not this file. */}',
      '',
      `import Solution from '${t.imports}/Solution.astro';`,
      `import Duration from '${t.imports}/Duration.astro';`,
      '',
      t.intro(page.title, links.join(lang === 'en' ? ' and ' : ' a '), page.tac),
      '',
      t.head,
      '| --- | --- | --- |',
      ...sections.map((s) => `| [${s.heading}](#${slug(s.heading)}) | ${s.count} | ${t.time(s.min)} |`),
      `| **${t.total}** | **${count}** | **${t.time(total)}** |`,
      '',
    ];
    for (const s of sections) {
      out.push(`## ${s.heading}`, '', t.source(s.title, s.url, s.count, s.min), '');
      for (const e of s.picked) out.push(e.body, '');
    }
    writeFileSync(`${t.dir}/${page.id}.mdx`, out.join('\n'));
    console.log(`${lang} ${page.id}: ${count} exercises, ${fmt(total)}`);
  }
}
