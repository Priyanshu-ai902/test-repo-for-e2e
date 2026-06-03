import { eq } from "drizzle-orm";
import { db, schema } from "../db";
import { AuthenticationError, ConflictError, NotFoundError } from "../lib/errors";
import type { AuthContext } from "../middleware/auth";
import { issueTokenPair } from "./auth/refresh-token";
import { generateId, hashPassword, verifyPassword } from "./utils";

const { users } = schema;

export interface RegisterInput {
	email: string;
	username: string;
	displayName: string;
	password: string;
	ipAddress?: string;
}

export interface LoginInput {
	email: string;
	password: string;
	ipAddress?: string;
}

export async function registerUser(input: RegisterInput) {
	// Check if email already exists
	const existingEmail = await db.select().from(users).where(eq(users.email, input.email)).get();

	if (existingEmail) {
		throw new ConflictError("User with this email already exists");
	}

	// Check if username already exists
	const existingUsername = await db
		.select()
		.from(users)
		.where(eq(users.username, input.username))
		.get();

	if (existingUsername) {
		throw new ConflictError("Username already taken");
	}

	// Hash password
	const passwordHash = await hashPassword(input.password);

	// Create user
	const userId = generateId();
	await db.insert(users).values({
		id: userId,
		email: input.email,
		username: input.username,
		displayName: input.displayName,
		passwordHash,
		role: "user",
	});

	// Create token pair
	const { accessToken, refreshToken } = await issueTokenPair(
		{
			userId,
			username: input.username,
			role: "user",
		},
		input.ipAddress,
	);

	return { userId, accessToken, refreshToken };
}

export async function loginUser(input: LoginInput) {
	// Find user by email
	const user = await db.select().from(users).where(eq(users.email, input.email)).get();

	if (!user) {
		throw new AuthenticationError("Invalid email or password");
	}

	// Check if user is banned
	if (user.bannedAt) {
		throw new AuthenticationError(`Account banned: ${user.bannedReason || "No reason provided"}`);
	}

	// Verify password
	const { valid, needsUpgrade } = await verifyPassword(input.password, user.passwordHash);
	if (!valid) {
		throw new AuthenticationError("Invalid email or password");
	}

	// Lazy migration: upgrade legacy hash to Argon2id
	if (needsUpgrade) {
		const newHash = await hashPassword(input.password);
		await db.update(users).set({ passwordHash: newHash }).where(eq(users.id, user.id));
		console.log(`Successfully upgraded password hash for user: ${user.username}`);
	}

	// Create token pair
	const { accessToken, refreshToken } = await issueTokenPair(
		{
			userId: user.id,
			username: user.username,
			role: user.role as AuthContext["role"],
		},
		input.ipAddress,
	);

	return { userId: user.id, accessToken, refreshToken };
}

export async function getCurrentUser(userId: string) {
	const user = await db
		.select({
			id: users.id,
			email: users.email,
			username: users.username,
			displayName: users.displayName,
			avatarUrl: users.avatarUrl,
			bio: users.bio,
			role: users.role,
			createdAt: users.createdAt,
		})
		.from(users)
		.where(eq(users.id, userId))
		.get();

	if (!user) {
		throw new NotFoundError("User not found");
	}

	return user;
}
