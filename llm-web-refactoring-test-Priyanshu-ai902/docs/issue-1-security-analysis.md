# Issue 1: Security Analysis

## 1. Insecure Password Hashing

### Vulnerability
Passwords are hashed using SHA-256 with a static salt (`"salt"`).

### Affected Files
- `apps/api/src/services/utils.ts`

### Why it's insecure
- **SHA-256 is too fast**: Modern hardware can compute millions of SHA-256 hashes per second, making brute-force attacks highly effective.
- **Static Salt**: Using the same salt for all users means that two users with the same password will have the same hash. It also allows attackers to use rainbow tables precomputed with that specific salt to quickly crack hashes.
- **Lack of Cost Factor**: SHA-256 is not designed for password hashing and lacks a configurable work factor (cost) to adapt to increasing hardware performance.

### Exploitation Scenario
An attacker who gains read access to the database (e.g., via SQL injection or a leaked backup) can quickly crack most user passwords using off-the-shelf cracking tools and precomputed rainbow tables.

### Severity
**Critical**

---

## 2. Weak Trust Establishment (JWT)

### Vulnerability
The system uses JWTs for session management with several flaws:
1. **Hardcoded Fallback Secret**: `JWT_SECRET` falls back to a hardcoded string if the environment variable is missing.
2. **Blind Trust of JWT Claims**: The API trusts the `role` claim in the JWT without further verification.
3. **No Issuer/Audience Validation**: JWTs lack `iss` and `aud` claims.

### Affected Files
- `apps/api/src/middleware/auth.ts`

### Why it's insecure
- **Hardcoded Secret**: If an attacker knows the hardcoded secret (which is in the source code), they can forge JWTs for any user and any role.
- **Role Escalation**: Since the `role` is trusted directly from the JWT, a forged token can easily grant `admin` privileges.

### Exploitation Scenario
1. An attacker identifies the hardcoded JWT secret from the source code.
2. The attacker crafts a JWT with `userId` of an existing user and `role: "admin"`.
3. The attacker uses this token to call admin-only gRPC endpoints, gaining full control over the platform.

### Severity
**Critical**

---

## 3. Proposed Fix Strategy

### Phase 1B: Password Security Fix
- **Algorithm**: Implement Argon2id (using `hash` and `verify` from a library like `argon2`).
- **Lazy Migration**: 
    1. During login, check the hash format.
    2. If it's the legacy SHA-256 hash, verify it using the old method.
    3. If verification succeeds, immediately re-hash the password using Argon2id and update the database record.
    4. New registrations will exclusively use Argon2id.

### Phase 1C: Trust Establishment Fix
- **Secret Management**: Remove the hardcoded fallback secret. The application should fail to start if `GRPC_JWT_SECRET` is missing in production.
- **Centralized Validation**: Ensure `validateSessionToken` is robust.
- **Role Verification**: Consider if critical admin actions should re-verify the user's role against the database, or at least ensure the JWT is properly signed with a strong, unique secret.
- **JWT Claims**: Add `iss` and `aud` claims to the JWT to prevent misuse in different contexts.
