import { describe, it, expect, beforeEach, vi } from "vitest";
import { db, schema, client } from "../src/db";
import { getHomeFeed } from "../src/services/feed.service";
import { getUser } from "../src/services/users.service";
import { getBookmarkedPosts, toggleBookmark } from "../src/services/bookmarks.service";
import { generateId, hashPassword } from "../src/services/utils";
import { sql } from "drizzle-orm";

// We'll use a custom logger to count queries
let queryCount = 0;
const queryLogger = {
    logQuery(query: string, params: unknown[]): void {
        queryCount++;
        // console.log(`SQL [${queryCount}]: ${query}`);
    }
};

// Re-initialize DB with logger for profiling
// Note: In tests, db is already mocked in setup.ts
// We need to inject our logger into the mocked db or create a new one

describe("Query Profiling", () => {
    async function setupData() {
        const { users, posts, likes, comments, follows } = schema;
        
        // Create 5 users
        const userIds = [];
        for (let i = 0; i < 5; i++) {
            const id = `user-${i}`;
            await db.insert(users).values({
                id,
                email: `user${i}@test.com`,
                username: `user${i}`,
                displayName: `User ${i}`,
                passwordHash: "hash",
                role: "user",
            });
            userIds.push(id);
        }

        const currentUser = userIds[0];
        const otherUsers = userIds.slice(1);

        // Current user follows others
        for (const otherId of otherUsers) {
            await db.insert(follows).values({
                id: generateId(),
                followerId: currentUser,
                followingId: otherId,
            });
        }

        // Each other user creates 5 posts (Total 20)
        const postIds = [];
        for (const otherId of otherUsers) {
            for (let i = 0; i < 5; i++) {
                const postId = `post-${otherId}-${i}`;
                await db.insert(posts).values({
                    id: postId,
                    content: `Post ${i} from ${otherId}`,
                    authorId: otherId,
                });
                postIds.push(postId);
            }
        }

        // Add some likes and comments to each post
        for (const postId of postIds) {
            // 3 likes
            for (let i = 0; i < 3; i++) {
                await db.insert(likes).values({
                    id: generateId(),
                    userId: userIds[i],
                    postId,
                });
            }
            // 2 comments
            for (let i = 0; i < 2; i++) {
                await db.insert(comments).values({
                    id: generateId(),
                    content: `Comment ${i}`,
                    postId,
                    authorId: userIds[i],
                });
            }
        }

        // Bookmark 10 posts
        for (let i = 0; i < 10; i++) {
            await toggleBookmark(postIds[i], currentUser);
        }

        return { currentUser, userIds, postIds };
    }

    it("Profile: Home Feed (10 posts)", async () => {
        const { currentUser } = await setupData();
        
        // Reset query count and inject logger
        // We'll use a hack to intercept queries if we can't easily re-init
        // Drizzle-orm/libsql doesn't make it easy to change logger after init
        // But we can wrap the client.execute
        const originalExecute = (client as any).execute;
        queryCount = 0;
        (client as any).execute = async (...args: any[]) => {
            queryCount++;
            return originalExecute.apply(client, args);
        };

        const feed = await getHomeFeed(currentUser, { limit: 10 });
        
        console.log(`\n--- PROFILE: Home Feed (10 posts) ---`);
        console.log(`Post count: ${feed.length}`);
        console.log(`Query count: ${queryCount}`);
        
        // Restore execute
        (client as any).execute = originalExecute;
        
        expect(feed.length).toBe(10);
    });

    it("Profile: User Profile", async () => {
        const { userIds } = await setupData();
        const targetUser = "user1";
        const requesterId = userIds[0];

        const originalExecute = (client as any).execute;
        queryCount = 0;
        (client as any).execute = async (...args: any[]) => {
            queryCount++;
            return originalExecute.apply(client, args);
        };

        const profile = await getUser(targetUser, requesterId);
        
        console.log(`\n--- PROFILE: User Profile ---`);
        console.log(`Username: ${profile.username}`);
        console.log(`Query count: ${queryCount}`);
        
        (client as any).execute = originalExecute;
    });

    it("Profile: Bookmarks (10 posts)", async () => {
        const { currentUser } = await setupData();

        const originalExecute = (client as any).execute;
        queryCount = 0;
        (client as any).execute = async (...args: any[]) => {
            queryCount++;
            return originalExecute.apply(client, args);
        };

        const bookmarks = await getBookmarkedPosts(currentUser, currentUser, 10);
        
        console.log(`\n--- PROFILE: Bookmarks (10 posts) ---`);
        console.log(`Bookmark count: ${bookmarks.length}`);
        console.log(`Query count: ${queryCount}`);
        
        (client as any).execute = originalExecute;
        
        expect(bookmarks.length).toBe(10);
    });
});
