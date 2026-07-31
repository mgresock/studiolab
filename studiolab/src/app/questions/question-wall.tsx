'use client';

import { useActionState, useState, useTransition } from 'react';
import Link from 'next/link';
import { ArrowBigUp, MessageSquare, Globe, Lock, Send, Loader2, Check } from 'lucide-react';
import { postQuestion, replyToQuestion, toggleVote, setAnswered } from '@/app/actions';
import type { FormState } from '@/app/actions';
import type { QuestionRow } from '@/lib/queries';
import { Card, Badge, Avatar, EmptyState } from '@/components/ui';
import { relativeTime, cn } from '@/lib/utils';

export function QuestionWall({
  questions, signedIn, isMember,
}: { questions: QuestionRow[]; signedIn: boolean; isMember: boolean }) {
  const [filter, setFilter] = useState<'all' | 'open' | 'answered'>('all');

  const shown = questions.filter((q) =>
    filter === 'all' ? true : filter === 'open' ? !q.answered : q.answered
  );
  // Most-supported first; ties fall back to recency.
  const sorted = [...shown].sort((a, b) => b.votes - a.votes || b.created_at.localeCompare(a.created_at));

  return (
    <>
      {signedIn
        ? <PostForm isMember={isMember} />
        : (
          <p className="mb-6 rounded-[var(--radius-lg)] border border-dashed border-border-strong px-4 py-3 text-[13.5px] text-fg-muted">
            <Link href="/login" className="font-bold text-accent-text hover:underline">Sign in</Link>
            {' '}to post, reply, or vote. Outside collaborators are welcome — a guest account can do all three
            on threads marked public.
          </p>
        )}

      <div className="mb-4 flex flex-wrap gap-2">
        {([['all', 'All'], ['open', 'Unanswered'], ['answered', 'Answered']] as const).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilter(k)}
            className={cn(
              'press cursor-pointer rounded-full border px-2.5 py-1 text-[12px] font-bold transition-colors duration-[var(--dur)]',
              filter === k ? 'border-primary bg-primary text-on-primary' : 'border-border text-fg-muted hover:border-border-strong'
            )}
          >
            {label} {k !== 'all' && `(${questions.filter((q) => (k === 'open' ? !q.answered : q.answered)).length})`}
          </button>
        ))}
      </div>

      {sorted.length === 0 ? (
        <EmptyState title="Nothing here yet" hint={signedIn ? 'Post the first question above.' : 'Sign in to post the first question.'} />
      ) : (
        <ul className="space-y-3">
          {sorted.map((q) => (
            <QuestionItem key={q.id} q={q} signedIn={signedIn} isMember={isMember} />
          ))}
        </ul>
      )}
    </>
  );
}

function PostForm({ isMember }: { isMember: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(postQuestion, {});
  const [draft, setDraft] = useState('');
  const [openToPublic, setOpenToPublic] = useState(true);

  return (
    /* Remounting on success clears the textarea without touching a ref in render. */
    <form key={state.notice ?? 'new'} action={action} className="mb-6">
      <label htmlFor="q-body" className="eyebrow mb-2 block">Post a question or prompt</label>
      <textarea
        id="q-body"
        name="body"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={3}
        maxLength={600}
        placeholder="What are you stuck on? Questions from outside collaborators are welcome."
        className="w-full resize-y rounded-[var(--radius-lg)] border border-border bg-bg-elevated p-3 text-[14.5px] outline-none placeholder:text-fg-subtle focus:border-ring transition-colors duration-[var(--dur)]"
      />

      <input type="hidden" name="open_to_public" value={openToPublic ? 'on' : 'off'} />

      <div className="mt-2 flex flex-wrap items-center gap-3">
        {/*
          Only members get the members-only toggle. A guest who locked a thread
          would immediately lose read access to their own question, because
          questions_read gates on `open_to_public or is_member()`.
        */}
        {isMember && (
          <button
            type="button"
            onClick={() => setOpenToPublic((v) => !v)}
            aria-pressed={openToPublic}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-[12px] font-bold text-fg-muted hover:border-border-strong"
          >
            {openToPublic ? <Globe size={13} /> : <Lock size={13} />}
            {openToPublic ? 'Visible to outside collaborators' : 'Lab members only'}
          </button>
        )}

        <input
          name="tags"
          placeholder="tags, comma separated"
          className="rounded-full border border-border bg-bg-elevated px-2.5 py-1 text-[12px] outline-none focus:border-ring"
        />
        <span className="text-[11.5px] text-fg-subtle">{draft.length}/600</span>

        <button
          type="submit"
          disabled={pending || !draft.trim()}
          className="press sheen ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent-text px-3.5 py-2 text-[13px] font-bold text-white hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? <><Loader2 size={13} className="animate-spin" /> Posting…</> : <><Send size={13} /> Post</>}
        </button>
      </div>

      {state.error && (
        <p role="alert" className="mt-2 text-[12.5px] text-destructive">{state.error}</p>
      )}
    </form>
  );
}

function QuestionItem({ q, signedIn, isMember }: { q: QuestionRow; signedIn: boolean; isMember: boolean }) {
  const [open, setOpen] = useState(false);
  const [reply, setReply] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Mirrors the server so the count moves on click; revalidation confirms it.
  const [voted, setVoted] = useState(q.voted);
  const [votes, setVotes] = useState(q.votes);

  function vote() {
    if (!signedIn) { setError('Sign in to vote.'); return; }
    setVoted((v) => !v);
    setVotes((n) => n + (voted ? -1 : 1));
    startTransition(async () => {
      const res = await toggleVote(q.id);
      if (res.error) {
        setVoted(q.voted); setVotes(q.votes); setError(res.error);
      }
    });
  }

  function submitReply() {
    if (!reply.trim()) return;
    setError(null);
    startTransition(async () => {
      const res = await replyToQuestion(q.id, reply);
      if (res.error) setError(res.error);
      else setReply('');
    });
  }

  return (
    <li id={q.id} className="scroll-mt-24">
      <Card className="p-4">
        <div className="flex gap-3">
          <button
            type="button"
            onClick={vote}
            aria-pressed={voted}
            aria-label={`Upvote. Currently ${votes} votes.`}
            className={cn(
              'press flex h-fit shrink-0 cursor-pointer flex-col items-center rounded-[var(--radius)] border px-2 py-1 transition-colors duration-[var(--dur)]',
              voted
                ? 'border-accent bg-accent/10 text-accent-text'
                : 'border-border text-fg-muted hover:border-border-strong hover:text-fg'
            )}
          >
            <ArrowBigUp size={16} />
            <span className="text-[12px] font-bold">{votes}</span>
          </button>

          <div className="min-w-0 flex-1">
            <p className="whitespace-pre-line text-[14.5px] leading-relaxed">{q.body}</p>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <Avatar initials={q.author.initials} className="h-5 w-5 text-[9px]" />
              <span className="text-[11.5px] text-fg-subtle">
                {q.author.name}
                {q.author.affiliation && ` · ${q.author.affiliation}`}
                {' · '}{relativeTime(q.created_at)}
              </span>
              {q.answered && <Badge tone="success">answered</Badge>}
              {q.open_to_public
                ? <Badge><Globe size={10} /> public</Badge>
                : <Badge tone="accent"><Lock size={10} /> members</Badge>}
              {q.tags.map((t) => (
                <span key={t} className="rounded-full bg-bg-sunken px-2 py-0.5 text-[11px] text-fg-muted">{t}</span>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                className="press inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] font-bold text-secondary hover:underline"
              >
                <MessageSquare size={13} />
                {q.replies.length === 0
                  ? (open ? 'Cancel' : 'Reply')
                  : `${open ? 'Hide' : 'Show'} ${q.replies.length} ${q.replies.length === 1 ? 'reply' : 'replies'}`}
              </button>

              {isMember && (
                <button
                  type="button"
                  onClick={() => startTransition(async () => {
                    const res = await setAnswered(q.id, !q.answered);
                    if (res.error) setError(res.error);
                  })}
                  disabled={pending}
                  className="press inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] font-bold text-fg-subtle hover:text-accent-text disabled:opacity-50"
                >
                  <Check size={13} /> {q.answered ? 'Reopen' : 'Mark answered'}
                </button>
              )}
            </div>

            {open && (
              <>
                {q.replies.length > 0 && (
                  <ul className="mt-3 space-y-3 border-l-2 border-border pl-3.5">
                    {q.replies.map((r) => (
                      <li key={r.id}>
                        <div className="flex items-center gap-2">
                          <Avatar initials={r.author.initials} className="h-5 w-5 text-[9px]" />
                          <span className="text-[11.5px] font-bold">{r.author.name}</span>
                          <span className="text-[11px] text-fg-subtle">{relativeTime(r.created_at)}</span>
                        </div>
                        <p className="mt-1 whitespace-pre-line text-[13.5px] leading-relaxed text-fg-muted">{r.body}</p>
                      </li>
                    ))}
                  </ul>
                )}

                {signedIn ? (
                  <div className="mt-3 flex gap-2">
                    <label htmlFor={`reply-${q.id}`} className="sr-only">Reply</label>
                    <input
                      id={`reply-${q.id}`}
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submitReply(); } }}
                      placeholder="Add a reply…"
                      className="flex-1 rounded-full border border-border bg-bg-elevated px-3 py-1.5 text-[13px] outline-none focus:border-ring"
                    />
                    <button
                      type="button"
                      onClick={submitReply}
                      disabled={pending || !reply.trim()}
                      className="press inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent-text px-3 py-1.5 text-[12.5px] font-bold text-white hover:bg-accent disabled:opacity-50"
                    >
                      {pending ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />} Reply
                    </button>
                  </div>
                ) : (
                  <p className="mt-3 text-[12.5px] text-fg-subtle">
                    <Link href="/login" className="font-bold text-accent-text hover:underline">Sign in</Link> to reply.
                  </p>
                )}
              </>
            )}

            {error && <p role="alert" className="mt-2 text-[12.5px] text-destructive">{error}</p>}
          </div>
        </div>
      </Card>
    </li>
  );
}
