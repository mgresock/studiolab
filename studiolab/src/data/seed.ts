/**
 * Prototype seed data for features whose backing tables don't exist yet.
 *
 * Everything here is shaped to match the Supabase schema in `supabase/schema.sql`,
 * so swapping to live queries is a data-source change, not a rewrite.
 * The Research Library is NOT seeded — it reads the real ingested PDF corpus.
 */

export type Role = 'admin' | 'member' | 'guest';

export type Person = { id: string; name: string; role: Role; affiliation: string; initials: string };

export const PEOPLE: Person[] = [
  { id: 'u1', name: 'Jon McKenzie',   role: 'admin',  affiliation: 'Director, StudioLab',        initials: 'JM' },
  { id: 'u2', name: 'Amara Osei',     role: 'member', affiliation: 'Beyng.Lab · PhD, Lit. Eng.',  initials: 'AO' },
  { id: 'u3', name: 'Devin Park',     role: 'member', affiliation: 'Beyng.Lab · MPS Design',      initials: 'DP' },
  { id: 'u4', name: 'Lena Fischer',   role: 'member', affiliation: 'Media Studio F24',            initials: 'LF' },
  { id: 'u5', name: 'Kofi Mensah',    role: 'guest',  affiliation: 'Health Access Connect, UG',   initials: 'KM' },
  { id: 'u6', name: 'Sofia Duarte',   role: 'guest',  affiliation: 'Good Problems, Atlanta',      initials: 'SD' },
];

export const byId = (id: string) => PEOPLE.find((p) => p.id === id)!;

// ── 2. Citations & Links Hub ──────────────────────────────────────────────────

export type Citation = {
  id: string; title: string; authors: string; year: number; venue: string;
  kind: 'book' | 'article' | 'chapter' | 'talk' | 'web' | 'report';
  url?: string; tags: string[]; note?: string; addedBy: string;
};

export const CITATIONS: Citation[] = [
  { id: 'c1', title: 'Perform or Else: From Discipline to Performance', authors: 'McKenzie, J.', year: 2001, venue: 'Routledge', kind: 'book', tags: ['performance', 'foundational'], addedBy: 'u1',
    note: 'Rehearses a general theory of performance as an onto-historical formation of power and knowledge.' },
  { id: 'c2', title: 'Transmedia Knowledge for Liberal Arts and Community Engagement', authors: 'McKenzie, J.', year: 2019, venue: 'Palgrave', kind: 'book', tags: ['transmedia', 'pedagogy', 'foundational'], addedBy: 'u1',
    note: 'The StudioLab manifesto — critical design pedagogy for community-engaged higher ed.' },
  { id: 'c3', title: 'Cosmographies of Worlding and Unworlding', authors: 'Šuvaković, M.; Nikolić, S.; McKenzie, J. (eds.)', year: 2023, venue: 'Journal of Art and Media Studies 30', kind: 'article', tags: ['worlding', 'pluriversal'], addedBy: 'u1' },
  { id: 'c4', title: 'Perform or Else? Revisiting Jon McKenzie’s Work in the Post-pandemic World', authors: 'Willis, E.; Cheng, N.Y.; Hay, C. (eds.)', year: 2022, venue: 'Performance Paradigm 17', kind: 'article', tags: ['performance', 'reception'], addedBy: 'u2' },
  { id: 'c5', title: 'Design Thinking for Social Innovation', authors: 'Brown, T.; Wyatt, J.', year: 2010, venue: 'Stanford Social Innovation Review', kind: 'article', tags: ['design-thinking', 'critique'], addedBy: 'u3',
    note: 'Read against the grain — the IDEO framing StudioLab’s critical design position pushes back on.' },
  { id: 'c6', title: 'Participatory Action Research', authors: 'Kemmis, S.; McTaggart, R.', year: 2005, venue: 'Sage Handbook of Qualitative Research', kind: 'chapter', tags: ['PAR', 'method'], addedBy: 'u2' },
  { id: 'c7', title: 'Cosmography, Storytelling, Performative Design', authors: 'McKenzie, J.', year: 2021, venue: 'Cumulus Guayaquil, UArtes', kind: 'talk', tags: ['cosmography', 'keynote'], addedBy: 'u1' },
  { id: 'c8', title: 'DesignLab & The Democratization of Digitality', authors: 'McKenzie, J.', year: 2016, venue: 'TEDx UW–Madison', kind: 'talk', url: 'https://www.labster8.net/', tags: ['digitality', 'talk'], addedBy: 'u4' },
  { id: 'c9', title: 'Philosophy as a Way of Life', authors: 'Hadot, P.', year: 1995, venue: 'Blackwell', kind: 'book', tags: ['spiritual-exercises', 'foundational'], addedBy: 'u1',
    note: 'Source of the “spiritual exercises” frame the SDX series adapts for AI interfaces.' },
  { id: 'c10', title: 'Computing Machinery and Intelligence', authors: 'Turing, A.', year: 1950, venue: 'Mind 59(236)', kind: 'article', tags: ['AI', 'turing'], addedBy: 'u3' },
  { id: 'c11', title: 'Cornell Center on the Death Penalty Worldwide', authors: 'Babcock, S. (dir.)', year: 2024, venue: 'Cornell Law School', kind: 'web', url: 'https://deathpenaltyworldwide.org/', tags: ['partner', 'legal-storytelling'], addedBy: 'u2' },
  { id: 'c12', title: 'By Any Medium Necessary', authors: '14BC Gallery', year: 2024, venue: '14BC Gallery, New York', kind: 'web', url: 'https://www.14bcgallery.org/past-exhibitions/byanymediumnecessary', tags: ['exhibition', 'PLAYforms'], addedBy: 'u1' },
];

// ── 3. Case Studies ───────────────────────────────────────────────────────────

export type CaseStudy = {
  id: string; slug: string; title: string; partner: string; year: number;
  course: string; summary: string; methods: string[]; outcomes: string[];
  status: 'complete' | 'ongoing'; team: string[];
};

export const CASE_STUDIES: CaseStudy[] = [
  { id: 'cs1', slug: 'death-penalty-worldwide', title: 'Legal Storytelling for Capital Defense', partner: 'Cornell Center on the Death Penalty Worldwide', year: 2023, course: 'Design Thinking, Media, Community S23', status: 'complete', team: ['u1', 'u2'],
    summary: 'Student teams worked with law students to develop new forms of advocacy that expose human rights violations in capital cases, translating legal research into transmedia narrative.',
    methods: ['Participatory-action research', 'Legal storytelling', 'Stakeholder mapping'],
    outcomes: ['Advocacy microsite', 'Illustrated case briefs', 'Presentation to clinic faculty'] },
  { id: 'cs2', slug: 'health-access-connect', title: 'Donor Narrative Redesign', partner: 'Health Access Connect, Uganda', year: 2022, course: 'Human-Centered Design & Engaged Media F22', status: 'complete', team: ['u3', 'u5'],
    summary: 'Refined the organisation’s narrative, website, and donor pitch through iterative co-design with staff in Kampala across a 14-week semester.',
    methods: ['Co-design workshops', 'Narrative audit', 'Remote stakeholder interviews'],
    outcomes: ['Rewritten donor pitch', 'Website IA overhaul', 'Story bank of 12 field narratives'] },
  { id: 'cs3', slug: 'good-problems-atlanta', title: 'Communication Challenge Sprint', partner: 'Good Problems Innovation, Atlanta', year: 2024, course: 'Design, Media, Community S24', status: 'complete', team: ['u4', 'u6'],
    summary: 'A rapid design sprint tackling communication and design challenges for organisations trying to engage more meaningfully with the populations they serve.',
    methods: ['Design sprint', 'Critical design critique', 'Diagrammatic storytelling'],
    outcomes: ['Three campaign concepts', 'Message architecture', 'Facilitation playbook'] },
  { id: 'cs4', slug: 'anti-doom-scroller', title: 'Anti-Doom Scroller', partner: 'Beyng.Lab internal', year: 2025, course: 'Metanoia Playground', status: 'ongoing', team: ['u1', 'u2', 'u3'],
    summary: 'A three-part design investigation into attention, affect, and interface rhythm — prototyping AI reading surfaces that interrupt compulsive scrolling rather than reward it.',
    methods: ['Spiritual design exercises', 'Interface prototyping', 'Phenomenological analysis'],
    outcomes: ['Three published konsults', 'Working prototype', 'Ongoing seminar thread'] },
  { id: 'cs5', slug: 'zines-memes-pard', title: 'Zines, Memes, PAR&D', partner: 'PLAYforms workshop', year: 2024, course: 'PLAYforms S24', status: 'complete', team: ['u4'],
    summary: 'Workshop series translating participatory-action research findings into zine and meme formats for circulation beyond the academy.',
    methods: ['Zine production', 'Meme literacy', 'Participatory workshops'],
    outcomes: ['28 student zines', 'Gallery exhibition', 'Distribution at 14BC'] },
  { id: 'cs6', slug: 'comics-posters-pard', title: 'Comics, Posters, PAR&D', partner: 'PLAYforms workshop', year: 2025, course: 'PLAYforms F25', status: 'ongoing', team: ['u3', 'u4'],
    summary: 'Extending the PLAYforms method into sequential art and poster design as vehicles for research communication.',
    methods: ['Sequential art', 'Poster design', 'Critical design'],
    outcomes: ['In progress'] },
];

// ── 8. Question Wall ──────────────────────────────────────────────────────────

export type Question = {
  id: string; author: string; body: string; createdAt: string;
  tags: string[]; votes: number; answered: boolean; replies: Reply[];
  openToPublic: boolean;
};
export type Reply = { id: string; author: string; body: string; createdAt: string };

const t = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

export const QUESTIONS: Question[] = [
  { id: 'q1', author: 'u3', createdAt: t(3), votes: 9, answered: true, openToPublic: true, tags: ['method', 'PAR'],
    body: 'When a partner organisation disagrees with what the research surfaces, whose account goes in the final artifact? PAR says co-ownership, but co-ownership of a contradiction is not obvious.',
    replies: [
      { id: 'r1', author: 'u1', createdAt: t(2), body: 'You hold the contradiction in the artifact rather than resolving it. The disagreement is data about the situation, not noise to clean up. Show both accounts and mark the seam.' },
      { id: 'r2', author: 'u2', createdAt: t(1), body: 'We did this on the Kampala project — a two-column spread, staff account and student account side by side. Reviewers said it was the most credible page in the report.' },
    ] },
  { id: 'q2', author: 'u4', createdAt: t(9), votes: 6, answered: false, openToPublic: true, tags: ['glossary', 'transmedia'],
    body: 'Is "transmedia knowledge" distinct from plain multimodal communication, or is it the same practice with a stronger theoretical frame? I keep collapsing them in my writing.',
    replies: [
      { id: 'r3', author: 'u2', createdAt: t(7), body: 'Distinct. Multimodal describes the output; transmedia knowledge describes a claim about where knowledge lives — distributed across forms, not translated between them.' },
    ] },
  { id: 'q3', author: 'u5', createdAt: t(26), votes: 4, answered: false, openToPublic: true, tags: ['partners', 'logistics'],
    body: 'For partners outside the US — what is the realistic time commitment per week during a semester collaboration? Want to set expectations with my team before committing.',
    replies: [] },
  { id: 'q4', author: 'u2', createdAt: t(50), votes: 12, answered: true, openToPublic: false, tags: ['AI', 'SDX'],
    body: 'The SDX konsults treat AI interfaces as sites of spiritual exercise in Hadot’s sense. What stops that from being a category error — is a chat interface really a askesis?',
    replies: [
      { id: 'r4', author: 'u1', createdAt: t(48), body: 'The wager is that repeated interaction under constraint shapes attention, which is Hadot’s minimum condition. Whether it rises to askesis is exactly what the series is testing, not assuming.' },
    ] },
  { id: 'q5', author: 'u6', createdAt: t(72), votes: 3, answered: false, openToPublic: true, tags: ['access'],
    body: 'Can outside collaborators see the Research Library, or is that Cornell-only? Asking before I point my team at it.',
    replies: [] },
];

// ── 9. Announcements ──────────────────────────────────────────────────────────

export type Announcement = {
  id: string; title: string; body: string; author: string; createdAt: string;
  pinned: boolean; category: 'deadline' | 'release' | 'event' | 'admin';
};

export const ANNOUNCEMENTS: Announcement[] = [
  { id: 'a1', title: 'AI Reports Vol. II now published', category: 'release', author: 'u1', createdAt: t(20), pinned: true,
    body: 'From Quixotics to Angelology is available in the Research Library. It addresses the rise of Guilt Gate Complexes, Sacred Passing, and Generalized Turing Testing. Full text is indexed and searchable.' },
  { id: 'a2', title: 'Writing Seminar S26 enrolment opens Monday', category: 'deadline', author: 'u1', createdAt: t(44), pinned: true,
    body: 'Enrolment for the Spring 2026 Writing Seminar opens Monday at 9:00. Cap is 18. Priority goes to students who completed a PLAYforms workshop.' },
  { id: 'a3', title: 'Beyng.Lab reading group — Hadot, weeks 1–3', category: 'event', author: 'u2', createdAt: t(68), pinned: false,
    body: 'We are reading Philosophy as a Way of Life alongside konsults 16 and 23. Thursdays 4pm, Goldwin Smith. Open to guests — reply on the Question Wall for the room code.' },
  { id: 'a4', title: 'Archive migration in progress', category: 'admin', author: 'u1', createdAt: t(120), pinned: false,
    body: 'Course material currently hosted on blogs.cornell.edu is being consolidated into the Project Archive. Expect gaps in 2020–2022 material for the next few weeks.' },
];

// ── 10. Community feed + events ───────────────────────────────────────────────

export type Activity = {
  id: string; actor: string; verb: string; target: string; href: string; at: string;
  kind: 'question' | 'library' | 'case-study' | 'glossary' | 'board' | 'citation';
};

export const ACTIVITY: Activity[] = [
  { id: 'f1', actor: 'u3', verb: 'asked', target: 'Whose account goes in the final artifact?', href: '/questions#q1', at: t(3), kind: 'question' },
  { id: 'f2', actor: 'u1', verb: 'published', target: 'From Quixotics to Angelology', href: '/library/from-quixotics-to-angelology', at: t(20), kind: 'library' },
  { id: 'f3', actor: 'u2', verb: 'defined', target: 'Transmedia knowledge', href: '/glossary#g1', at: t(26), kind: 'glossary' },
  { id: 'f4', actor: 'u4', verb: 'added a citation', target: 'DesignLab & The Democratization of Digitality', href: '/citations#c8', at: t(33), kind: 'citation' },
  { id: 'f5', actor: 'u3', verb: 'updated the board', target: 'Attention & Interface Rhythm', href: '/board', at: t(40), kind: 'board' },
  { id: 'f6', actor: 'u6', verb: 'commented on', target: 'Communication Challenge Sprint', href: '/case-studies#cs3', at: t(52), kind: 'case-study' },
  { id: 'f7', actor: 'u5', verb: 'joined as a guest collaborator', target: 'Health Access Connect', href: '/case-studies#cs2', at: t(70), kind: 'case-study' },
];

export type EventItem = {
  id: string; title: string; date: string; location: string; kind: 'workshop' | 'seminar' | 'exhibition' | 'deadline';
  description: string; rsvps: number; open: boolean;
};

const future = (d: number) => new Date(Date.now() + d * 86400_000).toISOString();

export const EVENTS: EventItem[] = [
  { id: 'e1', title: 'PLAYforms: Comics & Posters Workshop', date: future(4), location: 'Goldwin Smith 132', kind: 'workshop', rsvps: 14, open: true,
    description: 'Hands-on session translating research findings into sequential art. Materials provided. No drawing experience required.' },
  { id: 'e2', title: 'Beyng.Lab Reading Group — Hadot', date: future(6), location: 'Goldwin Smith 264 · hybrid', kind: 'seminar', rsvps: 9, open: true,
    description: 'Philosophy as a Way of Life, chapters 4–6, read against konsults 16 and 23.' },
  { id: 'e3', title: 'Writing Seminar S26 — enrolment closes', date: future(11), location: 'Online', kind: 'deadline', rsvps: 0, open: false,
    description: 'Final day to enrol. Cap 18 students.' },
  { id: 'e4', title: 'By Any Medium Necessary — closing', date: future(19), location: '14BC Gallery, New York', kind: 'exhibition', rsvps: 22, open: true,
    description: 'Closing reception for the PLAYforms exhibition on New York’s Lower East Side.' },
];

// ── 11. Funding & Opportunities ───────────────────────────────────────────────

export type Opportunity = {
  id: string; title: string; org: string; kind: 'grant' | 'fellowship' | 'internship' | 'competition' | 'residency';
  amount: string; deadline: string; eligibility: string; url?: string; description: string;
};

export const OPPORTUNITIES: Opportunity[] = [
  { id: 'o1', title: 'Engaged Cornell Community Research Grant', org: 'Cornell Office of Engagement', kind: 'grant', amount: 'Up to $10,000', deadline: future(23),
    eligibility: 'Undergraduate and graduate students with a community partner', description: 'Supports student-led research conducted in partnership with community organisations. Strong fit for PAR&D projects with an existing partner.' },
  { id: 'o2', title: 'Mellon Public Humanities Fellowship', org: 'Society for the Humanities', kind: 'fellowship', amount: '$6,000 stipend', deadline: future(38),
    eligibility: 'Graduate students in the humanities', description: 'Semester fellowship for projects bringing humanities research to public audiences. Transmedia and exhibition work explicitly welcomed.' },
  { id: 'o3', title: 'Design for Social Impact Summer Internship', org: 'Good Problems Innovation', kind: 'internship', amount: 'Paid — $22/hr', deadline: future(9),
    eligibility: 'Rising juniors and seniors', description: 'Ten-week placement in Atlanta working on communication challenges for nonprofit clients. Prior StudioLab collaborators have placed here.' },
  { id: 'o4', title: 'Transmedia Storytelling Prize', org: 'Performance Paradigm', kind: 'competition', amount: '$2,500 + publication', deadline: future(52),
    eligibility: 'Open — students and early-career researchers', description: 'For a completed transmedia project accompanied by a critical reflection of 3,000–5,000 words.' },
  { id: 'o5', title: '14BC Gallery Winter Residency', org: '14BC Gallery, New York', kind: 'residency', amount: 'Studio + $1,500 materials', deadline: future(16),
    eligibility: 'Artists and researchers, any career stage', description: 'Four-week residency on the Lower East Side culminating in a public showing.' },
  { id: 'o6', title: 'NEH Digital Humanities Advancement Grant', org: 'National Endowment for the Humanities', kind: 'grant', amount: '$50,000–$350,000', deadline: future(71),
    eligibility: 'Institutional applicants (faculty PI required)', description: 'Supports experimental digital humanities projects at multiple stages of development.' },
];

// ── 12. Project Archive ───────────────────────────────────────────────────────

export type ArchiveProject = {
  id: string; title: string; year: number; kind: 'course' | 'workshop' | 'exhibition' | 'publication';
  lab: 'StudioLab' | 'Beyng.Lab'; description: string; artifacts: number; externalUrl?: string;
};

export const ARCHIVE: ArchiveProject[] = [
  { id: 'p1', title: 'Media Studio F24', year: 2024, kind: 'course', lab: 'StudioLab', artifacts: 34,
    description: 'Human-centered design and engaged media, fall 2024 cohort.' },
  { id: 'p2', title: 'Design, Media, Community S24', year: 2024, kind: 'course', lab: 'StudioLab', artifacts: 28,
    externalUrl: 'https://blogs.cornell.edu/designmediacommunityspring24/',
    description: 'Spring 2024 studio. Material currently still hosted on blogs.cornell.edu.' },
  { id: 'p3', title: 'By Any Medium Necessary', year: 2024, kind: 'exhibition', lab: 'StudioLab', artifacts: 41,
    externalUrl: 'https://www.14bcgallery.org/past-exhibitions/byanymediumnecessary',
    description: 'Group exhibition at 14BC Gallery, New York.' },
  { id: 'p4', title: 'Zines, Memes, PAR&D', year: 2024, kind: 'workshop', lab: 'StudioLab', artifacts: 28,
    description: 'PLAYforms workshop translating research into zine and meme formats.' },
  { id: 'p5', title: 'Artificial Intelligence Reports I–II', year: 2026, kind: 'publication', lab: 'Beyng.Lab', artifacts: 2,
    description: 'Two-volume report series on spiritual design exercises and AI interfaces.' },
  { id: 'p6', title: 'AI UX Konsults', year: 2025, kind: 'publication', lab: 'Beyng.Lab', artifacts: 28,
    description: 'Twenty-eight numbered konsults on AI, attention, and philosophical practice.' },
  { id: 'p7', title: 'Stories Beyond Words S19', year: 2019, kind: 'course', lab: 'StudioLab', artifacts: 19,
    externalUrl: 'https://storiesbeyondwords.org/',
    description: 'Spring 2019 studio, archived at its own domain.' },
  { id: 'p8', title: 'Design Thinking & Engaged Media F21', year: 2021, kind: 'course', lab: 'StudioLab', artifacts: 22,
    externalUrl: 'https://blogs.cornell.edu/designthinkingcommunityfall21/',
    description: 'Fall 2021 studio.' },
];

// ── 5/6/7. Board, Concept Map, Timeline ───────────────────────────────────────

export type BoardNote = {
  id: string; text: string; author: string; color: 'yellow' | 'blue' | 'green' | 'pink';
  x: number; y: number; cluster?: string;
};

export const BOARD_NOTES: BoardNote[] = [
  { id: 'n1', text: 'Scrolling is a rhythm before it is a behaviour', author: 'u1', color: 'yellow', x: 60,  y: 40,  cluster: 'attention' },
  { id: 'n2', text: 'What would an interface that refuses you feel like?', author: 'u2', color: 'blue',   x: 320, y: 30,  cluster: 'attention' },
  { id: 'n3', text: 'Hadot: exercises, not arguments', author: 'u1', color: 'green',  x: 600, y: 70,  cluster: 'philosophy' },
  { id: 'n4', text: 'Friction ≠ bad UX when the goal is attention', author: 'u3', color: 'yellow', x: 100, y: 190, cluster: 'attention' },
  { id: 'n5', text: 'Konsult format = dialogue, not paper', author: 'u2', color: 'pink',   x: 380, y: 210, cluster: 'form' },
  { id: 'n6', text: 'Who is the "you" the model addresses?', author: 'u4', color: 'blue',   x: 660, y: 230, cluster: 'philosophy' },
  { id: 'n7', text: 'Test: can a reader stop mid-konsult and return?', author: 'u3', color: 'green',  x: 180, y: 330, cluster: 'form' },
  { id: 'n8', text: 'Doom scroll as inverted spiritual exercise', author: 'u1', color: 'pink',   x: 520, y: 350, cluster: 'attention' },
];

export type ConceptNode = {
  id: string; label: string; stage: 0 | 1 | 2 | 3; kind: 'root' | 'branch' | 'leaf' | 'dead';
  note: string;
};
export type ConceptEdge = { from: string; to: string; label?: string };

export const CONCEPT_NODES: ConceptNode[] = [
  { id: 'k0', label: 'Performance paradigm', stage: 0, kind: 'root', note: 'Perform or Else (2001) — performance as onto-historical formation.' },
  { id: 'k1', label: 'Transmedia knowledge', stage: 1, kind: 'branch', note: 'Knowledge distributed across forms rather than translated between them.' },
  { id: 'k2', label: 'PAR&D', stage: 1, kind: 'branch', note: 'Participatory-action research fused with critical design.' },
  { id: 'k3', label: 'Strategic storytelling', stage: 2, kind: 'branch', note: 'Argument + narrative aimed at a specific stakeholder call-to-action.' },
  { id: 'k4', label: 'Cosmography / worlding', stage: 2, kind: 'branch', note: 'Shared dreaming; processes of worlding and unworlding.' },
  { id: 'k5', label: 'Spiritual design exercises', stage: 3, kind: 'leaf', note: 'Hadot’s askesis adapted to AI interface practice.' },
  { id: 'k6', label: 'Generalized Turing testing', stage: 3, kind: 'leaf', note: 'From AIR Vol. II — testing as a generalised social condition.' },
  { id: 'k7', label: 'Design thinking (IDEO)', stage: 1, kind: 'dead', note: 'Explicitly departed from — retained as the position critical design argues against.' },
  { id: 'k8', label: 'Anti-doom scroller', stage: 3, kind: 'leaf', note: 'Interface prototype emerging from the attention thread.' },
];

export const CONCEPT_EDGES: ConceptEdge[] = [
  { from: 'k0', to: 'k1' }, { from: 'k0', to: 'k2' },
  { from: 'k2', to: 'k7', label: 'departs from' },
  { from: 'k1', to: 'k3' }, { from: 'k1', to: 'k4' },
  { from: 'k4', to: 'k5' }, { from: 'k3', to: 'k6' },
  { from: 'k5', to: 'k8' }, { from: 'k5', to: 'k6', label: 'informs' },
];

export type TimelineEntry = {
  id: string; date: string; title: string; kind: 'decision' | 'iteration' | 'milestone' | 'resource' | 'blocker';
  body: string; author: string; attachments: { label: string; href: string }[];
};

export const TIMELINE: TimelineEntry[] = [
  { id: 't1', date: '2025-09-08', kind: 'milestone', author: 'u1', title: 'Konsult series begins',
    body: 'First SDX konsult drafted. Format decided as dialogue rather than paper — the reader is addressed, not informed.',
    attachments: [{ label: 'Non-Design at Scale (PDF)', href: '/library/non-design-at-scale' }] },
  { id: 't2', date: '2025-10-02', kind: 'decision', author: 'u1', title: 'Hadot as the organising frame',
    body: 'Chose spiritual exercises over "prompt engineering" as the frame. Consequence: each konsult must be practicable, not just readable.',
    attachments: [{ label: 'Philosophy as a Way of Life', href: '/citations#c9' }] },
  { id: 't3', date: '2025-11-14', kind: 'iteration', author: 'u2', title: 'Anti-Doom Scroller, first pass',
    body: 'Three-part investigation split from a single overlong draft. Attention thread separates cleanly from the philosophy thread.',
    attachments: [{ label: 'Anti-Doom Scroller 1–3', href: '/library?q=Anti-Doom+Scroller' }] },
  { id: 't4', date: '2025-12-19', kind: 'blocker', author: 'u3', title: 'Konsults are not discoverable',
    body: 'Twenty-plus PDFs behind a flat list of links. No search, no cross-referencing, no way in for a newcomer. This is what the platform rebuild has to solve.',
    attachments: [] },
  { id: 't5', date: '2026-01-22', kind: 'iteration', author: 'u1', title: 'Konsults 18–27 published',
    body: 'Second batch completed, extending into genealogy and polyethics. Series now spans 28 documents.',
    attachments: [{ label: 'Genealogy of AI', href: '/library/genealogy-of-ai' }] },
  { id: 't6', date: '2026-03-05', kind: 'milestone', author: 'u1', title: 'AI Reports I & II released',
    body: 'Two volumes consolidating the konsult material into report form for external circulation.',
    attachments: [{ label: 'AIR Vol. I', href: '/library/from-holy-ghost-to-pharmakon' }, { label: 'AIR Vol. II', href: '/library/from-quixotics-to-angelology' }] },
  { id: 't7', date: '2026-07-28', kind: 'decision', author: 'u1', title: 'Platform rebuild scoped',
    body: 'Twelve workspace features specified. Full-text search over the konsult corpus is the first thing to prove — everything else depends on the material being findable.',
    attachments: [{ label: 'Research Library', href: '/library' }] },
];

// ── 4. Glossary ───────────────────────────────────────────────────────────────

export type GlossaryTerm = {
  id: string; term: string; short: string; body: string;
  related: string[]; author: string; updatedAt: string; lab: 'StudioLab' | 'Beyng.Lab';
};

export const GLOSSARY: GlossaryTerm[] = [
  { id: 'g1', term: 'Transmedia knowledge', lab: 'StudioLab', author: 'u1', updatedAt: t(26), related: ['Strategic storytelling', 'PAR&D'],
    short: 'Knowledge shared across different media forms and platforms.',
    body: 'Knowledge that lives distributed across media forms rather than being authored in one and translated into others. The claim is epistemic, not merely presentational: a zine, a data visualisation, and a legal brief carrying the same finding are not three renderings of one knowledge but constituents of it.' },
  { id: 'g2', term: 'PAR&D', lab: 'StudioLab', author: 'u1', updatedAt: t(48), related: ['Critical design', 'Transmedia knowledge'],
    short: 'Participatory-action research and design.',
    body: 'StudioLab’s supplement to conventional R&D. Combines participatory-action research — collaboration of partners, sharing of knowledges, transformational action — with critical design, which brings historical and structural perspective to human-centered design practice.' },
  { id: 'g3', term: 'Strategic storytelling', lab: 'StudioLab', author: 'u1', updatedAt: t(60), related: ['Transmedia knowledge'],
    short: 'Targeted calls-to-action combining argument and narrative.',
    body: 'Storytelling aimed at a specific stakeholder with a specific action in view, using a rhetorical combination of argument and narrative. Takes different forms depending on context: civic, data, legal, diagrammatic, recursive, holistic, and storytelling up.' },
  { id: 'g4', term: 'Spiritual design exercise (SDX)', lab: 'Beyng.Lab', author: 'u2', updatedAt: t(30), related: ['Konsult', 'Askesis'],
    short: 'A practicable exercise structuring attention in AI interaction.',
    body: 'Adapted from Pierre Hadot’s account of ancient philosophy as a way of life. An SDX is not an argument to be agreed with but a practice to be performed, structuring the user’s attention across repeated interaction with an AI interface.' },
  { id: 'g5', term: 'Konsult', lab: 'Beyng.Lab', author: 'u1', updatedAt: t(36), related: ['Spiritual design exercise (SDX)'],
    short: 'The dialogue-form document type of the AI UX series.',
    body: 'A numbered document in the AI UX series, written as dialogue rather than as paper. The reader is addressed rather than informed. Twenty-eight exist to date.' },
  { id: 'g6', term: 'Cosmography', lab: 'StudioLab', author: 'u1', updatedAt: t(90), related: ['Worlding'],
    short: 'The practice of shared dreaming and world-making.',
    body: 'StudioLab’s third mission — enhancing shared dreaming and the creation of multiple processes of worlding and unworlding. "Becoming cosmographer" names the corresponding capacity.' },
  { id: 'g7', term: 'Worlding / unworlding', lab: 'StudioLab', author: 'u2', updatedAt: t(96), related: ['Cosmography'],
    short: 'Processes by which worlds are made and unmade.',
    body: 'Paired processes examined across the Cosmographies collection. Unworlding is not destruction but the withdrawal of the conditions that held a world coherent.' },
  { id: 'g8', term: 'Generalized Turing testing', lab: 'Beyng.Lab', author: 'u1', updatedAt: t(20), related: ['Konsult'],
    short: 'Testing as a generalised social condition rather than an experiment.',
    body: 'From AI Reports Vol. II. Names the condition in which participants continuously assess one another’s authenticity, extending Turing’s imitation game from laboratory setup to ambient social form.' },
];
