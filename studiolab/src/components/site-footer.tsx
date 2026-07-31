import Link from 'next/link';
import { groupedWorkspace, EXTERNAL, SITE_NAV } from '@/lib/nav';

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border bg-bg-sunken">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <p className="font-display text-lg font-bold">StudioLab</p>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-fg-muted">
              A media design and critical thinking studio at Cornell University, directed by
              Jon McKenzie. Home of Beyng.Lab.
            </p>
            <address className="mt-4 not-italic text-sm text-fg-muted">
              Jon McKenzie, Professor of Practice<br />
              Department of Literatures in English<br />
              <a href="mailto:jvm62@cornell.edu" className="text-secondary hover:underline">jvm62@cornell.edu</a>
            </address>
          </div>

          {groupedWorkspace().map((g) => (
            <nav key={g.group} aria-label={g.label}>
              <h2 className="eyebrow mb-3">{g.label}</h2>
              <ul className="space-y-2">
                {g.items.map((i) => (
                  <li key={i.href}>
                    <Link href={i.href} className="text-sm text-fg-muted hover:text-fg hover:underline">
                      {i.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
          <ul className="flex flex-wrap gap-4">
            {SITE_NAV.map((i) => (
              <li key={i.href}>
                <Link href={i.href} className="text-xs font-bold text-fg-muted hover:text-fg">{i.label}</Link>
              </li>
            ))}
            {EXTERNAL.map((i) => (
              <li key={i.href}>
                <a href={i.href} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-fg-muted hover:text-fg">
                  {i.label} ↗
                </a>
              </li>
            ))}
          </ul>
          <p className="text-xs text-fg-subtle">Prototype rebuild · not the live studiolab.world</p>
        </div>
      </div>
    </footer>
  );
}
