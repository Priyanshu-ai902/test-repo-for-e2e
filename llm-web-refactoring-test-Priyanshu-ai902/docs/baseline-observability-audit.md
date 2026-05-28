# Baseline Observability Audit

## Existing Logging

- **API**: Uses simple `console.log` for lifecycle events (server start, bind). gRPC handlers have some `console.error` in catch blocks.
- **Frontend**: Standard browser console logging.

## Error Handling Consistency

- API handlers generally follow a pattern of returning a `success: false` response with an `error` string.
- Some service errors are re-thrown as generic `Error` objects, which might lose detail when sent over gRPC.

## Trace Propagation Gaps

- No structured tracing (like OpenTelemetry) is implemented.
- No request IDs are passed between frontend server functions and the gRPC API, making it difficult to correlate logs across services.

## Audit Logs

- An `audit_logs` table exists in the schema, which is a good baseline for administrative observability.
- Need to verify if all relevant admin actions are actually being logged.

## Recommendation

- Implement a structured logger (e.g., `pino`).
- Introduce Request IDs and pass them in gRPC metadata.
- Ensure all admin operations in `admin.handler.ts` populate the `audit_logs` table.
