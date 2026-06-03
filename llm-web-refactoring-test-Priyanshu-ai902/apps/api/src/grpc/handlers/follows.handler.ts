import type { IFollowsService } from "@chirp/proto";
import { requireAuth, validateSessionToken } from "../../middleware/auth";
import {
	getFollowerCount,
	getFollowingCount,
	getFollowStatus,
	toggleFollow,
} from "../../services/follows.service";
import { wrapHandler } from "../../lib/grpc-wrapper";

export const followsHandler: IFollowsService = {
	toggleFollow: wrapHandler("follows.toggleFollow", async (request) => {
		const auth = requireAuth(request.sessionToken);
		const result = await toggleFollow(request.username, auth.userId);

		return {
			success: true,
			following: result.following,
		};
	}),

	getFollowStatus: wrapHandler("follows.getFollowStatus", async (request) => {
		let userId: string | undefined;
		if (request.sessionToken) {
			try {
				const auth = validateSessionToken(request.sessionToken);
				userId = auth.userId;
			} catch {
				// Ignore
			}
		}

		if (!userId) {
			return { following: false };
		}

		const result = await getFollowStatus(request.username, userId);
		return { following: result.following };
	}),

	getFollowerCount: wrapHandler("follows.getFollowerCount", async (request) => {
		const result = await getFollowerCount(request.username);
		return { count: result.count };
	}),

	getFollowingCount: wrapHandler("follows.getFollowingCount", async (request) => {
		const result = await getFollowingCount(request.username);
		return { count: result.count };
	}),
};
