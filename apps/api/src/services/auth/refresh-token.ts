import { and, eq, isNull } from "drizzle-orm";
import { db, schema } from "../../db";
import { AuthenticationError } from "../../lib/errors";
import { type AuthContext, createRefreshToken, createSessionToken, validateRefreshToken } from "../../middleware/auth";
import { generateId } from "../utils";

const { refreshTokens } = schema;

export interface TokenPair {
	accessToken: string;
	refreshToken: string;
}

/**
 * Issues a new pair of tokens for a user
 */
export async function issueTokenPair(context: AuthContext, ipAddress?: string): Promise<TokenPair> {
	const accessToken = createSessionToken(context);
	const refreshToken = createRefreshToken(context);

	// Save refresh token to DB
	const expiresAt = new Date();
	expiresAt.setDate(expiresAt.getDate() + 30); // 30 days matches createRefreshToken default

	await db.insert(refreshTokens).values({
		id: generateId(),
		userId: context.userId,
		token: refreshToken,
		expiresAt,
		createdByIp: ipAddress,
	});

	return { accessToken, refreshToken };
}

/**
 * Refreshes an access token using a valid refresh token
 * Implements refresh token rotation for enhanced security
 */
export async function rotateRefreshToken(oldToken: string, ipAddress?: string): Promise<TokenPair> {
	// 1. Validate the token format and signature
	const context = validateRefreshToken(oldToken);

	// 2. Find the token in the database
	const tokenRecord = await db
		.select()
		.from(refreshTokens)
		.where(eq(refreshTokens.token, oldToken))
		.get();

	if (!tokenRecord) {
		throw new AuthenticationError("Refresh token not found");
	}

	// 3. Check if token is revoked (potential reuse attack)
	if (tokenRecord.revokedAt) {
		// If a revoked token is reused, we should revoke all tokens for this user for safety
		await revokeAllUserTokens(context.userId);
		throw new AuthenticationError("Refresh token has been revoked - security alert");
	}

	// 4. Check if expired
	if (new Date() > tokenRecord.expiresAt) {
		throw new AuthenticationError("Refresh token has expired");
	}

	// 5. Create new token pair
	const newTokens = await issueTokenPair(context, ipAddress);

	// 6. Revoke old token and link to new one
	await db
		.update(refreshTokens)
		.set({
			revokedAt: new Date(),
			replacedByToken: newTokens.refreshToken,
		})
		.where(eq(refreshTokens.id, tokenRecord.id));

	return newTokens;
}

/**
 * Revokes a specific refresh token
 */
export async function revokeRefreshToken(token: string): Promise<void> {
	await db
		.update(refreshTokens)
		.set({ revokedAt: new Date() })
		.where(eq(refreshTokens.token, token));
}

/**
 * Revokes all refresh tokens for a user (e.g., on password change or security breach)
 */
export async function revokeAllUserTokens(userId: string): Promise<void> {
	await db
		.update(refreshTokens)
		.set({ revokedAt: new Date() })
		.where(and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)));
}
