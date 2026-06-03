import type { GrpcSessionPayload } from "@chirp/shared-types";
import jwt from "jsonwebtoken";
import { AuthenticationError, AuthorizationError } from "../lib/errors";

const JWT_SECRET = process.env.GRPC_JWT_SECRET;
const JWT_ISSUER = process.env.JWT_ISSUER || "chirp-api";
const JWT_AUDIENCE = process.env.JWT_AUDIENCE || "chirp-client";

if (!JWT_SECRET) {
	if (process.env.NODE_ENV !== "test") {
		console.error("CRITICAL: GRPC_JWT_SECRET environment variable is not set!");
		process.exit(1);
	}
	// This branch only hit in tests if the setup file didn't set it
	throw new AuthenticationError("GRPC_JWT_SECRET environment variable is required");
}

const SECRET = JWT_SECRET;
const REFRESH_SECRET = process.env.REFRESH_TOKEN_SECRET || `${SECRET}_refresh`;

export interface AuthContext {
	userId: string;
	username: string;
	role: "user" | "admin" | "moderator";
}

/**
 * Validates a session token and returns the auth context
 */
export function validateSessionToken(token: string): AuthContext {
	try {
		const decoded = jwt.verify(token, SECRET, {
			issuer: JWT_ISSUER,
			audience: JWT_AUDIENCE,
		}) as GrpcSessionPayload;

		return {
			userId: decoded.userId,
			username: decoded.username,
			role: decoded.role,
		};
	} catch (_error) {
		throw new AuthenticationError("Invalid or expired session token");
	}
}

/**
 * Validates a refresh token
 */
export function validateRefreshToken(token: string): AuthContext {
	try {
		const decoded = jwt.verify(token, REFRESH_SECRET, {
			issuer: JWT_ISSUER,
			audience: JWT_AUDIENCE,
		}) as GrpcSessionPayload;

		return {
			userId: decoded.userId,
			username: decoded.username,
			role: decoded.role,
		};
	} catch (_error) {
		throw new AuthenticationError("Invalid or expired refresh token");
	}
}

/**
 * Creates a session token (access token)
 */
export function createSessionToken(
	context: AuthContext,
	expiresInSeconds: number = 15 * 60, // 15 minutes for access token
): string {
	return jwt.sign(
		{
			userId: context.userId,
			username: context.username,
			role: context.role,
		},
		SECRET,
		{
			expiresIn: expiresInSeconds,
			issuer: JWT_ISSUER,
			audience: JWT_AUDIENCE,
		},
	);
}

/**
 * Creates a refresh token
 */
export function createRefreshToken(
	context: AuthContext,
	expiresInSeconds: number = 30 * 24 * 60 * 60, // 30 days for refresh token
): string {
	return jwt.sign(
		{
			userId: context.userId,
			username: context.username,
			role: context.role,
		},
		REFRESH_SECRET,
		{
			expiresIn: expiresInSeconds,
			issuer: JWT_ISSUER,
			audience: JWT_AUDIENCE,
		},
	);
}

/**
 * Requires authentication - throws if token is invalid
 */
export function requireAuth(token: string | undefined): AuthContext {
	if (!token) {
		throw new AuthenticationError("Authentication required");
	}
	return validateSessionToken(token);
}

/**
 * Requires admin or moderator role
 */
export function requireAdmin(context: AuthContext): void {
	if (context.role !== "admin" && context.role !== "moderator") {
		throw new AuthorizationError("Admin access required");
	}
}

/**
 * Requires admin role specifically
 */
export function requireSuperAdmin(context: AuthContext): void {
	if (context.role !== "admin") {
		throw new AuthorizationError("Super admin access required");
	}
}

export { JWT_SECRET };
