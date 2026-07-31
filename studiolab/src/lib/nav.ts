/**
 * Information architecture.
 *
 * `workspace` holds all 12 requested features. Every one has a route; none are
 * placeholders in the nav. `site` holds the existing studiolab.world content that
 * carries over.
 */

export type NavItem = {
  href: string;
  label: string;
  blurb: string;
  group: 'knowledge' | 'visual' | 'social';
  /** Feature number from the original brief, for traceability. */
  brief: number;
};

export const WORKSPACE: NavItem[] = [
  { href: '/library',       label: 'Research & Methods',  brief: 1,  group: 'knowledge',
    blurb: 'Papers, methodologies, and project resources — full-text searchable.' },
  { href: '/citations',     label: 'Citations & Links',   brief: 2,  group: 'knowledge',
    blurb: 'References, citations, and vetted external resources.' },
  { href: '/case-studies',  label: 'Case Studies',        brief: 3,  group: 'knowledge',
    blurb: 'Past projects, experiments, and worked examples.' },
  { href: '/glossary',      label: 'Glossary',            brief: 4,  group: 'knowledge',
    blurb: 'A living dictionary of Beyng.Lab terms and concepts.' },

  { href: '/board',         label: 'Brainstorm Board',    brief: 5,  group: 'visual',
    blurb: 'A collaborative canvas for generating and connecting ideas.' },
  { href: '/concept-map',   label: 'Concept Evolution',   brief: 6,  group: 'visual',
    blurb: 'How ideas develop and branch across a project.' },
  { href: '/timeline',      label: 'Development Timeline', brief: 7, group: 'visual',
    blurb: 'Progress, iterations, key decisions, and attached resources.' },

  { href: '/questions',     label: 'Question Wall',       brief: 8,  group: 'social',
    blurb: 'Post questions, ideas, and discussion prompts.' },
  { href: '/announcements', label: 'Announcements',       brief: 9,  group: 'social',
    blurb: 'Important updates and news from the lab.' },
  { href: '/community',     label: 'Community & Events',  brief: 10, group: 'social',
    blurb: 'Recent activity, discussions, workshops, and events.' },
  { href: '/opportunities', label: 'Funding & Opportunities', brief: 11, group: 'social',
    blurb: 'Grants, fellowships, internships, and competitions.' },
  { href: '/archive',       label: 'Project Archive',     brief: 12, group: 'social',
    blurb: 'Completed Beyng.Lab projects and historical work.' },
];

export const GROUP_LABEL: Record<NavItem['group'], string> = {
  knowledge: 'Knowledge',
  visual: 'Mapping',
  social: 'Community',
};

/** Carried over from the existing studiolab.world. */
export const SITE_NAV = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/courses', label: 'Courses' },
  { href: '/research', label: 'Research' },
  { href: '/submit', label: 'Submit work' },
];

export const EXTERNAL = [
  { href: 'https://www.cornell.edu/', label: 'Cornell' },
  { href: 'https://ecornell.cornell.edu/certificates/marketing/strategic-storytelling/', label: 'Storytelling Certificate' },
  { href: 'https://www.labster8.net/', label: 'labster8' },
];

export function groupedWorkspace() {
  return (['knowledge', 'visual', 'social'] as const).map((g) => ({
    group: g,
    label: GROUP_LABEL[g],
    items: WORKSPACE.filter((i) => i.group === g),
  }));
}
