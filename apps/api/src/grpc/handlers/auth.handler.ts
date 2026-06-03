import type { IAuthService } from "@chirp/proto";
import { ValidationError } from "../../lib/errors";
import { wrapHandler } from "../../lib/grpc-wrapper";
import { validateSessionToken } from "../../middleware/auth";
import { loginSchema, registerSchema, validate } from "../../middleware/validation";
import { rotateRefreshToken } from "../../services/auth/refresh-token";
import { getCurrentUser, loginUser, registerUser } from "../../services/auth.service";
import { toProtoTimestamp } from "../../services/utils";

export const authHandler: IAuthService = {
	register: wrapHandler("auth.register", async (request) => {
		const validated = validate(registerSchema, {
			email: request.email,
			username: request.username,
			displayName: request.displayName,
			password: request.password,
		});

		const result = await registerUser(validated);

		return {
			success: true,
			userId: result.userId,
			accessToken: result.accessToken,
			refresh_token: result.refreshToken,
		};
	}),

	login: wrapHandler("auth.login", async (request) => {
		const validated = validate(loginSchema, {
			email: request.email,
			password: request.password,
		});

		const result = await loginUser(validated);

		return {
			success: true,
			userId: result.userId,
			accessToken: result.accessToken,
			refresh_token: result.refreshToken,
		};
	}),

	refreshToken: wrapHandler("auth.refreshToken", async (request) => {
		if (!request.refreshToken) {
			throw new ValidationError("Refresh token is required");
		}

		const result = await rotateRefreshToken(request.refreshToken);

		return {
			success: true,
			userId: "", // User ID not strictly needed for this response in current proto
			accessToken: result.accessToken,
			refresh_token: result.refreshToken,
		};
	}),

	logout: wrapHandler("auth.logout", async (_request) => {
		// In a full implementation, we might want to revoke the refresh token here
		return { success: true };
	}),

	getCurrentUser: wrapHandler("auth.getCurrentUser", async (request) => {
		if (!request.sessionToken) {
			throw new ValidationError("Session token is required");
		}
		const auth = validateSessionToken(request.sessionToken);
		const user = await getCurrentUser(auth.userId);

		return {
			id: user.id,
			email: user.email,
			username: user.username,
			displayName: user.displayName,
			avatarUrl: user.avatarUrl || undefined,
			bio: user.bio || undefined,
			role: user.role,
			createdAt: toProtoTimestamp(user.createdAt),
		};
	}),

	validateSession: wrapHandler("auth.validateSession", async (request) => {
		if (!request.sessionToken) {
			return {
				valid: false,
				userId: "",
				username: "",
				role: "",
			};
		}

		try {
			const auth = validateSessionToken(request.sessionToken);
			return {
				valid: true,
				userId: auth.userId,
				username: auth.username,
				role: auth.role,
			};
		} catch {
			return {
				valid: false,
				userId: "",
				username: "",
				role: "",
			};
		}
	}),
};
