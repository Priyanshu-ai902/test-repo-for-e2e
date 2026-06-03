import type { INotificationsService } from "@chirp/proto";
import { requireAuth } from "../../middleware/auth";
import {
	deleteNotification,
	getUnreadCount,
	getUserNotifications,
	markAllAsRead,
	markAsRead,
} from "../../services/notifications.service";
import { toProtoTimestamp } from "../../services/utils";
import { wrapHandler } from "../../lib/grpc-wrapper";

export const notificationsHandler: INotificationsService = {
	getNotifications: wrapHandler("notifications.getNotifications", async (request) => {
		const auth = requireAuth(request.sessionToken);
		const notifications = await getUserNotifications(
			auth.userId,
			request.limit || 20,
			request.offset || 0,
		);

		return {
			notifications: notifications.map((n) => ({
				id: n.id,
				type: n.type,
				read: n.read,
				actor: n.actor
					? {
							id: n.actor.id,
							username: n.actor.username,
							displayName: n.actor.displayName,
							avatarUrl: n.actor.avatarUrl || undefined,
						}
					: undefined,
				postId: n.postId || undefined,
				commentId: n.commentId || undefined,
				postContent: n.postContent || undefined,
				commentContent: n.commentContent || undefined,
				createdAt: toProtoTimestamp(n.createdAt),
			})),
		};
	}),

	getUnreadCount: wrapHandler("notifications.getUnreadCount", async (request) => {
		const auth = requireAuth(request.sessionToken);
		const result = await getUnreadCount(auth.userId);
		return { count: result.count };
	}),

	markAsRead: wrapHandler("notifications.markAsRead", async (request) => {
		const auth = requireAuth(request.sessionToken);
		await markAsRead(request.notificationId, auth.userId);
		return { success: true };
	}),

	markAllAsRead: wrapHandler("notifications.markAllAsRead", async (request) => {
		const auth = requireAuth(request.sessionToken);
		await markAllAsRead(auth.userId);
		return { success: true };
	}),

	deleteNotification: wrapHandler("notifications.deleteNotification", async (request) => {
		const auth = requireAuth(request.sessionToken);
		await deleteNotification(request.notificationId, auth.userId);
		return { success: true };
	}),
};
