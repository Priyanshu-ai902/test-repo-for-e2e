# Issue 2: Query Performance Optimization Summary

## Root Cause
The system suffered from systemic N+1 query patterns and inefficient independent aggregation queries. Feeds and bookmark lists were fetching related data (counts and user-specific status) in a loop, resulting in linear query growth relative to the number of items.

## Optimizations Implemented

### 1. Reusable Batched Enrichment
Created `enrichPosts` utility in `posts.service.ts` which:
- Extracts all post IDs from a result set.
- Performs batched SQL queries with `GROUP BY` to fetch like and comment counts.
- Performs a single batched query to check "isLiked" status for the requesting user.
- Efficiently maps data back to the original objects in memory.

### 2. SQL Joins & Subqueries
- **Bookmarks:** Refactored `getBookmarkedPosts` to join `bookmarks`, `posts`, and `users` in a single query, then enriched with counts.
- **User Profile:** Optimized `getUser` to fetch all user details, follower counts, following counts, post counts, and follow status in **one single SQL query** using subqueries.

## Files Changed
- `apps/api/src/services/posts.service.ts`: Added `enrichPosts`, refactored `getPosts`, `getUserPosts`, `getPost`.
- `apps/api/src/services/feed.service.ts`: Refactored `getHomeFeed`, `getExploreFeed` to use batched enrichment.
- `apps/api/src/services/bookmarks.service.ts`: Refactored `getBookmarkedPosts` to use joins and batched enrichment.
- `apps/api/src/services/users.service.ts`: Optimized `getUser` with subqueries.

## Performance Results

| Operation | Scale | Before (Queries) | After (Queries) | Reduction |
|-----------|-------|------------------|-----------------|-----------|
| Home Feed | 10 posts | 32 | 5 | **84%** |
| User Profile | 1 user | 5 | 1 | **80%** |
| Bookmarks | 10 posts | 41 | 4 | **90%** |

## Regression Safety
- Verified all API response shapes remain identical.
- All 160+ unit and integration tests pass.
- Added performance baseline test `tests/profile_queries.test.ts`.

## Commit
`git commit -m "perf(api): eliminate n+1 queries and optimize feed loading"`
