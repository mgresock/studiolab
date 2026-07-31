import type { Metadata } from 'next';
import { Roboto_Slab, Atkinson_Hyperlegible, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { CommandPalette } from '@/components/command-palette';

const slab = Roboto_Slab({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-slab', display: 'swap' });
const atkinson = Atkinson_Hyperlegible({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-atkinson', display: 'swap' });
const jetbrains = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-jetbrains', display: 'swap' });

export const metadata: Metadata = {
  title: {
    default: 'StudioLab — media design and critical thinking, Cornell University',
    template: '%s · StudioLab',
  },
  description:
    'StudioLab is a media design and critical thinking studio at Cornell University directed by Jon McKenzie. Research library, case studies, and a working commons for students, partners, and the public.',
};

/**
 * Applied before paint so a dark-mode user never sees a light flash.
 * Must stay in sync with the ThemeToggle in site-header.tsx.
 */
const themeScript = `
try {
  var s = localStorage.getItem('sl-theme');
  var d = s ? s === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  if (d) document.documentElement.classList.add('dark');
} catch (e) {}
`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${slab.variable} ${atkinson.variable} ${jetbrains.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        <CommandPalette />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
