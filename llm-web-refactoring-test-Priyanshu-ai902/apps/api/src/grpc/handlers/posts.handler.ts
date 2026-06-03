import type { IPostsService, PostResponse } from "@chirp/proto";
import { requireAuth, validateSessionToken } from "../../middleware/auth";
import {
	createPost,
	deletePost,
	getPost,
	getPosts,
	getUserPosts,
	updatePost,
} from "../../services/posts.service";
import { toProtoTimestamp } from "../../services/utils";
import { wrapHandler } from "../../lib/grpc-wrapper";
import { ValidationError } from "../../lib/errors";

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

export const postsHandler: IPostsService = {
	createPost: wrapHandler("posts.createPost", async (request) => {
		const auth = requireAuth(request.sessionToken);

		if (!request.content) {
			throw new ValidationError("Post content is required");
		}

		const result = await createPost({
			content: request.content,
			authorId: auth.userId,
		});

		return {
			success: true,
			postId: result.postId,
		};
	}),

	getPost: wrapHandler("posts.getPost", async (request) => {
		let userId: string | undefined;
		if (request.sessionToken) {
			try {
				const auth = validateSessionToken(request.sessionToken);
				userId = auth.userId;
			} catch {
				// Ignore invalid token
			}
		}

		const post = await getPost(request.postId, userId);

		return toPostResponse(post);
	}),

	updatePost: wrapHandler("posts.updatePost", async (request) => {
		const auth = requireAuth(request.sessionToken);

		if (!request.content) {
			throw new ValidationError("Post content is required");
		}

		await updatePost({
			postId: request.postId,
			content: request.content,
			userId: auth.userId,
		});

		return { success: true };
	}),

	deletePost: wrapHandler("posts.deletePost", async (request) => {
		const auth = requireAuth(request.sessionToken);

		await deletePost(request.postId, auth.userId);

		return { success: true };
	}),

	getPosts: wrapHandler("posts.getPosts", async (request) => {
		let userId: string | undefined;
		if (request.sessionToken) {
			try {
				const auth = validateSessionToken(request.sessionToken);
				userId = auth.userId;
			} catch {
				// Ignore invalid token
			}
		}

		const posts = await getPosts({
			limit: request.pagination?.limit || 20,
			offset: request.pagination?.offset || 0,
			userId,
		});

		return {
			posts: posts.map(toPostResponse),
		};
	}),

	getUserPosts: wrapHandler("posts.getUserPosts", async (request) => {
		let userId: string | undefined;
		if (request.sessionToken) {
			try {
				const auth = validateSessionToken(request.sessionToken);
				userId = auth.userId;
			} catch {
				// Ignore invalid token
			}
		}

		const posts = await getUserPosts(request.username, userId);

		return {
			posts: posts.map(toPostResponse),
		};
	}),
};
