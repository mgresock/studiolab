/**
 * Block model for the visual editor.
 *
 * A page is an ordered list of blocks. Each block has a `type` and a `content`
 * object whose shape depends on that type. This is why page content lives in the
 * database rather than in JSX: an editor can only manipulate data.
 */

export type BlockType =
  | 'heading' | 'text' | 'callout' | 'image' | 'schedule' | 'link_list' | 'divider';

export type ScheduleRow = {
  week: string; date: string; topic: string; readings: string; due: string;
};

export type BlockContent = {
  heading:   { text: string; level: 2 | 3 };
  text:      { text: string };
  callout:   { text: string; tone: 'accent' | 'info' | 'warning' };
  image:     { url: string; alt: string; caption?: string };
  schedule:  { rows: ScheduleRow[] };
  link_list: { items: { label: string; href: string }[] };
  divider:   Record<string, never>;
};

export type Block = {
  id: string;
  page_id: string;
  type: BlockType;
  content: Record<string, unknown>;
  position: number;
};

export type Page = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  published: boolean;
  updated_at: string;
};

/** Fresh content for a newly inserted block of each type. */
export const BLOCK_DEFAULTS: { [K in BlockType]: BlockContent[K] } = {
  heading:   { text: 'New heading', level: 2 },
  text:      { text: 'Write something here.' },
  callout:   { text: 'Something worth calling out.', tone: 'accent' },
  image:     { url: '', alt: '' },
  schedule:  { rows: [{ week: '1', date: '', topic: '', readings: '', due: '' }] },
  link_list: { items: [{ label: 'Link', href: '#' }] },
  divider:   {} as Record<string, never>,
};

export const BLOCK_LABELS: Record<BlockType, string> = {
  heading: 'Heading',
  text: 'Text',
  callout: 'Callout',
  image: 'Image',
  schedule: 'Schedule table',
  link_list: 'Link list',
  divider: 'Divider',
};

export const BLOCK_ORDER: BlockType[] = [
  'heading', 'text', 'schedule', 'callout', 'link_list', 'image', 'divider',
];

/**
 * Position for a block inserted at `index` in `blocks`.
 *
 * Positions are floats, so inserting between two blocks is their midpoint — no
 * renumbering of everything after it. Floats do eventually run out of precision
 * after ~50 consecutive inserts at the same spot; `needsRebalance` detects it.
 */
export function positionFor(blocks: { position: number }[], index: number): number {
  const before = blocks[index - 1]?.position;
  const after = blocks[index]?.position;
  if (before === undefined && after === undefined) return 1000;
  if (before === undefined) return after! - 1000;
  if (after === undefined) return before + 1000;
  return (before + after) / 2;
}

/** True when consecutive positions have collapsed too close to split again. */
export function needsRebalance(blocks: { position: number }[]): boolean {
  for (let i = 1; i < blocks.length; i++) {
    if (Math.abs(blocks[i].position - blocks[i - 1].position) < 0.0001) return true;
  }
  return false;
}
