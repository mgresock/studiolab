'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, X, Search, Moon, Sun } from 'lucide-react';
import { groupedWorkspace, SITE_NAV } from '@/lib/nav';
import { cn } from '@/lib/utils';

/**
 * No React state: the theme lives on <html class="dark">, set pre-paint by the
 * inline script in layout.tsx. Mirroring it into state would mean a setState in an
 * effect (cascading render) and a hydration mismatch. CSS swaps the icon instead.
 */
function ThemeToggle() {
  return (
    <button
      type="button"
      aria-label="Toggle dark theme"
      onClick={() => {
        const isDark = document.documentElement.classList.toggle('dark');
        try { localStorage.setItem('sl-theme', isDark ? 'dark' : 'light'); } catch {}
      }}
      className="rounded-[var(--radius)] p-2 text-fg-muted hover:bg-bg-sunken hover:text-fg cursor-pointer transition-colors duration-[var(--dur)] active:scale-95"
    >
      <Moon size={17} className="hidden dark:block" />
      <Sun size={17} className="block dark:hidden" />
    </button>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Lock body scroll while the mobile drawer is open.
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  // Close on Escape — a drawer with no keyboard exit is a trap.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const groups = groupedWorkspace();

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-primary focus:px-3 focus:py-2 focus:text-on-primary"
      >
        Skip to content
      </a>

      {/* Translucent chrome: content scrolls underneath rather than being pushed
          by an opaque strip. `.scroll-edge` fades the seam instead of a hard rule. */}
      {/* No .glass-edge here: a bright top lip sits off-screen on a top-stuck bar,
          and its border-top would win the cascade over Tailwind's border-t-0.
          Separation comes from .scroll-edge's gradient, not a hard rule. */}
      <header className="glass scroll-edge sticky top-0 z-40 border-x-0 border-t-0 !shadow-none">
        {/* 3-column grid so the nav sits at the true horizontal centre of the
            viewport, rather than just after the logo. */}
        <div className="mx-auto grid h-14 max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="flex items-baseline gap-2 justify-self-start">
            <span className="font-display text-lg font-bold tracking-tight">StudioLab</span>
            <span className="hidden text-[10px] font-bold uppercase tracking-[0.14em] text-fg-subtle sm:inline">
              Cornell
            </span>
          </Link>

          {/* Centred glass pill. Thin material — it sits on the header's own
              regular material, so it must stay lighter to avoid stacking. */}
          <nav
            aria-label="Main"
            className="glass-thin hidden items-center gap-0.5 rounded-full px-1.5 py-1 justify-self-center lg:flex"
          >
            {SITE_NAV.slice(1).map((i) => (
              <Link
                key={i.href}
                href={i.href}
                className={cn(
                  'rounded-full px-3 py-1.5 text-[13px] font-bold transition-colors duration-[var(--dur)]',
                  pathname === i.href ? 'bg-fg/10 text-fg' : 'text-fg-muted hover:bg-fg/6 hover:text-fg'
                )}
              >
                {i.label}
              </Link>
            ))}
            <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />
            {groups.map((g) => (
              <div key={g.group} className="group relative">
                <button
                  type="button"
                  className="rounded-full px-3 py-1.5 text-[13px] font-bold text-fg-muted hover:bg-fg/6 hover:text-fg cursor-pointer transition-colors duration-[var(--dur)]"
                  aria-haspopup="true"
                >
                  {g.label}
                </button>
                {/* Centred under its trigger, not left-aligned to it. */}
                <div className="invisible absolute left-1/2 top-full z-50 w-72 -translate-x-1/2 pt-2 opacity-0 transition-[opacity,visibility] duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  {/* Dropdown is a floating surface -> thick material, deeper shadow. */}
                  <ul className="glass-thick rounded-[var(--radius-xl)] p-1.5">
                    {g.items.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          className={cn(
                            'block rounded-[var(--radius)] px-2.5 py-2 transition-colors duration-[var(--dur)]',
                            pathname === item.href ? 'bg-bg-sunken' : 'hover:bg-bg-sunken'
                          )}
                        >
                          <span className="block text-[13px] font-bold text-fg">{item.label}</span>
                          <span className="mt-0.5 block text-[11.5px] leading-snug text-fg-subtle">{item.blurb}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </nav>

          <div className="flex items-center gap-1 justify-self-end">
            <button
              type="button"
              aria-label="Open search (Command K)"
              onClick={() => window.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'k', metaKey: true, bubbles: true })
              )}
              className="group flex cursor-pointer items-center gap-2 rounded-[var(--radius)] border border-border px-2.5 py-1.5 text-fg-subtle hover:border-border-strong hover:text-fg-muted transition-colors duration-[var(--dur)]"
            >
              <Search size={14} />
              <span className="hidden text-[12.5px] sm:inline">Search…</span>
              <kbd className="hidden rounded border border-border px-1 py-px font-mono text-[10px] sm:inline">⌘K</kbd>
            </button>
            <ThemeToggle />
            <Link
              href="/login"
              className="press sheen ml-1 hidden rounded-full bg-accent-text px-3.5 py-1.5 text-[13px] font-bold text-white shadow-[var(--shadow-sm)] hover:bg-accent hover:shadow-[var(--shadow-md)] sm:inline-block"
            >
              Sign in
            </Link>
            <button
              type="button"
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
              className="rounded-[var(--radius)] p-2 text-fg-muted hover:bg-bg-sunken hover:text-fg cursor-pointer lg:hidden transition-colors duration-[var(--dur)]"
            >
              {open ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 top-14 z-30 overflow-y-auto bg-bg/80 backdrop-blur-xl lg:hidden">
          {/* Delegated close: any link click inside dismisses the drawer, so no
              setState-in-effect on pathname is needed. */}
          <nav
            aria-label="Mobile"
            onClick={(e) => { if ((e.target as HTMLElement).closest('a')) setOpen(false); }}
            className="mx-auto max-w-7xl px-4 py-5 sm:px-6"
          >
            <ul className="stagger-x mb-6 flex flex-wrap gap-2">
              {SITE_NAV.map((i) => (
                <li key={i.href}>
                  <Link
                    href={i.href}
                    className={cn(
                      'press glass-thin inline-block rounded-full px-3.5 py-1.5 text-[13px] font-bold',
                      pathname === i.href ? 'border-accent/40 text-accent-text' : 'hover:border-border-strong'
                    )}
                  >
                    {i.label}
                  </Link>
                </li>
              ))}
            </ul>
            {groups.map((g) => (
              <section key={g.group} className="mb-6">
                <h2 className="eyebrow mb-2.5">{g.label}</h2>
                <ul className="stagger-x grid gap-2">
                  {g.items.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="press sheen glass group block rounded-[var(--radius-lg)] px-3.5 py-3 hover:border-accent/40"
                      >
                        <span className="flex items-center gap-2">
                          {/* Accent tick that grows on hover — a small signal the row is live. */}
                          <span
                            aria-hidden="true"
                            className="h-4 w-[3px] shrink-0 rounded-full bg-accent/35 transition-all duration-200 ease-[var(--ease-out)] group-hover:h-5 group-hover:bg-accent"
                          />
                          <span className="on-glass block text-sm">{item.label}</span>
                        </span>
                        <span className="mt-1 block pl-[11px] text-xs leading-snug text-fg-muted">{item.blurb}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            <Link
              href="/login"
              className="press sheen block rounded-full bg-accent-text px-4 py-2.5 text-center text-sm font-bold text-white shadow-[var(--shadow-md)] hover:bg-accent"
            >
              Sign in
            </Link>
          </nav>
        </div>
      )}
    </>
  );
}
