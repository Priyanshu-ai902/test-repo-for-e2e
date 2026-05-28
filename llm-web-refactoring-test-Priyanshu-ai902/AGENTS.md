# AI-Assisted Development & Agentic Workflow

This document outlines the development workflow and coding rules for AI-assisted tools (Gemini CLI, Claude Code, Cursor, Copilot) in the Chirp monorepo.

## General Rules

- **Understand First:** Before generating code, inspect existing patterns in the workspace. Read `GEMINI.md` files and existing implementations (e.g., `apps/api/src/services` for backend logic, `apps/client-user/src/components` for UI).
- **Incremental Edits:** Prefer surgical, incremental changes over full-file rewrites. This reduces context noise and makes review easier.
- **Type Safety:** The project is strictly TypeScript. Always define proper types/interfaces. Utilize `@chirp/shared-types` for cross-boundary types.
- **Shared Code:** Logic used by multiple apps belongs in `packages/`. 
    - Database schemas: `packages/db-schema`
    - gRPC definitions: `packages/proto`
    - UI components: `packages/ui`
- **Linting & Formatting:** We use **Biome**. Run `pnpm lint:fix` or `pnpm format` before finishing a task. Never disable lint rules without an explicit reason.
- **Tooling:** Use `turbo` for project-wide tasks (e.g., `pnpm build`, `pnpm test`).

## AI Workflow

1. **Research & Map:** Use `grep_search` and `glob` to find relevant files and symbols. Validate your assumptions about how a feature works before implementing changes.
2. **Break it Down:** Divide large features into smaller, verifiable execution steps. 
3. **Draft Strategy:** State your implementation plan clearly before acting.
4. **Iterative Debugging:** If a test fails or a build breaks, diagnose the root cause incrementally. Don't just spray-and-pray fixes.
5. **Verify:** Always run relevant tests (`vitest` for unit/integration, `playwright` for E2E) to verify changes. A task is not complete until it passes validation.

## Backend (API)

- **Framework:** [Elysia](https://elysiajs.com/) for HTTP and [gRPC](https://grpc.io/) for service communication.
- **Database:** [Drizzle ORM](https://orm.drizzle.team/) with SQLite (LibSQL).
    - Use `db.select().from(table).where(...).get()` for single rows.
    - Keep services in `apps/api/src/services` and handlers in `apps/api/src/grpc/handlers`.
- **Error Handling:** Use custom error classes from `apps/api/src/lib/errors.ts`. Always use `async/await` with proper `try/catch` or Elysia's error handlers.
- **API Validation:** Ensure gRPC messages match the `.proto` definitions in `packages/proto/protos`.

## Frontend (Client)

- **Framework:** React 19 + [TanStack](https://tanstack.com/) (Router, Query, Start).
- **Styling:** [StyleX](https://stylexjs.com/). Avoid TailwindCSS; use StyleX for all component styling.
- **Responsive Design:** Follow mobile-first practices. Use StyleX media queries for responsiveness.
- **Components:** Create modular, reusable components in `packages/ui` or the local `components/` directory.
- **Typed Responses:** Always use types generated from protos or defined in `shared-types` when fetching data.

## Debugging & Verification

- **Tests:** 
    - Unit/Integration: `pnpm test` or `turbo run test`.
    - E2E: `pnpm test:e2e`.
- **Assumptions:** If a piece of code depends on a specific environment variable or external service, verify its existence/state before proceeding.
- **Readability:** Prioritize clean, readable code over clever hacks. Add concise comments for non-obvious logic.
