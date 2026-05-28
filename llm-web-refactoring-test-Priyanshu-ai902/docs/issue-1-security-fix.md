# Issue 1: Security Hardening - Auth & Session Management

## Changes Implemented

### 1. Secure Password Hashing
- Replaced legacy SHA-256 hashing with **Argon2id**.
- Production parameters: `memoryCost: 65536`, `timeCost: 3`, `parallelism: 4`.
- Test parameters (optimized for speed): `memoryCost: 1024`, `timeCost: 1`, `parallelism: 1`.
- Implementation located in `apps/api/src/services/utils.ts`.

### 2. Backward-Compatible Lazy Migration
- Implemented automatic hash upgrade during login.
- When a user logs in with a valid legacy hash, it is automatically re-hashed with Argon2id and updated in the database.
- Logic implemented in `apps/api/src/services/auth.service.ts` and `verifyPassword` in `utils.ts`.

### 3. JWT Security Hardening
- Removed fallback JWT secret.
- Enforced requirement for `GRPC_JWT_SECRET` environment variable.
- Centralized JWT verification and signing in `apps/api/src/middleware/auth.ts`.
- Added explicit issuer (`chirp-api`) and audience (`chirp-client`) verification.

### 4. Comprehensive Testing
- Added `apps/api/src/services/auth_security.test.ts` covering:
    - Argon2id parameter verification.
    - Lazy migration success and failure cases.
    - JWT spoofing resistance (wrong secret, wrong issuer/audience, 'none' algorithm).
- Verified that all 150+ existing tests pass.

## Verification Results
- `pnpm run build`: Success
- `pnpm run test`: All tests passed (including new security suite)
- Manual check: Seeded users correctly use Argon2id hashes.

## Future Maintenance
- Ensure `GRPC_JWT_SECRET` is provided in all deployment environments.
- Periodically review Argon2id parameters as hardware evolves.
