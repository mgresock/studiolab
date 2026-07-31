import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, MessagesSquare, Network, CalendarDays } from 'lucide-react';
import { groupedWorkspace } from '@/lib/nav';
import { CORPUS_STATS } from '@/lib/search';
import { QUESTIONS, EVENTS, ACTIVITY, byId } from '@/data/seed';
import { Card, Badge, LinkButton, Avatar } from '@/components/ui';
import { HeroSearch } from '@/components/hero-search';
import { relativeTime, formatDate } from '@/lib/utils';

/**
 * Homepage mirrors the section order of the live studiolab.world (Hestia Pro):
 *   page-header (blackboard hero) -> hestia-features ("studio, lab, world" + missions)
 *   -> hestia-about (image band) -> hestia-testimonials -> hestia-subscribe
 *   ("support our partners" + storytelling marquee) -> hestia-team ("our research")
 * The workspace grid is the one addition, placed after the partner band.
 * Copy is taken verbatim from the live site, including its typos.
 */

const MISSIONS = [
  { title: 'becoming maker', body: 'Our first mission is to democratize digitality, making media, just as 19th-c educators sought to democratize literacy.' },
  { title: 'becoming builder', body: 'Our second mission is to democratize design, the building of collaborative platforms for creating and sharing ideas and passions.' },
  { title: 'becoming cosmographer', body: 'StudioLab’s third mission is to enhance shared dreaming and the creation of multiple processes of worlding and unworlding.' },
];

const TESTIMONIALS = [
  { q: 'McKenzie and his students were committed and enthusiastic partners who helped our law students explore new forms of advocacy to expose human rights violations.', n: 'Sandra Babcock', o: 'Cornell Center on the Death Penalty Worldwide' },
  { q: 'The StudioLab team brings fresh energy and a fresh approach to tackle communication and design challenges for organizations that are trying to engage more meaningfully with the populations they serve.', n: 'Georgia Patera', o: 'Good Problems Innovation, Atlanta' },
  { q: 'We have benefited so much from StudioLab’s model of design thinking and stakeholder engagement! Student groups have helped us to refine our narrative, our website, and our pitch to donors and partners.', n: 'Kevin Gibbons', o: 'Health Access Connect, Uganda' },
  { q: 'I completed the Strategic Storytelling certificate program in June 2025. It was a great opportunity to think strategically about how to best reach our various stakeholder groups with transmedia knowledge.', n: 'Katinka Friis', o: 'Head of Communication & Public Diplomacy, Consulate General of Denmark in New York' },
];

const STORYTELLING = [
  'strategic storytelling', 'legal storytelling', 'civic storytelling',
  'diagrammatic storytelling', 'data storytelling', 'storytelling up',
  'recursive storytelling', 'holistic storytelling',
];

const RESEARCH = [
  { t: 'From Holy Ghost to Pharmakon', v: 'Artificial Intelligence Reports, Vol I, StudioLab, 2026', b: 'AI UX Reports focus on Spiritual Design Exercises emergent alongside new AI conductors, interfaces, and functionalities.' },
  { t: 'From Quixotics to Angelology', v: 'Artificial Intelligence Reports, II StudioLab, 2026', b: 'Artificial Intelligence Reports address the rise of Guilt Gate Complexes, Sacred Passing, and Generalized Turing Testing.' },
  { t: 'Perform or Else: From Discipline to Performance', v: '25th Anniversary Edition, forthcoming Fall 2026', b: 'Updated version features a new Preface and Sequel, and Interview and User’s Guide by labor scholar Tim Edkins.' },
  { t: 'Perform Design Act: Performance Design Provocations', v: 'D. Hannah, J. McKenzie, O. Harsløv, Routledge, 2026', b: 'Celebrating two decades of research, Rachel Hann’s concept of fourth-order performance design gathers its scope and scale.' },
  { t: 'Transmedia Knowledge for Liberal Arts and Community Engagement', v: 'Palgrave, 2019', b: 'Sets forth a critical design pedagogy for community-engaged higher education based on transmedia knowledge production.' },
  { t: 'Cosmographies of Worlding and Unworlding', v: 'Journal of Art and Media Studies 30: 2023', b: 'Essays and artists’ projects probing contemporary practices of worlding and unworlding, pluriversal design, and AI.' },
];

export default function Home() {
  const groups = groupedWorkspace();
  const openQuestions = QUESTIONS.filter((q) => !q.answered).length;

  return (
    <>
      {/* ── page-header: full-bleed blackboard hero, centred, single line ── */}
      <section className="relative isolate flex min-h-[68vh] items-center justify-center overflow-hidden">
        <Image
          src="/site/blackboard-plain2.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover"
        />
        {/* Hestia's .header-filter — a scrim so the title holds contrast over texture. */}
        <div className="absolute inset-0 -z-10 bg-black/55" aria-hidden="true" />

        <div className="mx-auto w-full max-w-3xl px-4 py-24 text-center animate-fade-up">
          <h1 className="font-display text-[2.75rem] text-white sm:text-6xl">
            dream, design, share
          </h1>

          {/* Centred search is the primary action — glass over imagery is where
              the material actually earns its place. */}
          <div className="mt-10">
            <HeroSearch />
          </div>
        </div>
      </section>

      {/* ── hestia-features: centred title, intro, three missions ── */}
      <section className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 sm:py-20">
        <h2 className="font-display text-3xl sm:text-4xl">studio, lab, world</h2>
        <p className="mx-auto mt-5 max-w-3xl text-[15px] leading-relaxed text-fg-muted">
          StudioLab’s mix of performance, media, and design emerged in the 1990s and connects
          designers, communities, and researchers working across distant fields and worlds.
        </p>

        <div className="mt-12 grid gap-9 sm:grid-cols-3">
          {MISSIONS.map((m, i) => (
            <div key={m.title}>
              <p className="font-mono text-xs text-accent-text">0{i + 1}</p>
              <h3 className="mt-2 font-display text-2xl">{m.title}</h3>
              <p className="mt-2.5 text-[14px] leading-relaxed text-fg-muted">{m.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── hestia-about: image band ── */}
      <section className="relative isolate overflow-hidden border-y border-border">
        <Image
          src="/site/cropped-backpack-scaled-1.jpeg"
          alt=""
          fill
          sizes="100vw"
          className="-z-10 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-black/60" aria-hidden="true" />
        <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
          <p className="font-display text-xl leading-relaxed text-white sm:text-2xl">
            StudioLab courses, workshops, and collaborations draw on research in cultural,
            technological, and organizational performance conducted at New York University,
            University of the Arts, Dartmouth College, the University of Wisconsin–Madison,
            and now Cornell University.
          </p>
        </div>
      </section>

      {/* ── hestia-testimonials ── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="font-display text-3xl sm:text-4xl">what our collaborators say</h2>
          <p className="mt-4 text-[15px] leading-relaxed text-fg-muted">
            We help non-profits, schools, and communication professionals working to make a
            difference in the world.
          </p>
        </div>

        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TESTIMONIALS.map((t) => (
            <li key={t.n}>
              <Card className="flex h-full flex-col p-5">
                <blockquote className="flex-1 font-display text-[16px] leading-snug">
                  “{t.q}”
                </blockquote>
                <footer className="mt-4 border-t border-border pt-3">
                  <p className="text-sm font-bold">{t.n}</p>
                  <p className="eyebrow mt-1 leading-snug">{t.o}</p>
                </footer>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      {/* ── hestia-subscribe: support our partners + storytelling marquee ── */}
      <section className="relative isolate overflow-hidden">
        <Image
          src="/site/HAC-motorcycle.jpg"
          alt=""
          fill
          sizes="100vw"
          className="-z-10 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-black/70" aria-hidden="true" />
        <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
          <h2 className="font-display text-3xl text-white sm:text-4xl">support our partners</h2>
          <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-white/80">
            Small organizations face an array of opportunities and challenges, situations where
            resources and creativity become critical.
          </p>

          <p className="mx-auto mt-8 max-w-3xl font-display text-lg leading-relaxed text-white/90">
            …{' '}
            {STORYTELLING.map((s, i) => (
              <span key={s}>
                <span className="text-accent">{s}</span>
                {i < STORYTELLING.length - 1 ? ', ' : ' '}
              </span>
            ))}
            …
          </p>

          <div className="mt-9">
            <LinkButton href="/questions">WHAT’S YOUR STORY?</LinkButton>
          </div>
        </div>
      </section>

      {/* ── the workspace (new) ── */}
      <section className="border-b border-border bg-bg-sunken">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="mx-auto mb-4 max-w-2xl text-center">
            <h2 className="font-display text-3xl sm:text-4xl">the workspace</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-fg-muted">
              Research, mapping, and community tools — open to students, partners, and the public.
            </p>
          </div>

          <div className="mx-auto mb-10 grid max-w-3xl grid-cols-2 gap-6 text-center sm:grid-cols-4">
            {[
              { n: CORPUS_STATS.docs.toString(), l: 'documents indexed' },
              { n: CORPUS_STATS.words.toLocaleString(), l: 'words searchable' },
              { n: openQuestions.toString(), l: 'open questions' },
              { n: EVENTS.filter((e) => e.open).length.toString(), l: 'upcoming events' },
            ].map((s) => (
              <div key={s.l}>
                <p className="font-display text-3xl font-bold text-accent">{s.n}</p>
                <p className="mt-1 text-[12.5px] text-fg-muted">{s.l}</p>
              </div>
            ))}
          </div>

          <div className="space-y-8">
            {groups.map((g) => (
              <div key={g.group}>
                <h3 className="eyebrow mb-3">{g.label}</h3>
                <ul className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {g.items.map((item) => (
                    <li key={item.href}>
                      <Link href={item.href} className="group block h-full">
                        <Card interactive className="h-full p-4 group-">
                          <p className="font-display text-lg font-bold">{item.label}</p>
                          <p className="mt-1.5 text-[13px] leading-snug text-fg-muted">{item.blurb}</p>
                        </Card>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── live surfaces ── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-3">
          <div>
            <div className="mb-4 flex items-center gap-2">
              <MessagesSquare size={16} className="text-accent-text" aria-hidden="true" />
              <h2 className="font-display text-xl">Question Wall</h2>
            </div>
            <ul className="space-y-3">
              {QUESTIONS.slice(0, 3).map((q) => (
                <li key={q.id}>
                  <Link href="/questions">
                    <Card interactive className="p-3.5 ">
                      <p className="line-clamp-3 text-[13.5px] leading-snug">{q.body}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-fg-subtle">
                        <Avatar initials={byId(q.author).initials} className="h-5 w-5 text-[9px]" />
                        {byId(q.author).name} · {relativeTime(q.createdAt)}
                        {q.answered && <Badge tone="success">answered</Badge>}
                      </div>
                    </Card>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="mb-4 flex items-center gap-2">
              <Network size={16} className="text-accent-text" aria-hidden="true" />
              <h2 className="font-display text-xl">Recent activity</h2>
            </div>
            <ul className="space-y-2.5">
              {ACTIVITY.slice(0, 6).map((a) => (
                <li key={a.id} className="text-[13px] leading-snug">
                  <Link href={a.href} className="group flex gap-2.5">
                    <Avatar initials={byId(a.actor).initials} className="h-6 w-6 text-[9px]" />
                    <span className="text-fg-muted">
                      <span className="font-bold text-fg">{byId(a.actor).name}</span> {a.verb}{' '}
                      <span className="text-fg group-hover:underline">{a.target}</span>
                      <span className="block text-[11px] text-fg-subtle">{relativeTime(a.at)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="mb-4 flex items-center gap-2">
              <CalendarDays size={16} className="text-accent-text" aria-hidden="true" />
              <h2 className="font-display text-xl">Upcoming</h2>
            </div>
            <ul className="space-y-3">
              {EVENTS.slice(0, 3).map((e) => (
                <li key={e.id}>
                  <Link href="/community">
                    <Card interactive className="p-3.5 ">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-accent-text">
                        {formatDate(e.date)}
                      </p>
                      <p className="mt-1 text-sm font-bold leading-snug">{e.title}</p>
                      <p className="mt-0.5 text-[12px] text-fg-subtle">{e.location}</p>
                    </Card>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── hestia-team: our research ── */}
      <section className="border-t border-border bg-bg-sunken">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="font-display text-3xl sm:text-4xl">our research</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-fg-muted">
              Alongside courses, workshops, and consultations, StudioLab generates practice-based
              theory and experimental performance design across a wide range of scholarly and
              artistic platforms, including journals, presentations, books, and exhibitions.
            </p>
          </div>

          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {RESEARCH.map((r) => (
              <li key={r.t + r.v}>
                <Card interactive className="h-full p-5 ">
                  <h3 className="font-display text-lg font-bold leading-snug">{r.t}</h3>
                  <p className="eyebrow mt-1.5 leading-snug">{r.v}</p>
                  <p className="mt-3 text-[13.5px] leading-relaxed text-fg-muted">{r.b}</p>
                </Card>
              </li>
            ))}
          </ul>

          <div className="mt-8 text-center">
            <LinkButton href="/research" variant="secondary" size="sm">
              All research <ArrowRight size={14} />
            </LinkButton>
          </div>
        </div>
      </section>

      {/* ── venues + director ── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <Card className="p-5">
            <h2 className="font-display text-xl">14BC Gallery</h2>
            <p className="eyebrow mt-1">626 E 14 St, New York</p>
            <p className="mt-2.5 text-[13.5px] leading-relaxed text-fg-muted">
              Features artists, researchers, and groups near and far, connecting people and
              platforms across generations and continents.
            </p>
          </Card>
          <Card className="p-5">
            <h2 className="font-display text-xl">labster8</h2>
            <p className="eyebrow mt-1">labster8.net</p>
            <p className="mt-2.5 text-[13.5px] leading-relaxed text-fg-muted">
              Personal website with dashboard of projects stretching back before the dot.com era,
              including video essays, books and articles, recorded talks and interviews.
            </p>
          </Card>
          <Card className="p-5">
            <h2 className="font-display text-xl">Jon McKenzie, Director</h2>
            <p className="eyebrow mt-1">Professor of Practice</p>
            <p className="mt-2.5 text-[13.5px] leading-relaxed text-fg-muted">
              Department of Literatures in English, Cornell University.
            </p>
            <p className="mt-3 text-[13px]">
              <a href="mailto:jvm62@cornell.edu" className="text-accent-text hover:underline">
                jvm62@cornell.edu
              </a>
            </p>
          </Card>
        </div>
      </section>
    </>
  );
}
