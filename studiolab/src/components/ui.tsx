import { cn } from '@/lib/utils';
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

/**
 * Surface primitive.
 *
 * `material="solid"` (default) is an opaque card with layered elevation — a tight
 * contact shadow plus a soft ambient one. Cards sit on solid backgrounds, so
 * translucency would cost a GPU layer for no visual gain; materials are reserved
 * for genuinely floating chrome (header, dropdowns, palette, overlays on imagery).
 */
export function Card({
  className, material = 'solid', interactive = false, ...props
}: ComponentProps<'div'> & { material?: 'solid' | 'glass' | 'glass-thin'; interactive?: boolean }) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-lg)]',
        // Slightly translucent so the page's ambient wash shows through — the
        // page background is opaque, so this isn't stacking translucency.
        material === 'solid' &&
          'border border-border bg-bg-elevated/80 backdrop-blur-sm shadow-[var(--shadow-sm)]',
        material === 'glass' && 'glass',
        material === 'glass-thin' && 'glass-thin',
        'transition-[box-shadow,border-color,transform,background-color] duration-[var(--dur)] ease-[var(--ease-out)]',
        interactive && 'lift sheen hover:border-accent/40',
        className
      )}
      {...props}
    />
  );
}

export function Badge({
  children, tone = 'neutral', className,
}: { children: ReactNode; tone?: 'neutral' | 'accent' | 'primary' | 'success' | 'danger'; className?: string }) {
  const tones = {
    neutral: 'bg-bg-sunken text-fg-muted border-border',
    accent:  'bg-accent-soft text-accent-text border-accent/30',
    primary: 'bg-primary/10 text-primary border-primary/25',
    success: 'bg-success/10 text-success border-success/25',
    danger:  'bg-destructive/10 text-destructive border-destructive/25',
  } as const;
  return (
    <span className={cn(
      'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold leading-tight',
      tones[tone], className
    )}>
      {children}
    </span>
  );
}

type ButtonProps = {
  variant?: 'primary' | 'secondary' | 'ghost' | 'glass';
  size?: 'sm' | 'md';
  className?: string;
  children: ReactNode;
};

const buttonStyles = ({ variant = 'primary', size = 'md' }: ButtonProps) =>
  cn(
    'press sheen inline-flex items-center justify-center gap-2 rounded-full font-bold',
    'cursor-pointer select-none',
    'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
    size === 'sm' ? 'px-3.5 py-1.5 text-[13px]' : 'px-4.5 py-2.5 text-sm',
    // Vermillion fill matches the live site's button colour. Uses --accent-text
    // (#c81f06) not --accent (#ea290b): white on #ea290b is 4.38:1, just under the
    // 4.5:1 AA floor for 14px bold label text.
    variant === 'primary' &&
      'bg-accent-text text-white shadow-[var(--shadow-md)] hover:bg-accent hover:shadow-[var(--shadow-lg)]',
    variant === 'secondary' && 'glass-thin text-fg hover:border-border-strong',
    variant === 'ghost' && 'text-fg-muted hover:text-fg hover:bg-bg-sunken',
    // For use over imagery only. White text + bright edge; the backdrop shows through.
    variant === 'glass' &&
      'border border-white/30 bg-white/12 text-white backdrop-blur-md backdrop-saturate-150 ' +
      'hover:bg-white/20 active:scale-[0.98] [text-shadow:0_1px_2px_rgba(0,0,0,0.35)]'
  );

export function Button({ className, children, variant, size, ...props }: ButtonProps & ComponentProps<'button'>) {
  return (
    <button className={cn(buttonStyles({ variant, size, children }), className)} {...props}>
      {children}
    </button>
  );
}

export function LinkButton({
  href, className, children, variant, size, external,
}: ButtonProps & { href: string; external?: boolean }) {
  const cls = cn(buttonStyles({ variant, size, children }), className);
  if (external) {
    return <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>{children}</a>;
  }
  return <Link href={href} className={cls}>{children}</Link>;
}

/** Standard page header used by every workspace route. */
export function PageHeader({
  eyebrow, title, description, actions,
}: { eyebrow?: string; title: string; description?: string; actions?: ReactNode }) {
  return (
    <header className="border-b border-border pb-6 mb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
          <h1 className="text-3xl sm:text-4xl">{title}</h1>
          {description && <p className="mt-3 text-fg-muted leading-relaxed">{description}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

export function Avatar({ initials, className }: { initials: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
        'bg-accent-soft text-accent-text text-[11px] font-bold tracking-wide',
        className
      )}
    >
      {initials}
    </span>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-dashed border-border-strong py-14 text-center">
      <p className="font-bold text-fg-muted">{title}</p>
      {hint && <p className="mt-1 text-sm text-fg-subtle">{hint}</p>}
    </div>
  );
}

/** Marks a feature that is UI-complete but not yet backed by a live database. */
export function PrototypeNote({ children }: { children: ReactNode }) {
  return (
    <p className="mb-6 rounded-[var(--radius)] border border-accent/30 bg-accent-soft px-3 py-2 text-[13px] text-fg-muted">
      <span className="font-bold text-accent-text">Prototype</span> — {children}
    </p>
  );
}
