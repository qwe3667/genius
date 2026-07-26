# Xelium

A genius training app where students write theories and stories each day. Two Groq AI agents debate each theory (Defender vs Attacker), creative stories get rated, and an AI intelligence report tracks progress over time. Data is stored in Firebase Firestore.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/xelium-web run dev` — run the web app (port 19712)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only, for the users table)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- Auth DB: PostgreSQL + Drizzle ORM (users table with bcrypt passwords)
- AI: Groq SDK — two agents (Defender + Attacker) for theory debates, one for story rating and reports
- Data Storage: Firebase Firestore (theories, stories, reports, profiles) — accessed directly from the frontend
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Frontend: React + Vite, Tailwind CSS, Framer Motion, wouter

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/db/src/schema/users.ts` — users table (username/password hash)
- `artifacts/api-server/src/routes/` — auth, theories, stories, reports routes
- `artifacts/api-server/src/lib/groq.ts` — Groq client init
- `artifacts/xelium-web/src/` — React frontend

## Architecture decisions

- Groq API keys live server-side only; all AI calls go through the Express backend.
- Firebase Firestore accessed directly from the frontend (Web SDK) — no firebase-admin needed.
- Auth uses PostgreSQL + bcrypt (simple username/password, no OAuth).
- User session stored in localStorage as `xelium_user` JSON.

## Product

- **Theory Chamber** (`/theory`): Write a theory → two Groq agents debate it → saves to Firestore with rating
- **Story Chamber** (`/stories`): Write and continue multi-day stories → Groq rates creativity
- **Profile** (`/profile`): AI intelligence report, IQ estimate, streak, Super Genius badges
- **Vault** (`/vault`): Browse all saved theories and stories

## User preferences

- Design: classy, scholarly, parchment aesthetic — NOT neon or AI-slop
- Two signature colors: deep burgundy (#6B2D3E) for Theory, deep sapphire navy (#1B2A4A) for Stories
- Cursive script headings (Alex Brush), Playfair Display + Cormorant Garamond typography

## Gotchas

- After changing `lib/api-spec/openapi.yaml`, always run `pnpm --filter @workspace/api-spec run codegen` before writing route handlers.
- Firebase Firestore rules must allow reads/writes for the project — check Firebase Console if data operations fail.
- The drizzle-orm version must stay consistent — do not add firebase-admin to the api-server (it pulls a conflicting peer of drizzle-orm).

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
