import { clsx, type ClassValue } from 'clsx';

/**
 * Does a row match a free-text query? Every whitespace-separated term must
 * appear somewhere in the supplied fields (AND, not OR — with a few dozen rows,
 * OR matches everything and helps nobody).
 *
 * Substring rather than token matching, so "storytell" finds "storytelling".
 */
export function matchesQuery(query: string, fields: (string | string[] | null | undefined)[]) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;

  const hay = fields
    .flatMap((f) => (Array.isArray(f) ? f : [f]))
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return terms.every((t) => hay.includes(t));
}
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(d: string | Date) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function relativeTime(d: string | Date) {
  const diff = Date.now() - new Date(d).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(d);
}
