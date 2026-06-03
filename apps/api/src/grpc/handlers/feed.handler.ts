import type { IFeedService, PostResponse } from "@chirp/proto";
import { wrapHandler } from "../../lib/grpc-wrapper";
import { requireAuth, validateSessionToken } from "../../middleware/auth";
import { getExploreFeed, getHomeFeed } from "../../services/feed.service";
import { toProtoTimestamp } from "../../services/utils";

function toPostResponse(post: any): PostResponse {
	return {
		id: post.id,
		content: post.content,
		createdAt: toProtoTimestamp(post.createdAt),
		updatedAt: toProtoTimestamp(post.updatedAt),
		author: post.author
			? {
					id: post.author.id || "",
					username: post.author.username || "",
					displayName: post.author.displayName || "",
					avatarUrl: post.author.avatarUrl || undefined,
				}
			: { id: "", username: "", displayName: "" },
		likeCount: post.likeCount || 0,
		commentCount: post.commentCount || 0,
		isLiked: post.isLiked || false,
	};
}

export const feedHandler: IFeedService = {
	getHomeFeed: wrapHandler("feed.getHomeFeed", async (request) => {
		const auth = requireAuth(request.sessionToken);
		const posts = await getHomeFeed(auth.userId, {
			limit: request.pagination?.limit || 20,
			offset: request.pagination?.offset || 0,
		});

		return {
			posts: posts.map(toPostResponse),
		};
	}),

	getExploreFeed: wrapHandler("feed.getExploreFeed", async (request) => {
		let userId: string | undefined;
		if (request.sessionToken) {
			try {
				const auth = validateSessionToken(request.sessionToken);
				userId = auth.userId;
			} catch {
				// Ignore invalid token for public access
			}
		}

		const posts = await getExploreFeed({
			limit: request.pagination?.limit || 20,
			offset: request.pagination?.offset || 0,
			userId,
		});

		return {
			posts: posts.map(toPostResponse),
		};
	}),
};
