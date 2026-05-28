# Baseline Performance Audit

## N+1 Query Candidates

- **`feed.service.ts`**: Both `getHomeFeed` and `getExploreFeed` suffer from N+1 query issues. For each post in the feed, multiple additional queries are made to fetch like/comment counts and like status.
- **Impact**: Significant performance degradation as the number of posts or concurrent users increases.
- **Recommendation**: Use SQL aggregation (joins or subqueries) to fetch counts and status in the initial query.

## API Response Times

- Initial testing shows acceptable response times for small datasets, but the N+1 issue will cause linear slowdown as data grows.

## SQL Query Counts

- For a feed of 20 posts:
    - 1 query to get the main post list.
    - 20 queries for like counts.
    - 20 queries for comment counts.
    - 20 queries for user like status (if authenticated).
    - **Total: 41 or 61 queries** for a single feed request of 20 items.

## Slowest Handlers

- Handlers fetching lists (Feed, Search, Admin list users/posts) are likely the slowest due to the query patterns mentioned above.
