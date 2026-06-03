import { describe, expect, it, vi } from "vitest";
import { createSessionToken, validateSessionToken } from "./auth";
import jwt from "jsonwebtoken";

describe("Auth Middleware", () => {
	const testContext = {
		userId: "user-123",
		username: "testuser",
		role: "user" as const,
	};

	it("should create and validate a session token", () => {
		const token = createSessionToken(testContext);
		const validated = validateSessionToken(token);
		
		expect(validated.userId).toBe(testContext.userId);
		expect(validated.username).toBe(testContext.username);
		expect(validated.role).toBe(testContext.role);
	});

	it("should include issuer and audience in the token", () => {
		const token = createSessionToken(testContext);
		const decoded = jwt.decode(token) as any;
		
		expect(decoded.iss).toBe("chirp-api");
		expect(decoded.aud).toBe("chirp-client");
	});

	it("should throw error for invalid token", () => {
		expect(() => validateSessionToken("invalid-token")).toThrow("Invalid or expired session token");
	});

	it("should throw error for token with wrong issuer", () => {
		const token = jwt.sign(testContext, "test-secret-only-for-tests-1234567890", {
			issuer: "wrong-issuer",
			audience: "chirp-client",
		});
		
		expect(() => validateSessionToken(token)).toThrow("Invalid or expired session token");
	});

	it("should throw error for token with wrong audience", () => {
		const token = jwt.sign(testContext, "test-secret-only-for-tests-1234567890", {
			issuer: "chirp-api",
			audience: "wrong-audience",
		});
		
		expect(() => validateSessionToken(token)).toThrow("Invalid or expired session token");
	});

	it("should throw error for token signed with wrong secret", () => {
		const token = jwt.sign(testContext, "wrong-secret", {
			issuer: "chirp-api",
			audience: "chirp-client",
		});
		
		expect(() => validateSessionToken(token)).toThrow("Invalid or expired session token");
	});
});
