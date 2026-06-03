import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { db, schema } from "../db";
import { loginUser } from "./auth.service";
import { generateId } from "./utils";

const { users } = schema;

describe("Auth Migration Integration", () => {
	it("should allow a user with legacy SHA-256 hash to login and upgrade their hash", async () => {
		const password = "legacyPassword123";
		const userId = generateId();
		const email = "legacy@example.com";
		const username = "legacyuser";

		// Manually insert a user with a legacy SHA-256 hash
		const hasher = createHash("sha256");
		hasher.update(`${password}salt`);
		const legacyHash = hasher.digest("hex");

		await db.insert(users).values({
			id: userId,
			email,
			username,
			displayName: "Legacy User",
			passwordHash: legacyHash,
			role: "user",
		});

		// Perform login
		const result = await loginUser({
			email,
			password,
		});

		expect(result.userId).toBe(userId);
		expect(result.sessionToken).toBeDefined();

		// Verify the hash has been upgraded in the database
		const updatedUser = await db.select().from(users).where(eq(users.id, userId)).get();
		expect(updatedUser?.passwordHash.startsWith("$argon2id$")).toBe(true);
		expect(updatedUser?.passwordHash).not.toBe(legacyHash);

		// Verify that they can still login with the new hash
		const secondLogin = await loginUser({
			email,
			password,
		});
		expect(secondLogin.userId).toBe(userId);
	});

	it("should reject login if legacy password is incorrect", async () => {
		const password = "legacyPassword123";
		const email = "wrong@example.com";

		const hasher = createHash("sha256");
		hasher.update(`${password}salt`);
		const legacyHash = hasher.digest("hex");

		await db.insert(users).values({
			id: generateId(),
			email,
			username: "wronguser",
			displayName: "Wrong User",
			passwordHash: legacyHash,
			role: "user",
		});

		await expect(
			loginUser({
				email,
				password: "notTheCorrectPassword",
			}),
		).rejects.toThrow("Invalid email or password");
	});
});
