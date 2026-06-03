import { createHash } from "node:crypto";
import { hash, verify } from "argon2";

/**
 * Generate a simple ID
 */
export function generateId(): string {
	return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Hash password using legacy SHA-256 (internal use only for migration)
 */
async function hashPasswordLegacy(password: string): Promise<string> {
	const hash = createHash("sha256");
	hash.update(`${password}salt`);
	return hash.digest("hex");
}

/**
 * Hash password using Argon2id
 */
export async function hashPassword(password: string): Promise<string> {
	// Use faster parameters in tests to avoid timeouts
	const isTest = process.env.NODE_ENV === "test";
	return hash(password, {
		type: 2, // argon2id
		memoryCost: isTest ? 1024 : 65536,
		timeCost: isTest ? 1 : 3,
		parallelism: isTest ? 1 : 4,
	});
}

/**
 * Verify password against hash, supporting both legacy SHA-256 and Argon2id
 */
export async function verifyPassword(
	password: string,
	hashedPassword: string,
): Promise<{
	valid: boolean;
	needsUpgrade: boolean;
}> {
	// Detect Argon2 hash (usually starts with $argon2)
	if (hashedPassword.startsWith("$argon2")) {
		const valid = await verify(hashedPassword, password);
		return { valid, needsUpgrade: false };
	}

	// Fallback to legacy SHA-256
	const legacyHash = await hashPasswordLegacy(password);
	const valid = legacyHash === hashedPassword;
	return { valid, needsUpgrade: valid };
}

/**
 * Convert Date to protobuf Timestamp
 */
export function toProtoTimestamp(date: Date): { seconds: bigint; nanos: number } {
	const ms = date.getTime();
	return {
		seconds: BigInt(Math.floor(ms / 1000)),
		nanos: (ms % 1000) * 1000000,
	};
}

/**
 * Convert protobuf Timestamp to Date
 */
export function fromProtoTimestamp(timestamp: { seconds: bigint; nanos: number }): Date {
	return new Date(Number(timestamp.seconds) * 1000 + timestamp.nanos / 1000000);
}
