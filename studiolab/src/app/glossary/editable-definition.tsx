'use client';

import { useState, useTransition } from 'react';
import { Pencil, Check, X, Loader2 } from 'lucide-react';
import { editGlossaryTerm } from '@/app/actions';

/**
 * Inline editing for one definition.
 *
 * The body is rendered from server-supplied text, and the optimistic value is
 * kept locally so the definition doesn't flash back to the old text while the
 * revalidation round-trips. `editGlossaryTerm` snapshots the previous body into
 * glossary_revisions before writing.
 */
export function EditableDefinition({
  id, body, canEdit,
}: { id: string; body: string; canEdit: boolean }) {
  const [text, setText] = useState(body);
  const [draft, setDraft] = useState(body);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save() {
    setError(null);
    startTransition(async () => {
      const res = await editGlossaryTerm(id, draft);
      if (res.error) setError(res.error);
      else { setText(draft); setEditing(false); }
    });
  }

  if (!editing) {
    return (
      <div className="group/def relative">
        <p className="mt-3 whitespace-pre-line text-[14.5px] leading-relaxed">{text}</p>
        {canEdit && (
          <button
            type="button"
            onClick={() => { setDraft(text); setEditing(true); }}
            className="press mt-2 inline-flex items-center gap-1.5 text-[12px] font-bold text-fg-subtle hover:text-accent-text"
          >
            <Pencil size={12} /> Revise
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="mt-3">
      <label htmlFor={`def-${id}`} className="sr-only">Definition</label>
      <textarea
        id={`def-${id}`}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={6}
        className="w-full resize-y rounded-[var(--radius)] border border-border bg-bg-elevated p-3 text-[14.5px] leading-relaxed outline-none focus:border-ring"
      />
      <div className="mt-2 flex items-center gap-2">
        <button
          type="button" onClick={save} disabled={pending}
          className="press inline-flex items-center gap-1.5 rounded-full bg-accent-text px-3.5 py-1.5 text-[12.5px] font-bold text-white hover:bg-accent disabled:opacity-60"
        >
          {pending ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />} Save revision
        </button>
        <button
          type="button" onClick={() => { setEditing(false); setError(null); }}
          className="press inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-[12.5px] font-bold text-fg-muted hover:border-border-strong"
        >
          <X size={12} /> Cancel
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-[12.5px] text-destructive">{error}</p>}
    </div>
  );
}
