import type { IBookmarksService } from "@chirp/proto";
import { requireAuth, validateSessionToken } from "../../middleware/auth";
import {
	getBookmarkedPosts,
	getBookmarkStatus,
	toggleBookmark,
} from "../../services/bookmarks.service";
import { toProtoTimestamp } from "../../services/utils";
import { wrapHandler } from "../../lib/grpc-wrapper";

export const bookmarksHandler: IBookmarksService = {
	toggleBookmark: wrapHandler("bookmarks.toggleBookmark", async (request) => {
		const auth = requireAuth(request.sessionToken);
		const result = await toggleBookmark(request.postId, auth.userId);

		return {
			success: true,
			bookmarked: result.bookmarked,
		};
	}),

	getBookmarkStatus: wrapHandler("bookmarks.getBookmarkStatus", async (request) => {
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
			return { bookmarked: false };
		}

		const result = await getBookmarkStatus(request.postId, userId);
		return { bookmarked: result.bookmarked };
	}),

	getBookmarkedPosts: wrapHandler("bookmarks.getBookmarkedPosts", async (request) => {
		const auth = requireAuth(request.sessionToken);
		const posts = await getBookmarkedPosts(
			auth.userId,
			auth.userId,
			request.limit || 20,
			request.offset || 0,
		);

		return {
			posts: posts.map((post) => ({
				id: post.id,
				content: post.content,
				createdAt: toProtoTimestamp(post.createdAt),
				updatedAt: toProtoTimestamp(post.updatedAt),
				author: post.author
					? {
							id: post.author.id,
							username: post.author.username,
							displayName: post.author.displayName,
							avatarUrl: post.author.avatarUrl || undefined,
						}
					: undefined,
				likeCount: post.likeCount,
				commentCount: post.commentCount,
				isLiked: post.isLiked,
			})),
		};
	}),
};
