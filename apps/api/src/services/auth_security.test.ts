import { describe, expect, it, vi, beforeEach } from "vitest";
import { loginUser, registerUser } from "./auth.service";
import { hashPassword, verifyPassword } from "./utils";
import { createSessionToken, validateSessionToken } from "../middleware/auth";
import { db, schema } from "../db";
import { eq } from "drizzle-orm";
import { createHash } from "crypto";
import jwt from "jsonwebtoken";

const { users } = schema;

describe("Auth Security & Migration", () => {
	const password = "secure-password-123";
	const email = "security@test.com";
	const username = "securityuser";

	beforeEach(async () => {
		// Clean up user if it exists
		await db.delete(users).where(eq(users.email, email));
	});

	describe("Password Hashing (Argon2id)", () => {
		it("should use Argon2id with recommended parameters (or fast test parameters)", async () => {
			const hash = await hashPassword(password);
			// In tests we use m=1024, t=1, p=1
			// In production we use m=65536, t=3, p=4
			expect(hash).toMatch(/^\$argon2id\$v=19\$m=(1024|65536),t=(1|3),p=(1|4)\$/);
		});

		it("should fail validation for incorrect password", async () => {
			const hash = await hashPassword(password);
			const { valid } = await verifyPassword("wrong-password", hash);
			expect(valid).toBe(false);
		});
	});

	describe("Lazy Migration", () => {
		it("should migrate legacy SHA-256 hash to Argon2id upon successful login", async () => {
			// 1. Create a user with a legacy SHA-256 hash
			const userId = `legacy-${Date.now()}`;
			const legacyHasher = createHash("sha256");
			legacyHasher.update(password + "salt");
			const legacyHash = legacyHasher.digest("hex");

			await db.insert(users).values({
				id: userId,
				email,
				username,
				displayName: "Legacy User",
				passwordHash: legacyHash,
				role: "user",
			});

			// 2. Verify it's a legacy hash
			const userBefore = await db.select().from(users).where(eq(users.id, userId)).get();
			expect(userBefore?.passwordHash).toBe(legacyHash);
			expect(userBefore?.passwordHash.startsWith("$argon2id$")).toBe(false);

			// 3. Login - this should trigger migration
			await loginUser({ email, password });

			// 4. Verify hash is now Argon2id
			const userAfter = await db.select().from(users).where(eq(users.id, userId)).get();
			expect(userAfter?.passwordHash).not.toBe(legacyHash);
			expect(userAfter?.passwordHash.startsWith("$argon2id$")).toBe(true);
			
			// 5. Verify it still works with the same password
			const { valid } = await verifyPassword(password, userAfter!.passwordHash);
			expect(valid).toBe(true);
		});

		it("should NOT migrate hash if password is incorrect", async () => {
			const userId = `legacy-fail-${Date.now()}`;
			const legacyHasher = createHash("sha256");
			legacyHasher.update(password + "salt");
			const legacyHash = legacyHasher.digest("hex");

			await db.insert(users).values({
				id: userId,
				email: "fail@test.com",
				username: "failuser",
				displayName: "Fail User",
				passwordHash: legacyHash,
				role: "user",
			});

			// Try login with wrong password
			await expect(loginUser({ email: "fail@test.com", password: "wrong-password" }))
				.rejects.toThrow("Invalid email or password");

			// Verify hash is still legacy
			const userAfter = await db.select().from(users).where(eq(users.id, userId)).get();
			expect(userAfter?.passwordHash).toBe(legacyHash);
		});
	});

	describe("JWT Spoofing & Protection", () => {
		const testContext = {
			userId: "user-123",
			username: "testuser",
			role: "user" as const,
		};

		it("should reject token signed with a different secret", () => {
			const spoofedToken = jwt.sign(testContext, "another-secret", {
				issuer: "chirp-api",
				audience: "chirp-client",
			});
			
			expect(() => validateSessionToken(spoofedToken)).toThrow("Invalid or expired session token");
		});

		it("should reject token with 'none' algorithm", () => {
			// jsonwebtoken doesn't easily let you sign with 'none' unless you use specific options,
			// but we can manually craft one or use the library's features if possible.
			// Most modern JWT libraries reject 'none' by default if a secret is expected.
			const token = jwt.sign(testContext, "test-secret-only-for-tests-1234567890", { algorithm: 'HS256' });
			const parts = token.split('.');
			const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
			const noneToken = `${header}.${parts[1]}.`;

			expect(() => validateSessionToken(noneToken)).toThrow("Invalid or expired session token");
		});

		it("should reject token with incorrect issuer/audience", () => {
			const badIssToken = jwt.sign(testContext, "test-secret-only-for-tests-1234567890", {
				issuer: "malicious-api",
				audience: "chirp-client",
			});
			expect(() => validateSessionToken(badIssToken)).toThrow("Invalid or expired session token");

			const badAudToken = jwt.sign(testContext, "test-secret-only-for-tests-1234567890", {
				issuer: "chirp-api",
				audience: "malicious-client",
			});
			expect(() => validateSessionToken(badAudToken)).toThrow("Invalid or expired session token");
		});
	});
});
