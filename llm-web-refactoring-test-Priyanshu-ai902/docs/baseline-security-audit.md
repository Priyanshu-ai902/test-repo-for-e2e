# Baseline Security Audit

## Password Handling

- **Current Implementation**: SHA-256 with a hardcoded static salt (`"salt"`).
- **Risk**: High. SHA-256 is too fast and susceptible to brute-force attacks. Static salts do not prevent rainbow table attacks across different users if they have the same password.
- **Recommendation**: Use a modern, slow-hashing algorithm like `argon2` or `bcrypt` with unique per-user salts.

## Session Handling

- **Current Implementation**: JWT with a fallback secret key in the code.
- **Risk**: Moderate. If the environment variable `GRPC_JWT_SECRET` is not set, it uses a predictable secret.
- **Recommendation**: Ensure the secret is never hardcoded and throw an error if it's missing in production-like environments.

## Client/API Trust Assumptions

- **Current Implementation**: The API trusts the `sessionToken` provided in gRPC requests.
- **Validation**: Role-based checks (`requireAdmin`, `requireSuperAdmin`) are present in some handlers but should be verified for consistency across all sensitive operations.

## Sensitive Logging

- No sensitive information (like passwords or tokens) was found in log statements during the initial audit, but this should be continuously monitored.

## Missing Validation

- **Current Implementation**: Input validation is done via gRPC message structures and some manual checks in services.
- **Recommendation**: Implement more rigorous schema validation for all inputs, possibly using Zod or similar libraries before passing data to services.
