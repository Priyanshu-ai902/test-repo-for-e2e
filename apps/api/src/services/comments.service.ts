import { and, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { processMentions } from "./mentions.service";
import { createNotification } from "./notifications.service";
import { generateId } from "./utils";

const { comments, users, likes, posts } = schema;

export interface CreateCommentInput {
	postId: string;
	content: string;
	authorId: string;
	parentId?: string;
}

/**
 * Batch enrich comments with like counts and like status
 */
export async function enrichComments<T extends { id: string }>(
	commentsArray: T[],
	userId?: string,
): Promise<(T & { likeCount: number; isLiked: boolean })[]> {
	if (commentsArray.length === 0) {
		return [];
	}

	const commentIds = commentsArray.map((c) => c.id);

	// Batch fetch like counts
	const likeCounts = await db
		.select({
			commentId: likes.commentId,
			count: sql<number>`count(*)`,
		})
		.from(likes)
		.where(inArray(likes.commentId, commentIds))
		.groupBy(likes.commentId);

	// Batch fetch like status for current user
	const userLikes = new Set<string>();
	if (userId) {
		const likedComments = await db
			.select({ commentId: likes.commentId })
			.from(likes)
			.where(and(eq(likes.userId, userId), inArray(likes.commentId, commentIds)));

		for (const like of likedComments) {
			if (like.commentId) userLikes.add(like.commentId);
		}
	}

	const likeCountMap = new Map(likeCounts.map((c) => [c.commentId!, c.count]));

	return commentsArray.map((comment) => ({
		...comment,
		likeCount: likeCountMap.get(comment.id) || 0,
		isLiked: userLikes.has(comment.id),
	}));
}

export async function createComment(input: CreateCommentInput) {
	if (!input.content || input.content.length === 0) {
		throw new Error("Comment content is required");
	}

	// Verify post exists
	const post = await db.select().from(posts).where(eq(posts.id, input.postId)).get();

	if (!post) {
		throw new Error("Post not found");
	}

	// If parentId provided, verify parent comment exists
	if (input.parentId) {
		const parentComment = await db
			.select()
			.from(comments)
			.where(eq(comments.id, input.parentId))
			.get();

		if (!parentComment) {
			throw new Error("Parent comment not found");
		}

		// Only allow one level of nesting
		if (parentComment.parentId) {
			throw new Error("Cannot reply to a reply");
		}
	}

	const commentId = generateId();
	await db.insert(comments).values({
		id: commentId,
		content: input.content,
		postId: input.postId,
		authorId: input.authorId,
		parentId: input.parentId || null,
	});

	// Create notification for post author
	await createNotification({
		userId: post.authorId,
		type: "comment",
		actorId: input.authorId,
		postId: input.postId,
		commentId,
	});

	// Process mentions and create notifications
	await processMentions(input.content, input.authorId, input.postId, commentId);

	return { commentId };
}

export async function getPostComments(postId: string, userId?: string) {
	// Get all comments for the post in one query (including replies)
	const allComments = await db
		.select({
			id: comments.id,
			content: comments.content,
			createdAt: comments.createdAt,
			parentId: comments.parentId,
			author: {
				id: users.id,
				username: users.username,
				displayName: users.displayName,
				avatarUrl: users.avatarUrl,
			},
		})
		.from(comments)
		.leftJoin(users, eq(comments.authorId, users.id))
		.where(eq(comments.postId, postId));

	if (allComments.length === 0) {
		return [];
	}

	// Batch enrich all comments with like info
	const enrichedComments = await enrichComments(allComments, userId);

	// Build the nested structure (one level deep as per business rules)
	const topLevelComments = enrichedComments.filter((c) => !c.parentId);
	const replies = enrichedComments.filter((c) => c.parentId);

	return topLevelComments.map((comment) => ({
		...comment,
		replies: replies
			.filter((r) => r.parentId === comment.id)
			.map((r) => ({ ...r, replies: [] })),
	}));
}

export async function deleteComment(commentId: string, userId: string) {
	const comment = await db.select().from(comments).where(eq(comments.id, commentId)).get();

	if (!comment) {
		throw new Error("Comment not found");
	}

	if (comment.authorId !== userId) {
		throw new Error("You can only delete your own comments");
	}

	await db.delete(comments).where(eq(comments.id, commentId));

	return { success: true };
}
