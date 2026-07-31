import { PageHeader } from '@/components/ui';
import { getBoardNotes, getBoardEdges } from '@/lib/queries';
import { getProfile } from '@/lib/supabase/server';
import { BoardCanvas } from './board-canvas';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Brainstorming Board' };

export default async function BoardPage() {
  const [notes, { edges, missingTable }, profile] = await Promise.all([
    getBoardNotes(), getBoardEdges(), getProfile(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Workspace · Mapping"
        title="Brainstorming Board"
        description="A collaborative canvas for generating ideas, connecting them, and pulling them into clusters. Notes seeded from the Anti-Doom Scroller investigation."
      />
      <BoardCanvas
        initialNotes={notes}
        initialEdges={edges}
        canEdit={profile?.role === 'admin' || profile?.role === 'member'}
        edgesUnavailable={missingTable}
      />
    </div>
  );
}
