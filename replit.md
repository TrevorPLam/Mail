# Mail

A feature-rich email application that competes with Gmail and Proton Mail. Users get a full inbox experience with threaded messages, folders, labels, contacts, compose/reply/forward, search, and per-folder stats.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/email-app run dev` — run the frontend (port varies)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL`, `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PUBLISHABLE_KEY`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS v4, shadcn/ui, react-resizable-panels, wouter, Framer Motion
- Auth: Replit-managed Clerk (email/password + Google SSO)
- API: Express 5 (contract-first OpenAPI)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/db/src/schema/` — DB schema (threads, messages, labels, message_labels, contacts, drafts)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/email-app/src/` — React frontend
- `artifacts/email-app/src/App.tsx` — Router + Clerk provider
- `artifacts/email-app/src/components/layout.tsx` — Main three-column layout

## Architecture decisions

- Contract-first OpenAPI: all API types come from `openapi.yaml` → Orval codegen → typed hooks. Never hand-write types that codegen produces.
- All routes are scoped to the authenticated `userId` from Clerk — no cross-user data leakage.
- Thread-based email model: messages belong to threads; the inbox shows thread summaries with the latest message.
- Moving to trash is soft delete; deleting from trash is hard delete.
- Draft auto-save: frontend saves drafts via `useCreateDraft`/`useUpdateDraft`; sending a draft creates a real message and deletes the draft.

## Product

- **Inbox**: Threaded message list, folder navigation (inbox, sent, drafts, spam, trash, starred), unread counts
- **Compose**: New message with to/cc/bcc, subject, body, auto-save drafts
- **Thread view**: Full conversation with reply and forward inline
- **Labels**: Create, color, assign to messages
- **Contacts**: Full address book with search, create/edit/delete
- **Search**: Search across subject, body, sender
- **Stats**: Live unread counts per folder shown in sidebar

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After any `openapi.yaml` change, run `pnpm --filter @workspace/api-spec run codegen` before touching frontend or backend code.
- Body schema naming in OpenAPI must be entity-shaped (`MessageInput`, not `CreateMessageBody`) to avoid TS2308 collisions from Orval.
- Clerk auth is cookie-based for web — do NOT add Authorization headers. 401s mean cookies/session not loaded yet.
- The `tailwindcss({ optimize: false })` in `vite.config.ts` is required for Clerk themes to work correctly in production.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
