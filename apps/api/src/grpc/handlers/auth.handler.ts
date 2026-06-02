import type { IAuthService } from "@chirp/proto";
import { validateSessionToken } from "../../middleware/auth";
import { getCurrentUser, loginUser, registerUser } from "../../services/auth.service";
import { toProtoTimestamp } from "../../services/utils";
import { wrapHandler } from "../../lib/grpc-wrapper";
import { ValidationError } from "../../lib/errors";

export const authHandler: IAuthService = {
	register: wrapHandler("auth.register", async (request) => {
		if (!request.email || !request.username || !request.password) {
			throw new ValidationError("Missing required registration fields");
		}

		const result = await registerUser({
			email: request.email,
			username: request.username,
			displayName: request.displayName,
			password: request.password,
		});

		return {
			success: true,
			userId: result.userId,
			sessionToken: result.sessionToken,
		};
	}),

	login: wrapHandler("auth.login", async (request) => {
		if (!request.email || !request.password) {
			throw new ValidationError("Email and password are required");
		}

		const result = await loginUser({
			email: request.email,
			password: request.password,
		});

		return {
			success: true,
			userId: result.userId,
			sessionToken: result.sessionToken,
		};
	}),

	logout: wrapHandler("auth.logout", async (_request) => {
		// With JWT, logout is handled client-side by removing the token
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
