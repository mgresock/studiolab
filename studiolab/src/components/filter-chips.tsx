'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';

/**
 * URL-driven filter chips. State lives in the query string so filtered views are
 * linkable and survive a reload — per the web interface guideline on URL state.
 */
export function FilterChips({
  param, options, active, basePath, allLabel = 'All',
}: {
  param: string;
  options: string[];
  active?: string;
  basePath: string;
  allLabel?: string;
}) {
  const params = useSearchParams();

  const hrefFor = (value?: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(param, value);
    else next.delete(param);
    const qs = next.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  const chip = (isActive: boolean) =>
    cn(
      'inline-block rounded-full border px-2.5 py-1 text-[12px] font-bold transition-colors duration-[var(--dur)]',
      isActive
        ? 'border-primary bg-primary text-on-primary'
        : 'border-border text-fg-muted hover:border-border-strong hover:text-fg'
    );

  return (
    <div className="flex flex-wrap gap-2">
      <Link href={hrefFor()} scroll={false} className={chip(!active)}>{allLabel}</Link>
      {options.map((o) => (
        <Link key={o} href={hrefFor(o)} scroll={false} className={chip(active === o)}>
          {o}
        </Link>
      ))}
    </div>
  );
}
