'use client';

import { useActionState, useState } from 'react';
import { Loader2, LogIn, UserPlus } from 'lucide-react';
import { signIn, signUp, type AuthState } from './actions';
import { cn } from '@/lib/utils';

const initial: AuthState = {};

export function LoginForm() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const action = mode === 'signin' ? signIn : signUp;
  const [state, formAction, pending] = useActionState(action, initial);

  return (
    <div>
      <div className="glass-thin mb-6 inline-flex rounded-full p-1">
        {(['signin', 'signup'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            aria-pressed={mode === m}
            className={cn(
              'press rounded-full px-4 py-1.5 text-[13px] font-bold',
              mode === m ? 'bg-accent-text text-white' : 'text-fg-muted hover:text-fg'
            )}
          >
            {m === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        ))}
      </div>

      {/* key={mode} remounts the form on switch so stale field values and the
          previous action's error don't carry across. */}
      <form key={mode} action={formAction} className="space-y-4">
        {mode === 'signup' && (
          <div>
            <label htmlFor="name" className="eyebrow mb-1.5 block">Name</label>
            <input
              id="name" name="name" type="text" autoComplete="name"
              placeholder="Jon McKenzie"
              className="w-full rounded-[var(--radius)] border border-border bg-bg-elevated px-3 py-2.5 text-[14.5px] outline-none transition-colors duration-[var(--dur)] focus:border-ring"
            />
          </div>
        )}

        <div>
          <label htmlFor="email" className="eyebrow mb-1.5 block">Email</label>
          <input
            id="email" name="email" type="email" autoComplete="email" required
            placeholder="you@cornell.edu"
            className="w-full rounded-[var(--radius)] border border-border bg-bg-elevated px-3 py-2.5 text-[14.5px] outline-none transition-colors duration-[var(--dur)] focus:border-ring"
          />
        </div>

        <div>
          <label htmlFor="password" className="eyebrow mb-1.5 block">Password</label>
          <input
            id="password" name="password" type="password" required
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            minLength={mode === 'signup' ? 8 : undefined}
            className="w-full rounded-[var(--radius)] border border-border bg-bg-elevated px-3 py-2.5 text-[14.5px] outline-none transition-colors duration-[var(--dur)] focus:border-ring"
          />
          {mode === 'signup' && (
            <p className="mt-1.5 text-[12px] text-fg-subtle">At least 8 characters.</p>
          )}
        </div>

        {state.error && (
          <p role="alert" className="rounded-[var(--radius)] border border-destructive/40 bg-destructive/10 px-3 py-2 text-[13px] text-destructive">
            {state.error}
          </p>
        )}
        {state.notice && (
          <p role="status" className="rounded-[var(--radius)] border border-success/40 bg-success/10 px-3 py-2 text-[13px] text-success">
            {state.notice}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="press sheen flex w-full items-center justify-center gap-2 rounded-full bg-accent-text px-4 py-2.5 text-sm font-bold text-white shadow-[var(--shadow-md)] hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending
            ? <><Loader2 size={15} className="animate-spin" /> Working…</>
            : mode === 'signin'
              ? <><LogIn size={15} /> Sign in</>
              : <><UserPlus size={15} /> Create account</>}
        </button>
      </form>
    </div>
  );
}
