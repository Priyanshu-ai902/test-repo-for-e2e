import type { ILikesService } from "@chirp/proto";
import { requireAuth, validateSessionToken } from "../../middleware/auth";
import {
	getCommentLikeStatus,
	getPostLikeStatus,
	toggleCommentLike,
	togglePostLike,
} from "../../services/likes.service";
import { wrapHandler } from "../../lib/grpc-wrapper";

export const likesHandler: ILikesService = {
	togglePostLike: wrapHandler("likes.togglePostLike", async (request) => {
		const auth = requireAuth(request.sessionToken);
		const result = await togglePostLike(request.postId, auth.userId);

		return {
			success: true,
			liked: result.liked,
		};
	}),

	toggleCommentLike: wrapHandler("likes.toggleCommentLike", async (request) => {
		const auth = requireAuth(request.sessionToken);
		const result = await toggleCommentLike(request.commentId, auth.userId);

		return {
			success: true,
			liked: result.liked,
		};
	}),

	getPostLikeStatus: wrapHandler("likes.getPostLikeStatus", async (request) => {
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
			return { liked: false };
		}

		const result = await getPostLikeStatus(request.postId, userId);
		return { liked: result.liked };
	}),

	getCommentLikeStatus: wrapHandler("likes.getCommentLikeStatus", async (request) => {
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
			return { liked: false };
		}

		const result = await getCommentLikeStatus(request.commentId, userId);
		return { liked: result.liked };
	}),
};
