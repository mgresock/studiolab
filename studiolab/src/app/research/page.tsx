import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PageHeader, Card, Badge, LinkButton } from '@/components/ui';
import { CORPUS_STATS } from '@/lib/search';

export const metadata = { title: 'Research' };

const OUTPUTS = [
  { title: 'From Holy Ghost to Pharmakon', venue: 'Artificial Intelligence Reports, Vol. I · StudioLab, 2026', kind: 'Report',
    body: 'AI UX Reports focus on Spiritual Design Exercises emergent alongside new AI conductors, interfaces, and functionalities.' },
  { title: 'From Quixotics to Angelology', venue: 'Artificial Intelligence Reports, Vol. II · StudioLab, 2026', kind: 'Report',
    body: 'Addresses the rise of Guilt Gate Complexes, Sacred Passing, and Generalized Turing Testing.' },
  { title: 'Perform or Else: From Discipline to Performance', venue: '25th Anniversary Edition · forthcoming Fall 2026', kind: 'Book',
    body: 'Updated edition with a new Preface and Sequel, and an interview and user’s guide by labor scholar Tim Edkins.' },
  { title: 'Perform Design Act: Performance Design Provocations', venue: 'D. Hannah, J. McKenzie, O. Harsløv · Routledge, 2026', kind: 'Book',
    body: 'Celebrating two decades of research; Rachel Hann’s concept of fourth-order performance design gathers its scope and scale.' },
  { title: 'Perform or Else: From Discipline to Performance', venue: 'Routledge, 2001', kind: 'Book',
    body: 'Rehearses a general theory of performance as an onto-historical formation of power and knowledge.' },
  { title: 'Transmedia Knowledge for Liberal Arts and Community Engagement', venue: 'Palgrave, 2019', kind: 'Book',
    body: 'A StudioLab manifesto — critical design pedagogy for community-engaged higher education.' },
  { title: 'Perform or Else? Revisiting Jon McKenzie’s Work in the Post-pandemic World', venue: 'Performance Paradigm 17, 2022', kind: 'Journal',
    body: 'Special issue of articles, artists’ projects, and interviews. Eds. Emma Willis, Nien Yuan Cheng, Chris Hay.' },
  { title: 'Cosmographies of Worlding and Unworlding', venue: 'Journal of Art and Media Studies 30, 2023', kind: 'Journal',
    body: 'Essays and artists’ projects probing worlding and unworlding, pluriversal design, AI, and meteorite ingestion.' },
  { title: 'Cosmography, Storytelling, Performative Design', venue: 'Cumulus Guayaquil, UArtes, 2021', kind: 'Talk',
    body: 'Keynote and interview by Sara Baranzoni and Paolo Vignola at the Cumulus Virtual Conference, Ecuador.' },
  { title: 'DesignLab & The Democratization of Digitality', venue: 'TEDx UW–Madison, 2016', kind: 'Talk',
    body: 'On the challenges facing higher education and how groups can mix expert and common knowledges.' },
];

export default function ResearchPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="StudioLab"
        title="Research"
        description="Practice-based theory and experimental performance design across journals, presentations, books, and exhibitions."
        actions={
          <LinkButton href="/library" size="sm">
            Search full text <ArrowRight size={14} />
          </LinkButton>
        }
      />

      <Card className="mb-8 flex flex-wrap items-center justify-between gap-3 p-4">
        <p className="text-[13.5px] text-fg-muted">
          <strong className="text-fg">{CORPUS_STATS.docs} documents</strong> from this body of work
          are indexed and full-text searchable in the Research Library.
        </p>
        <Link href="/library" className="text-[13px] font-bold text-secondary hover:underline">
          Open the library →
        </Link>
      </Card>

      <ul className="space-y-3">
        {OUTPUTS.map((o) => (
          <li key={o.title + o.venue}>
            <Card className="p-5 hover:border-border-strong">
              <div className="mb-1.5">
                <Badge tone="primary">{o.kind}</Badge>
              </div>
              <h2 className="font-display text-xl font-bold leading-snug">{o.title}</h2>
              <p className="eyebrow mt-1">{o.venue}</p>
              <p className="mt-2.5 text-[13.5px] leading-relaxed text-fg-muted">{o.body}</p>
            </Card>
          </li>
        ))}
      </ul>

      <section className="mt-10 grid gap-3 sm:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-display text-xl">14BC Gallery</h2>
          <p className="eyebrow mt-1">626 E 14 St, New York</p>
          <p className="mt-2 text-[13.5px] leading-relaxed text-fg-muted">
            Features artists, researchers, and groups near and far, connecting people and platforms
            across generations and continents.
          </p>
        </Card>
        <Card className="p-5">
          <h2 className="font-display text-xl">labster8</h2>
          <p className="eyebrow mt-1">labster8.net</p>
          <p className="mt-2 text-[13.5px] leading-relaxed text-fg-muted">
            Personal site with a dashboard of projects stretching back before the dot-com era —
            video essays, books and articles, recorded talks and interviews.
          </p>
        </Card>
      </section>
    </div>
  );
}
