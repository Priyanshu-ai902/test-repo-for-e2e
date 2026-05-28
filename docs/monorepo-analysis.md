# Monorepo Analysis

## Structure

The project uses `pnpm` workspaces and Turborepo for orchestration.

### Workspace Projects

- `apps/api`: The backend service.
- `apps/client-user`: Regular user frontend.
- `apps/client-admin`: Admin frontend.
- `packages/db-schema`: Shared Drizzle schema.
- `packages/grpc-client`: Shared gRPC client logic.
- `packages/proto`: gRPC definitions and generated code.
- `packages/shared-types`: Common TypeScript types.
- `packages/ui`: Shared React components.
- `packages/typescript-config`: Base TS configs.

## Dependency Graph (High-Level)

- Both `client-user` and `client-admin` depend on:
    - `@chirp/grpc-client`
    - `@chirp/proto`
    - `@chirp/ui`
    - `@chirp/shared-types`
- `api` depends on:
    - `@chirp/db-schema`
    - `@chirp/proto`
    - `@chirp/shared-types`
- `@chirp/grpc-client` depends on:
    - `@chirp/proto`

## Build Pipeline (`turbo.json`)

- `build`: Depends on `^build` (recursive build).
- `test`: Depends on `build`.
- `lint`: Independent.
- `db:generate`, `db:migrate`, `db:seed`: Sequential database tasks.
- `proto:generate`: Independent.

## Observations

- The monorepo is well-structured with clear boundaries.
- Shared packages facilitate code reuse between the two frontend apps and the API.
- Turborepo is configured to cache builds and tests, improving CI/CD performance.
- Circular dependencies should be monitored as the project grows.
