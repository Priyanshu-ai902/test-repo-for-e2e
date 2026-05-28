# Phase 0 Summary: Repository Audit and Engineering Baseline

## Architecture Understanding

The Chirp project is a gRPC-powered social media monorepo. It features a centralized gRPC API (`apps/api`) that serves two frontend applications (`apps/client-user` and `apps/client-admin`). Shared logic is encapsulated in packages under `packages/`.

### Key Technologies
- **Monorepo**: pnpm workspaces, Turborepo.
- **Backend**: Node.js, gRPC, Elysia (health checks), Drizzle ORM, SQLite.
- **Frontend**: TanStack Start (Vite, TanStack Router), StyleX.
- **Communication**: gRPC with `protobuf-ts`.
- **Testing**: Vitest.

## Major Risk Areas

1. **N+1 Query Issues**: Critical performance bottleneck in feed and list operations.
2. **Weak Password Hashing**: SHA-256 with static salt is insecure for production.
3. **Build Configuration**: API package does not emit build artifacts, causing Turbo cache warnings and potentially complicating deployment.
4. **Testing Coverage**: Significant gaps in E2E and frontend integration testing.

## Security Concerns
- Static salt for password hashing.
- Fallback JWT secret in code.
- Role-based access control needs thorough verification.

## Performance Concerns
- Linear slowdown in feeds due to N+1 queries.
- Potential for high database connection overhead if not pooled correctly (using `@libsql/client`).

## Current Metrics
- **Query Counts**: ~40-60 queries for a 20-post feed.
- **Test Coverage**: High for API services, Low for UI and E2E.
- **Build Time**: ~1.5 - 2 minutes for full project build.

## Planned Strategies for Later Phases
- **Phase 1**: Refactor `feed.service.ts` to use aggregated SQL queries.
- **Phase 2**: Implement `argon2` or `bcrypt` for password hashing.
- **Phase 3**: Set up Playwright for E2E testing.
- **Phase 4**: Add structured logging and request ID propagation.

## Conclusion
The codebase is well-organized but has typical "early-stage" technical debt in performance and security. The monorepo structure is solid and provides a good foundation for the requested refactorings.
