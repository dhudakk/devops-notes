import { render } from 'astro:content';
import { getExercisesPage, hrefOf, type Lang } from './notes';

/**
 * The TAC training plan: a short list of exercises per exam task, split into three days.
 * Items are `course:number` and point at the Exercises pages (`cvicenia/<course>`);
 * titles, minutes and anchors are read from there, so totals stay right when an
 * exercise changes.
 */
export interface PrepBlock {
  id: string;
  label: { sk: string; en: string };
  /** Minutes this task gets at the exam. */
  tac?: number;
  /** The TAC skeleton page to read first (10 minutes). */
  skeleton?: string;
  /** Done first, with a stopwatch and without looking at the solution. */
  timed: string[];
  /** Done afterwards; peeking at the solution is fine. */
  practice: string[];
  /** Tasks that aren't exercises (setup, final review). */
  extra?: { label: { sk: string; en: string }; min: number; href?: { sk: string; en: string } }[];
}

export const SKELETON_MINUTES = 10;

export const prepBlocks: PrepBlock[] = [
  {
    id: 'setup',
    label: { sk: 'Prostredie', en: 'Environment' },
    timed: [],
    practice: [],
    extra: [
      {
        label: {
          sk: 'Priprav si prostredie na všetky tri dni (k3d, kontajnery pre Ansible, Terraform)',
          en: 'Set up the environment for all three days (k3d, containers for Ansible, Terraform)',
        },
        min: 20,
      },
    ],
  },
  {
    id: 'git',
    label: { sk: 'Git', en: 'Git' },
    tac: 20,
    skeleton: 'tac/git',
    timed: ['git:10.3', 'git:11.3'],
    practice: ['git:11.4', 'git:12.1', 'git:12.2', 'git:12.3', 'git:6.4', 'git:5.3'],
  },
  {
    id: 'docker',
    label: { sk: 'Docker', en: 'Docker' },
    tac: 45,
    skeleton: 'tac/docker',
    timed: ['docker:3.1', 'docker:4.2', 'docker:9.1', 'docker:13.1'],
    practice: ['docker:6.2', 'docker:8.1', 'docker:9.2', 'docker:13.2'],
  },
  {
    id: 'gitlab',
    label: { sk: 'GitLab CI/CD', en: 'GitLab CI/CD' },
    tac: 45,
    skeleton: 'tac/gitlab',
    timed: ['gitlab-cicd:4.1', 'gitlab-cicd:11.1'],
    practice: [
      'gitlab-cicd:4.2',
      'gitlab-cicd:8.1',
      'magenta-cicd:5.1',
      'magenta-cicd:3.1',
      'magenta-cicd:7.2',
      'magenta-cicd:11.2',
    ],
  },
  {
    id: 'kubernetes',
    label: { sk: 'Kubernetes', en: 'Kubernetes' },
    tac: 45,
    skeleton: 'tac/kubernetes',
    timed: ['kubernetes:4.1', 'kubernetes:6.1', 'kubernetes:9.1'],
    practice: ['kubernetes:5.1', 'kubernetes:10.1', 'kubernetes:12.1', 'kubernetes:16.1'],
  },
  {
    id: 'ansible',
    label: { sk: 'Ansible', en: 'Ansible' },
    tac: 30,
    skeleton: 'tac/ansible',
    timed: ['ansible:5.4', 'ansible:6.1', 'ansible:7.3'],
    practice: ['ansible:3.3', 'ansible:6.2', 'ansible:8.3', 'ansible:9.1', 'ansible:13.2'],
  },
  {
    id: 'terraform',
    label: { sk: 'Terraform', en: 'Terraform' },
    tac: 45,
    skeleton: 'tac/terraform',
    timed: ['terraform:2.1', 'terraform:3.2', 'terraform:6.2', 'terraform:8.1', 'terraform:9.1'],
    practice: [
      'terraform:2.2',
      'terraform:3.3',
      'terraform:4.1',
      'terraform:4.2',
      'terraform:8.2',
      'terraform:10.2',
      'terraform:14.2',
    ],
  },
  {
    id: 'final',
    label: { sk: 'Záver', en: 'Wrap-up' },
    timed: [],
    practice: [],
    extra: [
      {
        label: {
          sk: 'Napíš spamäti základ každej kostry (Dockerfile, .gitlab-ci.yml, deployment + service, playbook, main.tf) a porovnaj',
          en: 'Write the core of each skeleton from memory (Dockerfile, .gitlab-ci.yml, deployment + service, playbook, main.tf) and compare',
        },
        min: 30,
      },
    ],
  },
];

export const prepDays: { day: number; blocks: string[] }[] = [
  { day: 1, blocks: ['setup', 'git', 'docker'] },
  { day: 2, blocks: ['gitlab', 'kubernetes'] },
  { day: 3, blocks: ['ansible', 'terraform', 'final'] },
];

export interface PrepItem {
  id: string;
  course: string;
  title: string;
  min: number;
  practises?: string;
  href: string;
  source: string;
}

interface Exercise {
  title: string;
  min: number;
  practises?: string;
  slug?: string;
}

const pageCache = new Map<string, Promise<{ href: string; label: string; exercises: Map<string, Exercise> }>>();

/** Every exercise on one Exercises page, keyed by its number (`6.4`). */
function loadPage(course: string, lang: Lang) {
  const key = `${lang}:${course}`;
  if (!pageCache.has(key)) {
    pageCache.set(
      key,
      (async () => {
        const page = await getExercisesPage(course, lang);
        if (!page) throw new Error(`No Exercises page for course "${course}"`);
        const { headings } = await render(page.entry);
        const exercises = new Map<string, Exercise>();
        for (const part of (page.entry.body ?? '').split('\n### ').slice(1)) {
          const head = part.match(/^(\d+\.\d+) · (.+)/);
          const min = part.match(/<Duration min=\{(\d+)\}/);
          if (!head || !min) continue;
          const practises = part.match(/<p class="practises">[^:]*:\s*(.*?)<\/p>/);
          const heading = headings.find((h) => h.depth === 3 && h.text.startsWith(`${head[1]} ·`));
          exercises.set(head[1], {
            title: head[2].trim(),
            min: Number(min[1]),
            practises: practises?.[1],
            slug: heading?.slug,
          });
        }
        return { href: page.href, label: page.entry.data.sidebar.label ?? page.entry.data.title, exercises };
      })(),
    );
  }
  return pageCache.get(key)!;
}

export async function prepItem(ref: string, lang: Lang): Promise<PrepItem> {
  const [course, id] = ref.split(':');
  const page = await loadPage(course, lang);
  const exercise = page.exercises.get(id);
  if (!exercise) throw new Error(`Exercise ${ref} not found on its Exercises page`);
  return {
    id,
    course,
    title: exercise.title,
    min: exercise.min,
    practises: exercise.practises,
    href: `${page.href}#${exercise.slug ?? ''}`,
    source: page.label,
  };
}

export interface LoadedBlock {
  block: PrepBlock;
  skeletonHref?: string;
  timed: PrepItem[];
  practice: PrepItem[];
  timedMin: number;
  practiceMin: number;
  total: number;
}

export async function loadBlock(id: string, lang: Lang): Promise<LoadedBlock> {
  const block = prepBlocks.find((b) => b.id === id);
  if (!block) throw new Error(`Unknown prep block "${id}"`);
  const timed = await Promise.all(block.timed.map((ref) => prepItem(ref, lang)));
  const practice = await Promise.all(block.practice.map((ref) => prepItem(ref, lang)));
  const sum = (items: PrepItem[]) => items.reduce((a, item) => a + item.min, 0);
  const extraMin = (block.extra ?? []).reduce((a, e) => a + e.min, 0);
  const skeletonMin = block.skeleton ? SKELETON_MINUTES : 0;
  return {
    block,
    skeletonHref: block.skeleton && hrefOf(block.skeleton, lang),
    timed,
    practice,
    timedMin: sum(timed),
    practiceMin: sum(practice),
    total: skeletonMin + extraMin + sum(timed) + sum(practice),
  };
}
