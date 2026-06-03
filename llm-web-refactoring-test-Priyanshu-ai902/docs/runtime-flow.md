# Runtime Flow

## API Initialization

1. `apps/api/src/index.ts` starts.
2. `startGrpcServer` is called (from `src/grpc/server.ts`).
3. gRPC server binds to `0.0.0.0:50051` (default).
4. All services (`AuthService`, `PostsService`, etc.) are registered with their handlers.
5. Elysia HTTP server starts on port `3001` (default) for health checks.

## Frontend Initialization (TanStack Start)

1. Application starts in SSR mode.
2. Router initializes.
3. Auth state is checked via session token in cookies.
4. Server functions are ready to handle requests.

## Typical Request Flow (e.g., Creating a Post)

1. **Client Side**: User enters text and clicks "Post".
2. **Client Side**: `createPost` server function is invoked.
3. **Network**: Request sent to TanStack Start server endpoint.
4. **Server Side (Frontend)**: `createPost` handler executes.
5. **Server Side (Frontend)**: `requireGrpcSessionToken()` validates the user has a token.
6. **Server Side (Frontend)**: `getGrpcClient().posts.createPost(...)` is called.
7. **Network (gRPC)**: Call made to `apps/api`.
8. **API gRPC Handler**: `postsHandler.createPost` receives the request.
9. **API Service**: `createPost` service (in `src/services/posts.service.ts`) is called.
10. **Database**: `db.insert(posts).values(...)` executes.
11. **API gRPC Handler**: Returns `success: true` and `postId`.
12. **Server Side (Frontend)**: Returns response to client.
13. **Client Side**: UI updates (e.g., redirects or clears form).

## Error Handling

- gRPC handlers use `try-catch` blocks and return `success: false` with an `error` message in the response object for predictable errors.
- Unexpected errors might be thrown, which are caught by the gRPC framework or the TanStack Start server function wrapper.
- Frontend server functions throw `Error` if the gRPC response indicates failure.
