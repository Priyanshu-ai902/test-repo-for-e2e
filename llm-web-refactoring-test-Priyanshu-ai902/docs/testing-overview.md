# Testing Overview

## Testing Strategy

The project uses Vitest for unit and integration testing.

### Test Categories

- **Unit Tests**:
    - API services (`apps/api/src/services/*.test.ts`).
    - UI components (`packages/ui/src/components/*.test.tsx`).
    - Frontend utility functions (`apps/client-user/tests/unit/utils/*.test.ts`).
- **Integration Tests (gRPC Handlers)**:
    - API gRPC handlers (`apps/api/src/grpc/handlers/__tests__/*.test.ts`). These tests mock the services to verify handler logic.
- **E2E Tests**:
    - Placeholder scripts exist in `package.json` but no specific E2E test files were identified in the initial scan.

## Test Infrastructure

- **Runner**: Vitest.
- **Mocking**: `vi.mock` is used extensively to mock database calls and service layers.
- **Coverage**: Coverage can be generated using Vitest's built-in coverage tool (not yet run in this phase).

## Running Tests

- `pnpm run test`: Runs all tests in the monorepo using Turbo.
- `pnpm run test:unit`: Runs unit tests.
- `pnpm run test:integration`: Runs integration tests.

## Identified Gaps

- Missing comprehensive E2E tests for main user flows (registration, posting, following).
- Integration tests for the frontend server functions are sparse.
- Database tests use mocks instead of a real test database (SQLite in-memory could be used).
