import { PageHeader, PrototypeNote, EmptyState } from '@/components/ui';
import { getConceptMap } from '@/lib/queries';
import { ConceptGraph } from './concept-graph';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Concept Evolution Map' };

export default async function ConceptMapPage() {
  const { nodes, edges } = await getConceptMap();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Workspace · Mapping"
        title="Concept Evolution Map"
        description="How ideas develop and branch over the course of a project — from the performance paradigm through transmedia knowledge to the current AI work."
      />
      <PrototypeNote>
        Nodes and edges now live in <code className="font-mono text-[12px]">concept_nodes</code> and{' '}
        <code className="font-mono text-[12px]">concept_edges</code>, but the graph was authored by hand
        from the real publication record. Deriving it from the corpus is the open piece.
      </PrototypeNote>

      {nodes.length === 0
        ? <EmptyState title="No concepts mapped yet" />
        : <ConceptGraph nodes={nodes} edges={edges} />}
    </div>
  );
}
