import { ExternalLink } from 'lucide-react';
import { PageHeader, Card, Badge, PrototypeNote } from '@/components/ui';

export const metadata = { title: 'Courses' };

const STRANDS = [
  {
    name: 'Writing Seminar',
    blurb: 'First-year writing seminars run through StudioLab.',
    offerings: [
      { term: 'S26', title: 'Writing Seminar S26', href: 'https://studiolab.world/writing-seminar-s26/', current: true },
      { term: 'F25', title: 'Writing Seminar F25', href: 'https://studiolab.world/writing-seminar-f25/' },
      { term: 'S25', title: 'Writing Seminar S25', href: 'https://studiolab.world/writing-seminar-s25/' },
    ],
  },
  {
    name: 'Media Studio',
    blurb: 'Human-centered design and engaged media studios, 2018–present.',
    offerings: [
      { term: 'F24', title: 'Media Studio F24', href: 'https://studiolab.world/media-studio-f24/', current: true },
      { term: 'S24', title: 'Design, Media, Community S24', href: 'https://blogs.cornell.edu/designmediacommunityspring24/' },
      { term: 'F23', title: 'Human-Centered Design & Engaged Media F23', href: 'https://blogs.cornell.edu/mediastudiof23/' },
      { term: 'S23', title: 'Design Thinking, Media, Community S23', href: 'https://blogs.cornell.edu/designthinkingcommunityspring23/' },
      { term: 'F22', title: 'Human-Centered Design & Engaged Media F22', href: 'https://blogs.cornell.edu/designthinkingcommunityfall22/' },
      { term: 'S22', title: 'Design Thinking, Media, Community S22', href: 'https://blogs.cornell.edu/designmediacommunityspring22/' },
      { term: 'F21', title: 'Design Thinking & Engaged Media F21', href: 'https://blogs.cornell.edu/designthinkingcommunityfall21/' },
      { term: 'F20', title: 'Design Thinking & Engaged Media F20', href: 'https://blogs.cornell.edu/designthinkingcommunity/' },
      { term: 'S20', title: 'Design Thinking, Media, Community S20', href: 'https://blogs.cornell.edu/designmediacommunity/' },
      { term: 'S19', title: 'Stories Beyond Words S19', href: 'https://storiesbeyondwords.org/' },
    ],
  },
  {
    name: 'PLAYforms',
    blurb: 'Creative workshops in comics, posters, zines, and memes.',
    offerings: [
      { term: 'S26', title: 'Comics, Posters, PAR&D S26', href: 'https://studiolab.world/comics-posters-pard-2/', current: true },
      { term: 'F25', title: 'Comics, Posters, PAR&D F25', href: 'https://studiolab.world/comics-posters-pard-f25/' },
      { term: 'S25', title: 'Comics, Posters, PAR&D S25', href: 'https://studiolab.world/comics-posters-pard/' },
      { term: 'S24', title: 'Zines, Memes, PAR&D S24', href: 'https://studiolab.world/zines-memes-pard/' },
    ],
  },
];

export default function CoursesPage() {
  const external = STRANDS.flatMap((s) => s.offerings).filter((o) => !o.href.includes('studiolab.world')).length;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="StudioLab"
        title="Courses"
        description="Writing seminars, media studios, and PLAYforms workshops, 2019 to present."
      />
      <PrototypeNote>
        {external} of these offerings are still hosted on external domains — mostly
        blogs.cornell.edu. Student work from those terms is not yet in the Project Archive or the
        search index.
      </PrototypeNote>

      <div className="space-y-8">
        {STRANDS.map((s) => (
          <section key={s.name}>
            <h2 className="font-display text-2xl">{s.name}</h2>
            <p className="mt-1 text-sm text-fg-muted">{s.blurb}</p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {s.offerings.map((o) => {
                const isExternal = !o.href.includes('studiolab.world');
                return (
                  <li key={o.href + o.term}>
                    <a href={o.href} target="_blank" rel="noopener noreferrer" className="block h-full">
                      <Card className="flex h-full items-start gap-3 p-3.5 hover:border-border-strong">
                        <span className="font-mono text-[11px] font-bold text-accent-text">{o.term}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13.5px] font-bold leading-snug">{o.title}</span>
                          {isExternal && (
                            <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-fg-subtle">
                              external <ExternalLink size={9} />
                            </span>
                          )}
                        </span>
                        {o.current && <Badge tone="success">current</Badge>}
                      </Card>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
