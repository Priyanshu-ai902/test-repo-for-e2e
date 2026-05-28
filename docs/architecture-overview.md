# Architecture Overview

## System Architecture

The project is a monorepo containing a gRPC-based API, two frontend applications (User and Admin), and shared packages.

### Component Diagram

- **API (`apps/api`)**: gRPC server built with Node.js and Elysia (for health checks). It handles business logic, database access, and gRPC service definitions.
- **Client User (`apps/client-user`)**: TanStack Start application for regular users. It interacts with the gRPC API via server functions.
- **Client Admin (`apps/client-admin`)**: TanStack Start application for administrators and moderators.
- **Shared Packages (`packages/`)**:
    - `@chirp/db-schema`: Drizzle ORM schema definitions and types.
    - `@chirp/grpc-client`: Shared gRPC client logic for frontend applications.
    - `@chirp/proto`: Protobuf definitions and generated TypeScript code.
    - `@chirp/shared-types`: Common types used across the monorepo.
    - `@chirp/ui`: Shared React component library.
    - `@chirp/typescript-config`: Shared TypeScript configurations.

## Database Access Patterns

- **ORM**: Drizzle ORM is used for all database interactions.
- **Database**: SQLite (local file).
- **Schema**: Centralized in `@chirp/db-schema`.
- **Migrations**: Managed by Drizzle Kit in `apps/api`.

## gRPC Architecture

- **Definitions**: Service and message definitions are in `.proto` files in `packages/proto`.
- **Code Generation**: `protobuf-ts` is used to generate TypeScript client and server code.
- **Communication**: Frontend applications use a gRPC client to communicate with the API. Since gRPC-web is not explicitly used, TanStack Start's server functions act as a proxy, calling the gRPC API directly from the server-side of the frontend apps.

## Request Lifecycle

1. User interacts with the UI in `apps/client-user` or `apps/client-admin`.
2. UI calls a TanStack Start `createServerFn`.
3. `createServerFn` executes on the server-side of the frontend app.
4. `createServerFn` retrieves the session token from cookies.
5. `createServerFn` uses the gRPC client to call the gRPC API.
6. gRPC API handler receives the request, validates the session token.
7. gRPC API handler calls a service method.
8. Service method interacts with the database via Drizzle ORM.
9. Result is returned back through the gRPC API and server function to the UI.

## Auth Flow

- **Session Management**: JWT-based session tokens.
- **Token Storage**: Stored in HTTP-only cookies in the frontend applications.
- **Validation**: API validates the JWT in every protected gRPC call.
- **Roles**: User, Admin, Moderator roles supported.

## Logging Strategy

- Basic console logging in the API.
- Audit logs table for administrative actions.
