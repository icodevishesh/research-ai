# Rival IQ — competitor content intelligence UI

Next.js (App Router) · TypeScript · Tailwind (inline utilities) · Zustand

## Run

```bash
npm install
npm run dev
```

## Palette

| Token | Hex | Use |
| --- | --- | --- |
| `ink` | `#000000` | page background |
| `ink-soft` | `#1A1A1A` | cards / surfaces |
| `brand` | `#7E00CC` | primary fills, buttons |
| `brand-light` | `#C057FF` | accents, highlights, gradients |

Font: Roboto via `next/font/google`.

## Performance practices used

- **Pagination** — `ContentTable` (8 per page, sort + platform filter)
- **Caching** — in-memory server cache in `app/api/research/route.ts` (10 min TTL) and a client cache in the Zustand store
- **useCallback / useMemo** — handlers in `PromptBar`, `Sidebar`, `ContentTable`; derived data in `ReportView`, `ProgressCard`, `ContentTable`
- **React.memo** — every panel and list row
- **Lazy loading + Suspense** — report tabs loaded with `React.lazy` inside `<Suspense>` (skeleton fallback)
- **Zustand** — `store/research.ts` (selectors per field, `useShallow` for grouped reads, `persist` for history and saved ideas)

## Connecting Apify

The API currently returns deterministic demo data (badge shows "Demo data").
Implement `runApifyResearch` in `lib/apify.ts` and set `APIFY_TOKEN`; the route
switches to it automatically.
