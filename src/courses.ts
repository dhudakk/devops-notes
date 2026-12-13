/**
 * The list of courses in the notebook — the single place to register a new topic.
 *
 * `id` is the folder name in `src/content/docs/` (and `src/content/docs/en/`).
 * Active courses get a sidebar group and a card on the home page; planned courses
 * only get a greyed-out card. See README.md → "Adding a new course".
 */
export interface Course {
  id: string;
  /** Short monogram shown on the course card. */
  abbr: string;
  status: 'active' | 'planned';
  label: { sk: string; en: string };
  summary: { sk: string; en: string };
}

/**
 * Sidebar labels for sub-folders inside a course folder, keyed by folder name.
 * Starlight would otherwise show the raw folder name (e.g. "mudrosti").
 */
export const sectionLabels: Record<string, { sk: string; en: string }> = {
  mudrosti: { sk: 'Mirekove múdrosti', en: "Mirek's wisdoms" },
  priprava: { sk: 'Príprava', en: 'Prep' },
};

export const courses: Course[] = [
  {
    id: 'git',
    abbr: 'Git',
    status: 'active',
    label: { sk: 'Git', en: 'Git' },
    summary: {
      sk: 'Commity, staging, .gitignore, vrátenie zmien, vetvy, merge a konflikty, GitHub/GitLab, SSH, push a pull, stash, tagy a rebase.',
      en: 'Commits, staging, .gitignore, undoing changes, branches, merge and conflicts, GitHub/GitLab, SSH, push and pull, stash, tags, and rebase.',
    },
  },
  {
    id: 'python-basics',
    abbr: 'Py',
    status: 'active',
    label: { sk: 'Python – základy', en: 'Python Basics' },
    summary: {
      sk: 'Premenné, podmienky, cykly, funkcie, kolekcie, reťazce, súbory a výnimky.',
      en: 'Variables, conditions, loops, functions, collections, strings, files, and exceptions.',
    },
  },
  {
    id: 'python-advanced',
    abbr: 'Py+',
    status: 'active',
    label: { sk: 'Python – pokročilé', en: 'Python Advanced' },
    summary: {
      sk: 'Python pre DevOps: workflowy a ETL, HTTP a JSON, venv, CLI, výnimky a orchestrácia v Apache Airflow.',
      en: 'Python for DevOps: workflows and ETL, HTTP and JSON, venv, CLIs, exceptions, and orchestration with Apache Airflow.',
    },
  },
  {
    id: 'docker',
    abbr: 'Dk',
    status: 'active',
    label: { sk: 'Docker', en: 'Docker' },
    summary: {
      sk: 'Kontajnery a obrazy, zväzky, siete, Docker Compose, vlastné obrazy cez Dockerfile, bezpečnosť, Portainer a vlastný register.',
      en: 'Containers and images, volumes, networks, Docker Compose, building images with a Dockerfile, security, Portainer, and a private registry.',
    },
  },
  {
    id: 'kubernetes',
    abbr: 'K8s',
    status: 'active',
    label: { sk: 'Kubernetes', en: 'Kubernetes' },
    summary: {
      sk: 'Architektúra klastra, pody, deploymenty a služby, menné priestory, manifesty, limity a autoškálovanie, ConfigMapy a Secrety, Ingress a perzistentné úložisko.',
      en: 'Cluster architecture, pods, deployments and services, namespaces, manifests, limits and autoscaling, ConfigMaps and Secrets, Ingress, and persistent storage.',
    },
  },
  {
    id: 'helm',
    abbr: 'Hm',
    status: 'active',
    label: { sk: 'Helm', en: 'Helm' },
    summary: {
      sk: 'Balíčkovací systém pre Kubernetes: charty, releasy, repozitáre a Artifact Hub, inštalácia, upgrade a rollback, vlastné hodnoty, tvorba chartov so šablónami, závislosti, vlastný repozitár a pluginy.',
      en: 'The package manager for Kubernetes: charts, releases, repositories and Artifact Hub, install, upgrade and rollback, custom values, building charts with templates, dependencies, your own repository, and plugins.',
    },
  },
  {
    id: 'gitlab-cicd',
    abbr: 'CI',
    status: 'active',
    label: { sk: 'GitLab CI/CD', en: 'GitLab CI/CD' },
    summary: {
      sk: 'CI/CD a DevOps, pipeline zo stage a jobov v .gitlab-ci.yml, vlastné GitLab Runnery, cache a artefakty, riadenie jobov, DAG s needs, premenné, SSH, GitLab Pages, prostredia, služby, triggre, registre obrazov a balíkov, webhooky, vydania a REST API.',
      en: 'CI/CD and DevOps, pipelines of stages and jobs in .gitlab-ci.yml, your own GitLab Runners, cache and artifacts, controlling jobs, DAGs with needs, variables, SSH, GitLab Pages, environments, services, triggers, image and package registries, webhooks, releases, and the REST API.',
    },
  },
  {
    id: 'magenta-cicd',
    abbr: 'MC',
    status: 'active',
    label: { sk: 'Magenta CI/CD workshop', en: 'Magenta CI/CD Workshop' },
    summary: {
      sk: 'Trojdňový hands-on workshop na firemnej platforme Magenta CICD: aplikácia TeleCoffee od Gitu po Kubernetes — build a test v GitLab CI, publikovanie do Artifactory, merge requesty, bezpečnostné skeny, Docker obraz cez Kaniko, organizácia pipeline, nasadenie na CaaS, prostredia so Stop tlačidlom a Keysmith namiesto uložených tokenov.',
      en: 'A three-day hands-on workshop on the company Magenta CICD platform: the TeleCoffee app from Git to Kubernetes — build and test in GitLab CI, publishing to Artifactory, merge requests, security scans, a Docker image with Kaniko, organising the pipeline, deploying to CaaS, environments with a Stop button, and Keysmith instead of stored tokens.',
    },
  },
  {
    id: 'ansible',
    abbr: 'An',
    status: 'active',
    label: { sk: 'Ansible', en: 'Ansible' },
    summary: {
      sk: 'Automatizácia a Infrastructure as Code bez agentov: riadiaci uzol a spravované hosty cez SSH, inventár a skupiny, ansible.cfg, ad-hoc príkazy a moduly, playbooky, premenné a cykly, šablóny Jinja2, Ansible Vault, roly, štruktúra projektu, nasadenie LAMP na viac distribúcií, spracovanie chýb, konfigurácia MariaDB, Windows a AWX.',
      en: 'Agentless automation and Infrastructure as Code: a control node and managed hosts over SSH, inventory and groups, ansible.cfg, ad-hoc commands and modules, playbooks, variables and loops, Jinja2 templates, Ansible Vault, roles, project layout, deploying LAMP across distributions, error handling, configuring MariaDB, Windows, and AWX.',
    },
  },
  {
    id: 'terraform',
    abbr: 'Tf',
    status: 'active',
    label: { sk: 'Terraform', en: 'Terraform' },
    summary: {
      sk: 'Infrastructure as Code v Open Telekom Cloude: deklaratívny prístup, providery, init/plan/apply/destroy, resourcy a data sources, security groupy, virtuálky a disky v OpenStacku, user_data, remote state v S3, premenné, locals a outputy, provisionery s Ansiblom, count a for_each, load balancer a Terraform v GitLab CI s vlastným Docker obrazom, merge requestami a poradím jobov cez needs.',
      en: 'Infrastructure as Code on Open Telekom Cloud: the declarative approach, providers, init/plan/apply/destroy, resources and data sources, security groups, VMs and disks on OpenStack, user_data, remote state in S3, variables, locals and outputs, provisioners with Ansible, count and for_each, a load balancer, and Terraform in GitLab CI with a custom Docker image, merge requests, and job ordering with needs.',
    },
  },
];
