# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

Single-page marketing/landing site for 프랜시스파커 동탄 (Francis Parker Dongtan), an English kindergarten, with a consultation inquiry form that saves to Supabase Postgres. UI copy and code comments are in Korean — keep new copy and comments in Korean to match.

## Commands

```bash
npm run dev          # Next dev server on :3000 (also the "dev" entry in .claude/launch.json)
npm run build
npm run lint         # eslint (flat config, next core-web-vitals + typescript)
npm run db:generate  # drizzle-kit: generate SQL migration from drizzle/schema.ts
npm run db:migrate   # apply migrations in drizzle/migrations to DATABASE_URL
npm run db:push      # push schema directly without a migration file
npm run db:studio
```

There is no test suite. Type-check with `npx tsc --noEmit`.

Setup: copy `.env.example` to `.env` and fill in the Supabase password. `DATABASE_URL` points at the Supabase **transaction pooler** (port 6543), which is why `src/db/index.ts` uses `postgres(..., { prepare: false })` — keep that. `src/db/index.ts` throws at import time if `DATABASE_URL` is missing. `drizzle.config.ts` loads `.env` itself via `process.loadEnvFile` since drizzle-kit runs outside Next.

## Stack notes

- Next.js 16 (App Router) + React 19 — see AGENTS.md: read `node_modules/next/dist/docs/` before using Next APIs. `next.config.ts` enables `cacheComponents` and `partialPrefetching`; route prop types use the global helpers (e.g. `LayoutProps<"/">`).
- Tailwind CSS v4 is wired through the `@tailwindcss/turbopack` loader in `next.config.ts` (there is no PostCSS config). Theme tokens live in `@theme inline` in `src/app/globals.css` and come from the school's BI guide: use `brand`, `brand-700`, `brand-50`, `gold`, `beige`, `silver`, `warmgray`, `cream`, `ink` and fonts `font-sans` (Nanum Gothic), `font-serif` (Crimson Pro), `font-myeongjo` rather than arbitrary colors. Brand images are under `public/brand/`.
- Path alias `@/*` → `src/*`. The Drizzle schema lives outside `src`, so it is imported relatively (`../../drizzle/schema`).

## Inquiry form architecture

The form's validation rules are defined once and enforced in three layers that must stay in sync:

1. `src/lib/inquiry.ts` — shared `validateInquiry` / `normalizeInquiry` and limits (`MESSAGE_MIN`/`MESSAGE_MAX`, name/email/phone rules). Used by both client and server.
2. `src/app/contact-form.tsx` (client component) — validates on submit, auto-formats phone numbers, contains a hidden honeypot field `website`, and calls the server action.
3. `src/app/actions.ts` (`"use server"` `submitInquiry`) — treats input as untrusted, silently returns `{ ok: true }` when the honeypot is filled, re-validates, and inserts via Drizzle. Returns `{ ok, errors?, message? }` which the client maps back to field errors.
4. `drizzle/schema.ts` — `inquiries` table with matching CHECK constraints (non-blank name, message length 10–1000) and RLS enabled with no policies, so the table is reachable only through the server-side Drizzle connection, not the Supabase public API.

After a successful insert, `submitInquiry` schedules `notifyNewInquiry` (`src/lib/notify.ts`) with `after()`, which emails the admin through Resend (`RESEND_API_KEY`, `INQUIRY_NOTIFY_TO` — comma-separated, optional `RESEND_FROM`). The email sets `replyTo` to the inquirer. A missing key or a failed send only logs; it never fails the submission.

When changing a field or limit, update all of these and generate a new migration (`npm run db:generate`) rather than editing existing files in `drizzle/migrations/`.

The admin page `/admin` (`src/app/admin/`) lists and searches inquiries. Clicking a row opens a native `<dialog>` modal (`inquiry-row.tsx`) prefilled from the row's data, where the inquiry can be edited or deleted. There is no separate detail route. The edit form (`edit-form.tsx`) reuses the same `validateInquiry`. The admin page has **no authentication**, which the user chose on purpose. DB reads live in `admin/data.ts` and call `connection()`, so they run at request time inside `<Suspense>`, which Cache Components requires. Mutations in `admin/actions.ts` call `refresh()` after an update or delete, so the list re-renders behind the modal.

`src/app/page.tsx` is the whole landing page (nav anchors `#philosophy`, `#programs`, `#admission`, `#contact`), with content driven by constant arrays at the top of the file.
