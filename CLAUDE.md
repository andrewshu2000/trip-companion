# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm dev          # Start development server
pnpm build        # Production build (TypeScript errors ignored by config)
pnpm lint         # Run ESLint
pnpm start        # Start production server
```

> The project uses `pnpm`. TypeScript build errors are suppressed in `next.config.mjs` — type-check manually with `tsc --noEmit` when needed.

## Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
```

## Architecture

**Tabitomo** is a real-time collaborative trip planning app. Users create or join trips via 6-character access codes (no auth). Trip data lives in Supabase (PostgreSQL) with real-time CDC subscriptions for live collaboration.

### Stack
- **Next.js App Router** with server + client component split
- **Supabase** for database and real-time subscriptions (`@supabase/supabase-js` + `@supabase/ssr`)
- **shadcn/ui** (new-york style, neutral base) over Radix UI primitives
- **Tailwind CSS v4** via `@tailwindcss/postcss`
- **Zustand** for global state, **react-hook-form** + **Zod** for forms
- **@dnd-kit** for drag-and-drop reordering in itinerary

### Route Structure

```
/                          → Create or join a trip (home)
/trip/[tripId]             → Dashboard overview
/trip/[tripId]/itinerary   → Day-by-day itinerary with drag-drop
/trip/[tripId]/expenses    → Expense tracking with settlement calc
/trip/[tripId]/checklist   → Task checklist with member assignment
```

`/app/trip/[tripId]/layout.tsx` is a **server component** that fetches trip + member data once and passes it to all children. Feature pages (itinerary, expenses, checklist) fetch their initial data server-side, then hydrate client components that subscribe to real-time updates.

### Key Patterns

**Server/Client split**: Layout and page files are server components that fetch data and pass it as props to client components (e.g. `<ItineraryView initialDays={days} />`).

**Real-time**: `hooks/use-realtime.ts` wraps Supabase channel subscriptions. Client components call this hook to receive live PostgreSQL CDC events and update local state.

**Supabase clients**: `lib/supabase/client.ts` exports a browser singleton; `lib/supabase/server.ts` exports a cookie-based server client. Always use the server client in server components/route handlers.

**Expense settlement**: `lib/utils/settlement.ts` implements `calculateMemberBalances()` and `simplifyDebts()` (greedy algorithm to minimize transaction count).

**Forms**: All add/edit operations use Dialog components (e.g. `expense-dialog.tsx`, `day-dialog.tsx`) with react-hook-form + Zod validation.

**Identity**: Members are identified by a `memberId` stored in `localStorage` — no authentication system.

### Type Definitions

All shared types are in `lib/types.ts`: `Trip`, `Member`, `ItineraryDay`, `ItineraryItem`, `Expense`, `ExpenseSplit`, `ChecklistItem`.

### shadcn/ui

Components live in `components/ui/`. Add new shadcn components with:
```bash
pnpm dlx shadcn@latest add <component>
```
Path alias `@/*` maps to the repo root.
