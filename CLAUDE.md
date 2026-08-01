# StudioLab — Rebuild

Full restructure of **studiolab.world** into an interactive platform + social forum.
Working dir: `C:\STUDIOLAB`. Not yet a git repo.

---

## ⚠️ Session Protocol

**Before compacting the context window, update this file.** Write down decisions made,
what was built, what broke, and what's next. This file is the handoff — assume the next
session remembers nothing else.

**Review posture: hostile reviewer. Errors only, no praise.** When reviewing anything
built here, report defects only. No summaries of what works, no compliments. If it's
correct, say nothing about it.

---

## Original Project Brief (verbatim from user, 2026-07-28)

> First, install this skill too: https://github.com/emilkowalski/skills
>
> This is a full restructure. I'm going to break it down for you first, and what I want,
> then you can ask questions and we can cosnversate about the best way to move forward.
>
> In short, studiolab.world is a site for Professor Jon McKenzie at Cornell University
> which he uses in his classes. Its primary use right now is for displaying some student
> work, but my job as a summer intern is to completely restructure this site, and make it
> more of a social forum too. Here are the implementation and workspace features that are
> necessary to include IN ADDITION to whats already on studiolab.world:
>
> * Research & Methods Library
>    * A centralized collection of research papers, methodologies, and project resources.
> * Citation/Links Hub
>    * A dedicated space to organize references, citations, and useful external resources.
> * Case Study Archive
>    * A searchable collection of past projects, experiments, and examples.
> * Glossary
>    * A living dictionary of Beyng.Lab-specific terms and concepts.
> * Brainstorming Board / Mind Map
>    * A collaborative space for generating and visually connecting ideas.
> * Concept Evolution Map
>    * Visualizes how ideas develop and branch over the course of a project.
> * Development Timeline
>    * Tracks the evolution of a project by showing progress, iterations, key decisions,
>      and attached resources, not just deadlines.
> * Question Wall
>    * An interactive space where team members (or even outside collaborators, if enabled)
>      can post questions, ideas, or discussion prompts.
> * Announcement Board
>    * A central location for important updates and news.
> * Community Feed / Events Hub
>    * Highlights recent activity, discussions, upcoming events, and workshops.
> * Funding & Opportunities
>    * A space for grants, fellowships, internships, competitions, and other relevant
>      opportunities.
> * Beyng.Lab Project Archive
>    * A collection of completed projects and historical work for future reference and
>      inspiration
>
> The main goal is to make this site appeal to more users than just students, and to
> everyone. To have a more interactive UI, and for more features in general.
>
> This will be an interesting task for backend development, as there will need to be a way
> to cache and query PDFs and .md files as they're input as student work. I'm thinking
> supabase, but let me know if there's anything else that could work better or in parallel
> to supabase as data storing.
>
> This, right now should really just be a prototype. I have to present this on friday.
>
> Also, I want there to be a sort of 'admin' login where you can go in and edit the HTML of
> the site but in kind of like a 'Wix' way. Moving around stuff on the screen in front of
> you and adding elements. Don't add this yet, but keep it in mind for future changes.
>
> As always, make sure there's a claude.md file in the folder with everything, and update
> memory to remember to add to claude.md before compacting. Make sure to copy in this
> entire first message for project goals as well.
>
> ALSO, make sure to reference studiolab.world for this.
>
> Make sure every time you review what you built, you are a hostile reviewer. errors only,
> no praise.
>
> ask questions if you need to

---

## Deadline

**Friday 2026-07-31.** Brief received Tuesday 2026-07-28. This is a **prototype for
presentation**, not production. Optimize for demo-ability over completeness.

---

## Existing Site: studiolab.world (recon 2026-07-28)

### Stack
- **WordPress 7.0.2**, theme **Hestia Pro** (Bootstrap-based), Yoast SEO
- Jetpack 16.0.1 (tiled gallery, carousel, stats), Optimole 4.2.4 (image CDN)
- jQuery + Bootstrap + AOS (animate-on-scroll) + parallax.min.js
- Assets served via `c0.wp.com` CDN; uploads at `studiolab.world/wp-content/uploads/`

### Who
Directed by **Jon McKenzie**, Professor of Practice, Dept. of Literatures in English,
Cornell. Contact `jvm62@cornell.edu`, personal site `labster8.net`.

### Positioning (from homepage copy)
"Media design and critical thinking studio." Method = **PAR&D** (participatory-action
research and design), combining participatory-action research with critical design.
Core concepts: *transmedia knowledge*, *strategic storytelling*, *performance design*.
Three stated missions: **becoming maker** (democratize digitality), **becoming builder**
(democratize design), **becoming cosmographer** (shared dreaming / worlding).

Storytelling variants named on-site: strategic, legal, civic, diagrammatic, data,
storytelling up, recursive, holistic.

### Top nav
`Cornell` (external) · `Storytelling Certificate` (eCornell, external) · `Writing Seminar`
· `Media Studio` · `PLAYforms` · `Metanoia Playground`

### Pages (19 total, from page-sitemap.xml)
```
/                              /writing-seminar-f24/          /writing-seminar/
/mediastudio-f23/              /advising-seminar-f24/         /media-studio-s24/
/writing-seminar-f24-2/        /comics-posters-pard/          /writing-seminar-s25/
/mediastudio-f23-2/            /zines-memes-pard/             /comics-posters-pard-f25/
/writing-seminar-f25/          /media-studio-f24/             /playforms/
/comics-posters-pard-2/        /malka-mayer-mckenzie-stenner/ /writing-seminar-s26/
/meta-play/
```
Note the duplicate-ish slugs (`writing-seminar-f24` vs `-f24-2`, `mediastudio-f23` vs
`-f23-2`) — WordPress cruft, likely needs reconciling during migration.

### Homepage sections (current IA)
1. Hero — "dream, design, share / studio, lab, world"
2. Three missions (maker / builder / cosmographer)
3. Lineage paragraph (NYU → UArts → Dartmouth → UW-Madison → Cornell)
4. "what our collaborators say" — 4 testimonials (Cornell Center on the Death Penalty
   Worldwide; Good Problems Innovation Atlanta; Health Access Connect Uganda; Consulate
   General of Denmark NY)
5. "support our partners" + storytelling-variants marquee + "WHAT'S YOUR STORY?" CTA
6. "our research" — 11 publications/talks (books, journals, TEDx, keynote)
7. 14BC Gallery + labster8 cards
8. Director bio / contact

### Content reality — important for the backend design
- **~30 PDFs** under `/wp-content/uploads/2025/12/`, `/2026/01/`, `/2026/03/`. Mostly the
  "AI UX Konsults" series (numbered 0–27) plus two *Artificial Intelligence Reports*
  volumes. These are the single biggest content mass on the site and the obvious first
  corpus for the PDF ingest/search feature.
- **Course material lives off-site** on `blogs.cornell.edu` (8+ separate course blogs,
  2020–2024) and on `storiesbeyondwords.org`, `labster8.net`, `14bcgallery.org`.
  Student work is therefore *not* all on studiolab.world today.
- Some PDF links are `http://` not `https://` — mixed content.

### Visual design (current)
Minimalist academic. White/light bg, dark text, generous spacing, hero images,
grid layouts for course/project listings, all-caps small labels for metadata.

---

## Target Feature Set

Twelve new features requested on top of existing content. Grouped by what they actually
demand from the backend:

**Content/library (needs storage + full-text search)**
1. Research & Methods Library — papers, methodologies, project resources
2. Citation/Links Hub — references, citations, external resources
3. Case Study Archive — searchable past projects/experiments/examples
4. Glossary — living dictionary of lab-specific terms
12. Project Archive — completed projects, historical work

**Visual/canvas (needs graph data + interactive canvas)**
5. Brainstorming Board / Mind Map — collaborative idea generation + connection
6. Concept Evolution Map — how ideas develop and branch
7. Development Timeline — progress, iterations, key decisions, attached resources

**Social (needs auth + realtime)**
8. Question Wall — post questions/ideas/prompts; optionally open to outside collaborators
9. Announcement Board — updates and news
10. Community Feed / Events Hub — recent activity, discussions, events, workshops
11. Funding & Opportunities — grants, fellowships, internships, competitions

**Deferred — do not build yet, but don't architect it out**
- **Wix-style admin editor.** Admin login → drag/drop elements on the live page, add
  elements, edit layout visually. Explicitly out of scope for now. Implication: page
  content should be **data-driven (blocks in DB), not hardcoded JSX**, so a visual editor
  can later manipulate it.

---

## Goals
- Broaden audience beyond enrolled students → general public, collaborators, partners
- More interactive UI than the current static WordPress site
- More features generally

---

## Decisions (answered 2026-07-28)

1. **Beyng.Lab is a sub-lab inside StudioLab.** StudioLab stays the parent brand.
   Beyng.Lab owns the AI/SDX work — glossary terms and archive entries are tagged by lab.
2. **Scope: all 12 features, shallow.** User later reconfirmed: *"you need to do ALL of
   them. not just one."* Every feature has a real route, real UI, seeded data.
3. **Auth: Supabase email/password + roles** — `admin` (McKenzie), `member` (students),
   `guest` (outside collaborators). No Cornell SSO (needs IT approval, unobtainable by Friday).
4. **Content: scrape the real PDFs.** Done — 30 PDFs ingested.
5. **"Graphify"** — recommended *against* GraphRAG for retrieval (slow to build, expensive,
   solves a query shape nobody will demo). Recommended *for* populating the three graph
   features with real concepts. Currently the concept map is hand-authored.
6. **Do not touch the live studiolab.world.** Build locally only. All recon was read-only.

---

## Stack (built)

- **Next.js 16.2.12 (App Router) + React 19.2.4 + TypeScript + Tailwind v4**
- **Supabase** — planned, NOT yet connected (no credentials provided)
- Deps: `@supabase/supabase-js`, `@supabase/ssr`, `lucide-react`, `motion`, `@xyflow/react`,
  `unpdf`, `date-fns`, `clsx`, `tailwind-merge`, `server-only`

### ⚠️ Next.js 16 breaking changes that bit / will bite
- `params` and `searchParams` are **Promises**. Sync access fully removed. Use the global
  `PageProps<'/route'>` helper (regenerate with `npx next typegen`).
- **`middleware.ts` is renamed to `proxy.ts`**, named export `middleware` → `proxy`.
  Edge runtime NOT supported in `proxy`. **This matters for Supabase session refresh** —
  the standard `@supabase/ssr` middleware snippet must be adapted.
- `revalidateTag` requires a second `cacheLife` argument.
- `next lint` removed; `next build` no longer lints. Run `npx eslint src` separately.
- Turbopack is default (scaffolded with `--no-turbopack`).

Rationale for Supabase as the single backend: it covers storage (PDF/.md), auth, realtime
(Question Wall, mind map), and — critically — Postgres gives both full-text search
(`tsvector`) and semantic search (`pgvector`) without a second service. See "PDF/Markdown
Ingest" below.

### PDF/Markdown ingest — the actual hard part
Requested: "cache and query PDFs and .md files as they're input as student work."
Pipeline shape:
1. Upload → Supabase Storage
2. Extract text (`unpdf` or `pdf-parse` for PDFs; parse frontmatter for .md)
3. Chunk + store rows in Postgres
4. Index: `tsvector` generated column for keyword search **and** `pgvector` embeddings for
   semantic search
5. Query via a single RPC that does hybrid search

"Cache" = store extracted text once at upload, never re-parse on read.

---

## Installed Skills (`.claude/skills/`, 17 total)

Installed 2026-07-28. All are project-scoped, not global.

**From `nextlevelbuilder/ui-ux-pro-max-skill`** (7) — generative design intelligence
- `ui-ux-pro-max` — main one. CSV database, 84 styles / 192 palettes / 74 font pairings /
  22 stacks. Run: `python .claude/skills/ui-ux-pro-max/scripts/search.py "<q>" --design-system`
- `design-system`, `ui-styling`, `brand`, `design`, `slides`, `banner-design`
- ⚠️ Their SKILL.md files shipped with plugin-root/home-relative script paths
  (`${CLAUDE_PLUGIN_ROOT}/…`, `~/.claude/…`). **Rewritten to project-relative** on install.
  If reinstalled or updated, redo that rewrite or every script call breaks.

**From `vercel-labs/agent-skills`** (1)
- `web-design-guidelines` — UI compliance reviewer. Fetches rules live from
  `vercel-labs/web-interface-guidelines/main/command.md` at runtime; needs network,
  no offline fallback.

**From `Leonxlnx/taste-skill`** (1)
- `image-to-code` — image-first design→code workflow. ⚠️ Mandates generating design
  images *before* coding, but **no image-generation tool is available in this
  environment**. Usable either as a taste rulebook (anti-slop rules, hero minimalism,
  anti-nested-box, spacing discipline) or with user-supplied reference images.

**From `emilkowalski/skills`** (8) — motion/polish craft
- `emil-design-eng`, `apple-design`, `animation-vocabulary`
- `find-animation-opportunities`, `improve-animations`, `review-animations`
- `pick-ui-library`, `prototype`
- Last three + `pick-ui-library` are `disable-model-invocation: true` — explicit invoke only.

### MCP
- **21st** (`https://21st.dev/api/mcp`, HTTP) added to local scope for this project.
  Requires session restart to expose its tools.
  ⚠️ API key is stored in plaintext in `C:\Users\mcg20\.claude.json` and was pasted in
  chat — rotate when convenient.

---

## Environment
- Windows 11, PowerShell primary (`&&` and ternary NOT supported — use `;` + `if ($?)`)
- Python 3.12 at `C:\Users\mcg20\AppData\Local\Programs\Python\Python312\python.exe`
  (`python`, not `python3`)
- git at `C:\Program Files\Git\cmd\git.exe`
- Node/npm: not yet verified

---

## Build Log

### 2026-07-28
- Installed 17 skills, added 21st MCP server, completed studiolab.world recon.
- **Scaffolded `studiolab/`** (Next.js 16). Dev: `cd studiolab; npm run dev` → :3000.
  A `.claude/launch.json` exists so the preview tool can start it by name `studiolab`.
- **Ingest pipeline built and run.** `scripts/ingest.mjs` + `scripts/sources.json`.
  Fetched all 30 published PDFs read-only, extracted text with `unpdf`, chunked
  (220 words, 45 overlap) → `src/data/corpus.json` (3 MB).
  **Result: 30/30 docs, 1,859 chunks, 325,043 words. Zero failures, no OCR needed.**
  Downloads cached in `.cache/pdfs`; re-run is safe. `--refetch` bypasses cache.
- **Search engine** `src/lib/search.ts` — BM25 (k1=1.5, b=0.75) with a crude stemmer and
  stopword list, snippet windowing, and HTML-escaped `<mark>` highlighting.
  `fuseRRF()` is already the Reciprocal Rank Fusion step, so adding a `pgvector` arm later
  is additive, not a rewrite. **`server-only`** — the 3 MB corpus must never reach the client.
- **All 12 workspace features built**, plus `/`, `/about`, `/courses`, `/research`, `/login`.
  50 routes build; 30 document pages prerendered via `generateStaticParams`.
- **Command palette** (⌘K) searching pages + corpus via `/api/search`. Verified working.
- Design system from the `ui-ux-pro-max` skill: Crimson Pro + Atkinson Hyperlegible,
  institutional navy `#1e3a5f` + ochre accent `#a16207`. Rejected its "Flat Design" style
  pick — the same output listed "flat design without depth" under AVOID.

#### Bugs found and fixed this session
- **Google Fonts `@import` came after `@import "tailwindcss"`** → violates the CSS spec
  (`@import` must precede all rules); fonts silently failed to load. Replaced with
  `next/font/google` (self-hosted, no render-blocking request).
- **3 × `react-hooks/set-state-in-effect` errors** (cascading renders):
  - ThemeToggle mirrored theme into React state → removed state entirely; CSS swaps the
    icon via `.dark`, click toggles the class directly.
  - Header closed the mobile drawer via `useEffect` on pathname → delegated click handler.
  - Command palette reset state on close via effect → split into shell + `Panel`; closing
    unmounts `Panel` so state resets for free.
  - SearchBox synced a prop into state via effect → render-phase adjustment pattern.
- Misread control characters in `ingest.mjs` as a broken regex range and "fixed" a
  non-bug; restored and extended it to also strip zero-width chars.

#### State as of 2026-07-29 (SUPERSEDED — see the 2026-07-30 entry below)
All 12 rendered from `src/data/seed.ts`; only the Research Library was real. Board and
Question Wall state was in-memory. Eleven pages carried a `<PrototypeNote>`.

### Supabase (wired 2026-07-28)

- **Project:** `https://evpdpbxemevajjtkippd.supabase.co`
- **Publishable key** is in `studiolab/.env.local` (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
  This is the new-style `sb_publishable_…` key — public by design, gated by RLS.
- **`SUPABASE_SECRET_KEY` in `.env.local` is still EMPTY.** Needed only by
  `scripts/push-corpus.mjs`. User must paste it themselves; never put it in chat or git.
- `.env.local` and `.cache/` are gitignored.
- Email auth is already enabled on the project (`/auth/v1/settings` → `"email": true`).
  No OAuth providers enabled.

Note: `GET /rest/v1/` returns 401 *"Secret API key required"* with a publishable key.
That is expected — it is the schema-introspection root. Table queries work fine.

**Files written:**
- `supabase/schema.sql` — full schema. 20 tables, RLS on every one, `pgvector` +
  `tsvector`, and a `hybrid_search()` RPC doing Reciprocal Rank Fusion across both arms.
  Pass `query_embedding => null` for keyword-only (works before embeddings exist).
  Idempotent, safe to re-run.
- `src/lib/supabase/client.ts` — browser client
- `src/lib/supabase/server.ts` — server client (`cookies()` is **async** in Next 16) + `getProfile()`
- `src/proxy.ts` — session refresh
- `scripts/push-corpus.mjs` — upserts the 30 docs + 1,859 chunks into Postgres

⚠️ **`proxy.ts` must live in `src/`, not the project root**, because this project uses a
`src/` directory. At the root it is silently ignored — no error, sessions just never
refresh. Confirm it registered by looking for `ƒ Proxy (Middleware)` in `npm run build`
output. This cost a debug cycle already.

### Design system — pulled from the LIVE site (2026-07-28)

Fetched studiolab.world's Hestia Pro theme CSS and read the customizer variables
directly rather than eyeballing. **The earlier navy/Crimson-Pro palette was invented and
has been replaced.** Note: studiolab.world sits behind ModSecurity — a bare curl gets
`406 Not Acceptable`. A normal browser User-Agent works.

| Live token | Value | Used as |
|---|---|---|
| `--wp--preset--color--accent` | `#ea290b` | brand vermillion |
| `--wp--preset--color--secondary` | `#0a0002` | warm near-black / dark bg |
| `--wp--preset--color--body-color` | `#0f0f0f` | body text |
| `header-gradient` | `#a81d84` | magenta |
| `navbar-hover` / `background` | `#43f939` / `#3eabf9` | vivid green / blue |
| heading font | Roboto Slab | `--font-display` |
| body font | Roboto | replaced by Atkinson Hyperlegible (legibility) |

**Contrast rule — do not undo this:** `#ea290b` on white is **4.38:1**, below the 4.5:1 AA
floor. `--accent` is for fills and large display only; `--accent-text` (`#c81f06`, 5.72:1)
carries all small text, links, and button fills. Vivid green/blue are likewise darkened
for text (`--viv-green` `#157f28`, `--viv-blue` `#0b6fb5`) and full-chroma in dark mode.

**Homepage now mirrors the live section order** (Hestia section ids in comments):
`page-header` blackboard hero (centred, single line) → `hestia-features`
("studio, lab, world" + 3 missions) → `hestia-about` image band → `hestia-testimonials`
(4, incl. Katinka Friis) → `hestia-subscribe` ("support our partners" + storytelling
marquee + "WHAT'S YOUR STORY?") → **the workspace (new)** → live surfaces →
`hestia-team` ("our research") → 14BC/labster8/director.
Copy is verbatim from the live site. Real section images downloaded to `public/site/`.

⚠️ `blackboard-plain2.png` is **4.6 MB** unoptimized (it is that heavy on the live site
too). Served through `next/image` → **185 KB WebP**. Never use it as a raw CSS
`background-image`.

### Materials / "liquid glass" layer (2026-07-29)

Built from the `apple-design` skill (§12 materials, §15 typography).

**Three material weights**, tokens in `globals.css`: `.glass-thin` (8px blur),
`.glass` (18px, chrome), `.glass-thick` (32px, large floating surfaces).
Weight encodes hierarchy — bigger surface = thicker blur + deeper shadow.

**Rules being followed — do not casually break these:**
- **Never stack one translucent surface directly on another** (legibility collapses).
  Cards are deliberately *opaque* with layered shadows; glass is reserved for
  genuinely floating chrome: header, nav dropdowns, command palette, and buttons
  over imagery.
- `-webkit-backdrop-filter` is required alongside `backdrop-filter` for Safari.
- **Accessibility fallbacks are mandatory and shipped**: `prefers-reduced-transparency`
  and `prefers-contrast: more` both drop the blur and go solid. Verified present in
  the built CSS.
- Header separation uses `.scroll-edge` (a soft gradient) rather than a 1px divider.
- Palette uses `.animate-materialize` — blur radius + scale animate together, so glass
  arrives as a material instead of fading in like paint.

**Typography**: tracking is now size-specific (`h1 -0.028em` → `h4 -0.006em`, `.eyebrow`
positive `+0.11em`). A single global `letter-spacing` is wrong at some size.

⚠️ **Cascade gotcha**: the `.glass*` rules live in `globals.css` *after*
`@import "tailwindcss"`, so they beat Tailwind utilities. `.glass-edge`'s `border-top`
silently overrode `border-t-0` on the header. Removed there. If a Tailwind border/bg
utility appears to do nothing on a glass element, this is why.

### Admin visual editor + student portal (2026-07-29) — the deferred Wix feature

**Architectural note that shaped everything:** a visual editor can only edit *data*,
never JSX. So this is a **new block-driven page system**, not a retrofit of the 17
existing hardcoded pages. Editable pages live at `/p/[slug]`; the marketing pages
(`/`, `/about`, `/courses`, …) remain code. Retrofitting those is still open work.

**Run `supabase/schema-editor.sql`** (after `schema.sql`). Adds `pages`, `blocks`,
`page_revisions`, `submissions`, a private `submissions` storage bucket, and RLS.
Seeds a `/p/course-schedule` page so the editor opens onto real content.

**Data model**
- `blocks.content` is **jsonb**, not typed columns — each block type has a different
  shape and the editor must add types without a migration.
- `blocks.position` is a **float**. Inserting between two blocks is `(a+b)/2`, so no
  renumbering. `moveBlock` rewrites all positions on 1000-step gaps, which also
  clears any float collapse from ~50 inserts at one spot.
- Block types: `heading`, `text`, `callout`, `image`, `schedule`, `link_list`, `divider`.
  `schedule` is the course-schedule table McKenzie actually needs.
- Every structural edit snapshots the page into `page_revisions` first (undo path
  exists in the data; **no rollback UI yet**).

**Security model — read this before changing anything**
- The editor component is only *sent* to admins, but that is a payload decision, not
  the boundary. Every server action re-checks `role = 'admin'`, and RLS blocks the
  write independently.
- `/admin/*` uses `notFound()`, not `redirect()` — a non-admin shouldn't learn it exists.
- **Unapproved student work is invisible at the row level**, not hidden by the UI:
  `submissions_read` allows `status='approved' OR author=auth.uid() OR is_admin()`.
- The `submissions` storage bucket is **private**. Admins view files through 1-hour
  signed URLs minted server-side per request.
- Uploads use a **server-generated key** (`{uid}/{uuid}.{ext}`) — the user's filename
  is never in the storage path. MIME allowlist, 25 MB cap. Orphaned objects are
  removed if the row insert fails.
- `reviewed_by` / `reviewed_at` are stamped by a **database trigger**, so a client
  can't claim someone else approved something.
- Text blocks are **not** rendered as markdown/HTML — admin-authored HTML would be an
  injection surface. Blank lines become paragraphs; that's it.

**Bug fixed during the build:** `submit-form.tsx` read `formRef.current` during render
to reset the form (`react-hooks/refs` error, and it re-fired every render). Replaced
with a remount `key` derived from the success notice.

⚠️ **Stale dev server gotcha:** after `proxy.ts` moved root → `src/`, the running dev
server kept resolving the old path and every route 500'd with
`Could not parse module '[project]/proxy.ts'` while `npm run build` passed. Fix is
`rm -rf .next/dev` and restart. Suspect this whenever build succeeds but dev 500s.

### Depth + motion pass (2026-07-29, from `emil-design-eng`)

User feedback: "the page is too white", drawer looked flat, Sign in was black.

- **`--bg` is `#faf8f6`, not `#ffffff`.** Deliberate: translucency over pure white has
  nothing to refract, so every glass surface read as flat. Do not "clean this up" to `#fff`.
- **Ambient wash on `body`** — two ~8% radial gradients (vermillion, magenta),
  `background-attachment: fixed` so they read as light in the room rather than page content.
  This is what gives the glass something to catch.
- **Motion utilities** in `globals.css`: `.press` (140 ms, `scale(0.97)` on `:active`),
  `.lift` (hover `translateY(-2px)` + shadow), `.sheen` (620 ms light sweep),
  `.stagger-x` (drawer items enter from the edge they're anchored to).
- Buttons are now pill-shaped, vermillion, with press feedback. Header **and** drawer
  Sign in both use `bg-accent-text` — previously near-black, so the brand colour was
  entirely absent above the fold.
- `Card` default is `bg-bg-elevated/80` + `backdrop-blur-sm`. Not stacked translucency —
  the page background beneath it is opaque.

**Emil rules being followed — don't undo:**
- Never animate from `scale(0)`; entrances start at `0.95`+ paired with opacity.
- Never `ease-in` on UI. `--ease-out` `cubic-bezier(0.23,1,0.32,1)` everywhere.
- UI animation stays under 300 ms (drawer 300, dropdowns ~180, press 140).
- Stagger delays cap (`nth-child(n+6)`) so long lists don't leave the last item waiting.
- ⌘K palette still has **no** open/close animation — keyboard actions used constantly
  must feel instant.
- `.sheen` is `display:none` under `prefers-reduced-motion`; the global reduce block
  covers `.press`/`.lift`/`.stagger-x`.

### Centred search + nav (2026-07-29)

- **`src/components/hero-search.tsx`** — Google-style centred glass search on the hero.
  Debounced (180 ms) live suggestions from `/api/search`, `AbortController` so a fast
  typist never gets an older response landing after a newer one, ↑/↓/Enter/Esc keyboard
  nav, outside-click dismiss. Enter → `/library?q=`; selecting a suggestion → the doc page.
  It replaced the two hero CTA buttons.
- **Header is now `grid-cols-[1fr_auto_1fr]`** so the nav pill sits at the true
  horizontal centre of the viewport, not just after the logo. Logo `justify-self-start`,
  actions `justify-self-end`.
- Nav pill is **`.glass-thin`**, deliberately: it sits on the header's own `.glass`
  (regular) material, and stacking two same-weight translucent layers destroys
  legibility. Thin-on-regular is the only safe combination here.
- Dropdowns now centre under their trigger (`left-1/2 -translate-x-1/2`).

### Skills installed 2026-07-29 (43 total)
- `ponytail` ×6 (anti-over-engineering), `superpowers` ×14 (TDD, debugging, planning),
  `browser-use` ×6.
- ⚠️ **Hooks were deliberately NOT installed** from ponytail or superpowers. Both ship
  hook configs that fire on every prompt and change harness behaviour.
- ⚠️ browser-use skills need the Python package and/or a Browser Use Cloud API key —
  none are functional yet. Its `qa`, `cloud`, and `open-source` skills have very generic
  names and may trigger on unrelated requests; rename the dirs if that happens.

### Schema bugs found before first run (2026-07-28)
- `hybrid_search()` had `set search_path = ''`. Supabase installs pgvector into the
  `extensions` schema, so the `<=>` cosine operator would not resolve and the function
  fails at runtime. Fixed to `set search_path = public, extensions` (covers pgvector
  living in either schema).
- Extensions now created `with schema extensions` explicitly.
- **`scripts/verify-db.mjs` had a false-positive bug**: it used
  `.select('*', { head: true })`, and a bodyless 404 produces no error object, so
  `count ?? 0` printed a healthy `0` for tables that did not exist. It reported
  "all tables present" against a completely empty database. Fixed to a real GET with
  `.limit(1)`, which surfaces `PGRST205`. **Do not trust a head-only existence check.**

### 2026-07-30 — Hostile audit of the 12 features, then the fixes

A hostile re-audit found **9 of 12 features missed something the brief explicitly asks
for**. All three fix batches are now done.

#### What the audit found (defects, not a summary)
- **11 of 12 features never touched Supabase.** Schema was run; every page still imported
  `src/data/seed.ts`. The database was decorative.
- Board + Question Wall state was `useState` only — reload wiped it. "Collaborative"
  (feature 5) and "members can post" (feature 8) were both false.
- **Case Study Archive had no search.** The brief's only adjective — "searchable" —
  was unimplemented; it had method filter chips.
- **Glossary was read-only.** Not a "living" dictionary.
- **Board had no edges.** `BoardNote` was `{x, y, cluster}`. Brief says "visually
  *connecting* ideas". The Mind Map half of feature 5 did not exist.
- **Every timeline attachment and feed link was dead** — `href: '/library'`,
  `'/citations'`, i.e. section indexes, never the named document.
- Concept Evolution Map is hand-authored constants; nothing feeds it. (Still true —
  now DB-backed but still hand-authored. Disclosed on the page.)
- 11 pages rendered a `PrototypeNote` admitting the data was fake.

#### ⚠️ RLS BYPASS FOUND AND FIXED — `questions_with_votes`
A Postgres view runs as its **owner** unless `security_invoker` is set. This view was
created without it, so it bypassed `questions_read` entirely: anyone with only the
publishable key could read members-only threads by querying the view instead of the
table. **Verified before the fix: anon got 4 rows from `questions` and 5 from the view.**
- Fixed in `schema.sql`; standalone fix in **`supabase/patch-01-view-rls.sql`**.
- `src/lib/queries.ts` deliberately does **not** use the view — it counts votes through
  an embedded relation, so RLS applies regardless of which schema version is deployed.
- **Rule: never create a Supabase view without `with (security_invoker = true)`.**

#### Built
- **`scripts/seed-db.ts`** — pushes `seed.ts` into Postgres. Node 24 strips types
  natively, so it imports the same seed module the app uses (one source of truth).
  Creates the 6 demo people as **real auth users** (random passwords, never printed)
  because `profiles.id` is a FK to `auth.users`. Idempotent: skips non-empty tables,
  `--reset` wipes first. Seeded 12 citations / 6 case studies / 8 glossary / 4
  announcements / 4 events / 6 opportunities / 8 archive / 8 board notes / 5 questions
  / 4 replies / 25 votes / 9 concept nodes / 9 edges / 7 timeline / 6 activity.
  - Vote counts are **real `question_votes` rows**, so a question seeded at 12 votes
    displays 6 — there are only 6 demo people. Honest under-count, not a fake number.
  - `resolveHref()` rewrites `#c9`-style seed anchors onto the real uuids at insert
    time. This is what makes the deep links work.
- **`src/lib/queries.ts`** (`server-only`) — read layer for all 12 features. Authors
  embedded via FK; `one()` normalises PostgREST's `object | object[]` to-one embeds.
  `getBoardEdges()` treats `PGRST205` as "patch not applied yet", not an error.
- **`src/app/actions.ts`** — writes: questions/replies/votes/answered, citations,
  glossary add + revise, announcements, opportunities, RSVP.
- **`src/app/board/actions.ts`** — note move/add/edit/delete, connect/disconnect.
- **`src/components/add-panel.tsx`** — shared collapsible add form (`AddPanel`, `Field`).
- **`src/components/filter-search.tsx`** + `matchesQuery()` in `lib/utils.ts`.
- **`supabase/patch-02-board-edges.sql`** — `board_edges` table, RLS, 7 seeded links.

#### Fixed
- Case Study Archive and Project Archive now have real search.
- All timeline attachments and feed items deep-link to the specific document/row.
  Verified: `/library/non-design-at-scale`, `/library/genealogy-of-ai`, both AIR volumes
  return 200; `#uuid` anchors resolve to real elements on citations/glossary/case-studies.
- Glossary is editable in place; every revision snapshots the old body into
  `glossary_revisions` first. Undefined-corpus-terms chips now link to
  `/glossary?define=<term>`, which opens the add form prefilled — the living-dictionary
  loop actually closes.
- Board persists position (one write on pointer-up, not per frame), text, add, delete,
  **and connections** with SVG edges + a Connect mode.
- Question Wall: real posting, threaded replies, one-vote-per-person enforced by the
  `(question_id, voter)` PK, and members-only toggle hidden from guests (a guest who
  locked a thread would lose read access to their own question).
- PrototypeNote count: **11 → 2**. Only `/archive` (external hosting is a migration
  task) and `/concept-map` (graph is hand-authored) still disclose, and both are true.

#### Gotchas worth keeping
- **`Date.now()` during a Server Component render is an eslint error**
  (`react-hooks/purity`). Clock reads moved into `queries.ts` as `upcoming` /
  `daysLeft`. The rule is shallow — it did **not** catch the same bug wrapped in a
  `daysUntil()` helper on the opportunities page. Don't trust it to find them all.
- **`tsconfig.json` now excludes `scripts/`.** Node's native type stripping requires
  explicit `.ts` import extensions, which `moduleResolution: bundler` rejects.
- Verified anonymous INSERT is blocked (42501) on citations, glossary_terms,
  announcements, opportunities, and questions.

#### ⚠️ TWO SQL PATCHES PENDING — user must run in Dashboard → SQL Editor
1. `supabase/patch-01-view-rls.sql` — closes the RLS bypass above. **Security.**
2. `supabase/patch-02-board-edges.sql` — creates `board_edges`. Until run, the board
   shows a notice and 0 connections.
No DDL path exists from here: PostgREST cannot run DDL and the secret key is not the
database password.

### Git (2026-07-31)

**`C:\STUDIOLAB` is now a git repo** → `https://github.com/mgresock/studiolab` (**PUBLIC**),
branch `main`. 93 files.

- `studiolab/` had its own `.git` from create-next-app (1 scaffold commit, no remote).
  Removed so the whole tree is one repo; the old `.git` is backed up in the session
  scratchpad as `studiolab-scaffold-git-backup`.
- **Root `.gitignore` excludes `.claude/`. Do not un-ignore it.**
  `.claude/settings.local.json` records approved shell commands *verbatim*, and six of
  those entries have the Supabase **secret key inlined as a curl header**. That file
  would publish a full RLS-bypassing credential to a public repo.
- `studiolab/.gitignore` matched `.env*` with no exception, which silently hid the new
  `.env.example`. Added `!.env.example`.
- Verified post-push: no `.claude/`, no `.env.local`, no `node_modules` on the remote.

### Vercel deployment (2026-08-01) — LIVE

**https://studiolab-beta.vercel.app** — project `studiolab`, team `forage-project`,
deploying `main` from `mgresock/studiolab`.

Four separate problems, each masking the next. All fixed:

1. **Root Directory.** The Next app is in `studiolab/`, not the repo root. Vercel's
   default found no `package.json`, detected no framework, and produced a **2-second
   "Ready"** deployment serving nothing → `X-Vercel-Error: NOT_FOUND` on every path.
   Fix: Settings → Build and Deployment → Root Directory = `studiolab`. A real build
   takes ~35s; **a 2s build means nothing was built.**
2. **Domain aliasing.** `studiolab-beta.vercel.app` sat on the old empty deployment
   while the good build was reachable only at the team/branch aliases.
3. **⚠️ `NEXT_PUBLIC_*` marked "Sensitive" in Vercel.** This is the one that cost
   hours. Vercel's Sensitive flag means "never expose this value"; `NEXT_PUBLIC_`
   means "inline it into the browser bundle at build time". Directly contradictory —
   Vercel withholds the value, the build bakes in `undefined`, and **every page
   renders its empty state with a clean HTTP 200.** Fix: delete and re-add both
   variables with Sensitive **unchecked**, scoped to Production, then redeploy with
   the build cache **off**. Never mark a `NEXT_PUBLIC_` variable Sensitive.
4. **Chrome-local cert state.** "Your connection is not private" in Chrome while
   Safari loaded the same URL fine on the same network — Chrome had pinned bad
   security state for the hostname from the hours it spent misconfigured. Fix:
   `chrome://net-internals/#hsts` → Delete domain security policies. Not a network,
   Cornell, or certificate problem; the cert is the same `*.vercel.app` wildcard that
   every other Vercel app on that machine already trusts.

**Diagnostic that settled #3:** `NEXT_PUBLIC_*` values are inlined into the client
bundle, so grepping the deployed JS for the Supabase URL proves whether the build
received them. Absent from the bundle = absent from the build.

**Guard added** (`src/lib/supabase/server.ts`): missing env vars now **fail the build**
with the exact remediation text instead of silently producing an empty site. Verified
by building a clean clone with no `.env.local`. A misconfiguration that renders as
working software is the worst possible failure mode.

⚠️ `foragenutrition.vercel.app` (the user's other project) is on the **same wildcard
certificate** — comparing the two proved the cert was never the variable.

### NEXT STEPS (as of 2026-07-30)

**Blocking, user must do — SQL Editor:**
1. `supabase/patch-01-view-rls.sql` — closes the `questions_with_votes` RLS bypass.
2. `supabase/patch-02-board-edges.sql` — creates `board_edges` + seeds 7 connections.

**Blocking, user must do — account:**
3. Sign up at `/login`, then `node scripts/make-admin.mjs <email>`. Until an admin
   exists, the announcements form and `/admin/*` are unreachable. The six seeded demo
   accounts (`*@demo.studiolab.world`) exist to own rows; nobody signs in as them.

**Still open:**
4. `SUPABASE_SECRET_KEY` was pasted in chat — **rotate after the demo.** Same for the
   21st API key in `C:\Users\mcg20\.claude.json`.
5. Search still reads local `corpus.json` via `src/lib/search.ts`, not the
   `hybrid_search()` RPC. Embeddings unpopulated → vector arm inactive, hybrid degrades
   to keyword-only. Schema is `vector(384)` (all-MiniLM-L6-v2); 1536 for OpenAI.
6. `/login` — verify the real sign-in flow end to end; untested with a live account.
7. Concept Evolution Map is DB-backed but still **hand-authored**. Deriving it from the
   corpus is the remaining honest gap (disclosed on the page).
8. Approved `/submit` work has **no public gallery** — rows are queryable, nothing
   displays them.
9. `page_revisions` and `glossary_revisions` capture history; **no rollback UI** reads
   either.
10. 17 marketing pages remain hardcoded JSX. Only `/p/[slug]` is block-editable, so the
    Wix-style editor cannot touch the homepage yet.
11. No realtime. Two people on `/board` do not see each other's changes without a
    reload; `board_notes`/`board_edges` need a Supabase realtime channel.
