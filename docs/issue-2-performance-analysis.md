# Issue 2: Performance Analysis - SQL Query Profiling

## Initial Query Counts (Before Optimization)

| Operation | Scale | Total Queries | Root Cause |
|-----------|-------|---------------|------------|
| Home Feed Loading | 10 posts | 32 | N+1 (3 queries per post) |
| User Profile Page | 1 user | 5 | Multiple independent count queries |
| Bookmarks Page | 10 posts | 41 | N+1 (4 queries per post) |

## Identified Anti-Patterns

### 1. N+1 Query Pattern in Feeds
Both `getHomeFeed` and `getExploreFeed` fetch a list of posts and then iterate through them to fetch counts (likes, comments) and check if the current user has liked the post.
- **File:** `apps/api/src/services/feed.service.ts`
- **Impact:** Query count grows linearly with the number of posts (`3N + 2`). For 50 posts, this would be 152 queries.

### 2. Excessive Queries in Bookmarks
The `getBookmarkedPosts` function fetches bookmark IDs and then, for each ID, performs 4 separate queries to get post details, like count, comment count, and like status.
- **File:** `apps/api/src/services/bookmarks.service.ts`
- **Impact:** Even worse than the feed, as it performs `4N + 1` queries. For 50 bookmarks, this would be 201 queries.

### 3. Independent Aggregation Queries for Profile
The `getUser` profile function performs 3 separate `count(*)` queries for followers, following, and posts, plus a separate existence check for the follow status.
- **File:** `apps/api/src/services/users.service.ts`
- **Impact:** While not an N+1 (since it's a single user), it's still 5 round-trips to the database for a single page load.

## Root Cause Analysis
The current implementation favors a "fetch-then-enrich" pattern in the application layer. While this keeps the code simple, it completely ignores the power of SQL joins and grouped aggregations. Each "enrichment" step triggers a new round-trip to the database, which is the most expensive part of most operations.

## Scalability Impact
At 1,000 active users, a single home feed load could trigger 32,000 queries. This will quickly saturate the database connection pool and lead to high latency and eventual system failure under moderate load.

## Recommended Optimizations
1. **Batching:** Use SQL joins to fetch post details, author details, and counts in a single query.
2. **Grouped Aggregations:** Use `LEFT JOIN` combined with `GROUP BY` to calculate likes and comments for all posts in a result set at once.
3. **Subqueries or Common Table Expressions (CTEs):** To efficiently handle complex aggregations without multiplying rows (which can happen with multiple joins).
4. **Reusable Enrichment Utility:** Create a pattern to enrich multiple posts with counts and status in a single batch.
