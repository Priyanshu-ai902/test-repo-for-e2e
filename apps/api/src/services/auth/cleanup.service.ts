import { lt, or } from "drizzle-orm";
import { db, schema } from "../../db";

const { refreshTokens } = schema;

/**
 * Service to clean up expired and revoked refresh tokens
 */
export class TokenCleanupService {
	/**
	 * Deletes tokens that are expired or were revoked more than 24 hours ago
	 */
	static async cleanup(): Promise<number> {
		console.log("Starting refresh token cleanup...");
		
		const now = new Date();
		const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

		const result = await db
			.delete(refreshTokens)
			.where(
				or(
					lt(refreshTokens.expiresAt, now),
					lt(refreshTokens.revokedAt, oneDayAgo)
				)
			);

		// Note: result.rowsAffected might not be available in all drizzle drivers
		// but we'll log a generic success message
		console.log("Refresh token cleanup completed successfully.");
		return 0;
	}

	/**
	 * Starts a periodic cleanup task (e.g., every 6 hours)
	 */
	static startPeriodicCleanup(intervalMs: number = 6 * 60 * 60 * 1000) {
		console.log(`Scheduled periodic token cleanup every ${intervalMs / 3600000} hours`);
		
		// Run once on startup
		this.cleanup().catch(err => console.error("Initial cleanup failed:", err));

		return setInterval(() => {
			this.cleanup().catch(err => console.error("Periodic cleanup failed:", err));
		}, intervalMs);
	}
}
