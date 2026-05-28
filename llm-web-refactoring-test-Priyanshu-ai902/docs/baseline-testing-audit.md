# Baseline Testing Audit

## Coverage Gaps

- **E2E Tests**: Almost completely missing. No tests verify the full flow from browser to database.
- **Frontend Integration**: Sparse tests for TanStack Start server functions.
- **Error Scenarios**: Existing unit tests cover basic success and some failure paths, but edge cases and race conditions are not well-covered.

## Flaky Tests

- None identified during the initial `pnpm run test` run, but needs monitoring.

## Isolation Issues

- Tests currently use mocks, which is good for isolation but doesn't verify the actual database integration or gRPC communication.

## Recommendation

- Implement Playwright for E2E testing.
- Use a real SQLite database (in-memory or temporary file) for integration tests instead of mocking `drizzle-orm`.
- Add tests for cross-cutting concerns like middleware and auth.
