import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { processMentions } from "./mentions.service";
import { generateId } from "./utils";
import { ValidationError, NotFoundError, AuthorizationError } from "../lib/errors";

const { posts, users, likes, comments } = schema;

export interface CreatePostInput {
	content: string;
	authorId: string;
}

export interface UpdatePostInput {
	postId: string;
	content: string;
	userId: string;
}

export interface GetPostsOptions {
	limit?: number;
	offset?: number;
	userId?: string; // For checking if liked
}

/**
 * Batch enrich posts with like counts, comment counts, and like status
 */
export async function enrichPosts<T extends { id: string }>(
	postsArray: T[],
	userId?: string,
): Promise<(T & { likeCount: number; commentCount: number; isLiked: boolean })[]> {
	if (postsArray.length === 0) {
		return [];
	}

	const postIds = postsArray.map((p) => p.id);

	// Batch fetch like counts
	const likeCounts = await db
		.select({
			postId: likes.postId,
			count: sql<number>`count(*)`,
		})
		.from(likes)
		.where(inArray(likes.postId, postIds))
		.groupBy(likes.postId);

	// Batch fetch comment counts
	const commentCounts = await db
		.select({
			postId: comments.postId,
			count: sql<number>`count(*)`,
		})
		.from(comments)
		.where(inArray(comments.postId, postIds))
		.groupBy(comments.postId);

	// Batch fetch like status for current user
	const userLikes = new Set<string>();
	if (userId) {
		const likedPosts = await db
			.select({ postId: likes.postId })
			.from(likes)
			.where(and(eq(likes.userId, userId), inArray(likes.postId, postIds)));
		
		for (const like of likedPosts) {
			if (like.postId) userLikes.add(like.postId);
		}
	}

	// Create maps for quick lookup
	const likeCountMap = new Map(likeCounts.map((c) => [c.postId!, c.count]));
	const commentCountMap = new Map(commentCounts.map((c) => [c.postId!, c.count]));

	return postsArray.map((post) => ({
		...post,
		likeCount: likeCountMap.get(post.id) || 0,
		commentCount: commentCountMap.get(post.id) || 0,
		isLiked: userLikes.has(post.id),
	}));
}

export async function createPost(input: CreatePostInput) {
	if (!input.content || input.content.length === 0) {
		throw new ValidationError("Post content is required");
	}

	if (input.content.length > 280) {
		throw new ValidationError("Post content must be 280 characters or less");
	}

	const postId = generateId();
	await db.insert(posts).values({
		id: postId,
		content: input.content,
		authorId: input.authorId,
	});

	// Process mentions and create notifications
	await processMentions(input.content, input.authorId, postId);

	return { postId };
}

export async function getPost(postId: string, userId?: string) {
	const post = await db
		.select({
			id: posts.id,
			content: posts.content,
			createdAt: posts.createdAt,
			updatedAt: posts.updatedAt,
			author: {
				id: users.id,
				username: users.username,
				displayName: users.displayName,
				avatarUrl: users.avatarUrl,
			},
		})
		.from(posts)
		.leftJoin(users, eq(posts.authorId, users.id))
		.where(eq(posts.id, postId))
		.get();

	if (!post) {
		throw new NotFoundError("Post not found");
	}

	const enriched = await enrichPosts([post], userId);
	return enriched[0];
}

export async function updatePost(input: UpdatePostInput) {
	if (!input.content || input.content.length === 0) {
		throw new ValidationError("Post content is required");
	}

	if (input.content.length > 280) {
		throw new ValidationError("Post content must be 280 characters or less");
	}

	const post = await db.select().from(posts).where(eq(posts.id, input.postId)).get();

	if (!post) {
		throw new NotFoundError("Post not found");
	}

	if (post.authorId !== input.userId) {
		throw new AuthorizationError("You can only edit your own posts");
	}

	// Check edit window (5 minutes)
	const now = Date.now();
	const postTime = post.createdAt.getTime();
	if (now - postTime > 300000) {
		throw new ValidationError("Edit window has expired (5 minutes)");
	}

	await db
		.update(posts)
		.set({
			content: input.content,
			updatedAt: new Date(),
		})
		.where(eq(posts.id, input.postId));

	return { success: true };
}

export async function deletePost(postId: string, userId: string) {
	const post = await db.select().from(posts).where(eq(posts.id, postId)).get();

	if (!post) {
		throw new NotFoundError("Post not found");
	}

	if (post.authorId !== userId) {
		throw new AuthorizationError("You can only delete your own posts");
	}

	await db.delete(posts).where(eq(posts.id, postId));

	return { success: true };
}

export async function getPosts(options: GetPostsOptions = {}) {
	const limit = options.limit || 20;
	const offset = options.offset || 0;

	const result = await db
		.select({
			id: posts.id,
			content: posts.content,
			createdAt: posts.createdAt,
			updatedAt: posts.updatedAt,
			author: {
				id: users.id,
				username: users.username,
				displayName: users.displayName,
				avatarUrl: users.avatarUrl,
			},
		})
		.from(posts)
		.leftJoin(users, eq(posts.authorId, users.id))
		.orderBy(desc(posts.createdAt))
		.limit(limit)
		.offset(offset);

	return enrichPosts(result, options.userId);
}

export async function getUserPosts(username: string, userId?: string) {
	const user = await db.select().from(users).where(eq(users.username, username)).get();

	if (!user) {
		throw new NotFoundError("User not found");
	}

	const result = await db
		.select({
			id: posts.id,
			content: posts.content,
			createdAt: posts.createdAt,
			updatedAt: posts.updatedAt,
			author: {
				id: users.id,
				username: users.username,
				displayName: users.displayName,
				avatarUrl: users.avatarUrl,
			},
		})
		.from(posts)
		.leftJoin(users, eq(posts.authorId, users.id))
		.where(eq(posts.authorId, user.id))
		.orderBy(desc(posts.createdAt));

	return enrichPosts(result, userId);
}
