import { PageHeader, Card } from '@/components/ui';

export const metadata = { title: 'About' };

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="StudioLab"
        title="About"
        description="A media design and critical thinking studio at Cornell University."
      />

      <div className="prose-reader space-y-5 text-[15px] leading-relaxed">
        <p>
          StudioLab’s mix of performance, media, and design emerged in the 1990s and connects
          designers, communities, and researchers working across distant fields and worlds. Its
          performance design pedagogy combines participatory-action research and critical design to
          connect researchers, designers, and nonprofits in the US and abroad working in healthcare,
          education, social justice, and the environment.
        </p>
        <p>
          Courses, workshops, and collaborations draw on research in cultural, technological, and
          organizational performance conducted at New York University, the University of the Arts
          (Philadelphia), Dartmouth College, the University of Wisconsin–Madison, and now Cornell
          University.
        </p>

        <h2 className="font-display text-2xl">PAR&amp;D</h2>
        <p>
          Supplementing traditional R&amp;D, StudioLab calls its approach PAR&amp;D —
          participatory-action research and design. Participatory-action research entails
          collaboration of partners, sharing of knowledges, and transformational action. Partners
          participate directly by bringing their own projects and methods and co-designing artifacts
          with teams. Critical design combines critical theory and design thinking to bring
          historical and structural perspectives to human-centered design practice.
        </p>

        <h2 className="font-display text-2xl">Transmedia knowledge</h2>
        <p>
          At the heart of the PAR&amp;D practice are transmedia knowledge and strategic
          storytelling — knowledge shared across different media forms and platforms to make
          targeted calls-to-action with different stakeholders. These calls-to-action are embedded
          within the experience design of the storytelling, which takes different forms depending on
          context and aim: civic, data, legal, diagrammatic, recursive, holistic, and storytelling up.
        </p>
      </div>

      <Card className="mt-8 p-5">
        <h2 className="font-display text-xl">Director</h2>
        <p className="mt-2 text-[14.5px] leading-relaxed text-fg-muted">
          Jon McKenzie, Professor of Practice, Department of Literatures in English, Cornell
          University.
        </p>
        <p className="mt-3 text-[14px]">
          <a href="mailto:jvm62@cornell.edu" className="text-secondary hover:underline">jvm62@cornell.edu</a>
          {' · '}
          <a href="https://www.labster8.net/" target="_blank" rel="noopener noreferrer" className="text-secondary hover:underline">
            labster8.net ↗
          </a>
        </p>
      </Card>
    </div>
  );
}
