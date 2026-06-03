import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./utils";
import { createHash } from "crypto";

describe("Utils: Password Hashing", () => {
	describe("hashPassword", () => {
		it("should hash a password using Argon2id", async () => {
			const password = "password123";
			const hash = await hashPassword(password);
			
			expect(hash.startsWith("$argon2id$")).toBe(true);
			expect(hash).not.toContain(password);
		});

		it("should produce different hashes for the same password", async () => {
			const password = "password123";
			const hash1 = await hashPassword(password);
			const hash2 = await hashPassword(password);
			
			expect(hash1).not.toBe(hash2);
		});
	});

	describe("verifyPassword", () => {
		it("should verify an Argon2id hash", async () => {
			const password = "password123";
			const hash = await hashPassword(password);
			
			const { valid, needsUpgrade } = await verifyPassword(password, hash);
			expect(valid).toBe(true);
			expect(needsUpgrade).toBe(false);
		});

		it("should verify a legacy SHA-256 hash and signal upgrade", async () => {
			const password = "password123";
			// Manually create legacy hash
			const hasher = createHash("sha256");
			hasher.update(password + "salt");
			const legacyHash = hasher.digest("hex");
			
			const { valid, needsUpgrade } = await verifyPassword(password, legacyHash);
			expect(valid).toBe(true);
			expect(needsUpgrade).toBe(true);
		});

		it("should reject invalid password for Argon2id hash", async () => {
			const password = "password123";
			const hash = await hashPassword(password);
			
			const { valid } = await verifyPassword("wrongpassword", hash);
			expect(valid).toBe(false);
		});

		it("should reject invalid password for legacy hash", async () => {
			const password = "password123";
			const hasher = createHash("sha256");
			hasher.update(password + "salt");
			const legacyHash = hasher.digest("hex");
			
			const { valid } = await verifyPassword("wrongpassword", legacyHash);
			expect(valid).toBe(false);
		});
	});
});
