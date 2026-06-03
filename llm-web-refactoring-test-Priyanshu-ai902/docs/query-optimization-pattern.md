# Query Optimization Pattern: Eliminating N+1 Queries

## The Problem: N+1 Anti-Pattern
The N+1 pattern occurs when the application fetches a list of items (1 query) and then, for each item, performs additional queries to fetch related data (N queries). This results in `N + 1` total round-trips to the database.

### Dangerous at Scale
- **10 items:** 11 queries (Acceptable for dev, slow for prod)
- **50 items:** 51 queries (Noticeable lag)
- **100 items:** 101 queries (Database bottleneck)

## The Solution: Batched Enrichment & Joins

### 1. Batched Enrichment Utility
For complex enrichment that involves multiple related entities (like counts from different tables), use a batched enrichment utility.

**Example: `enrichPosts`**
Instead of calling `getPostCounts(postId)` in a loop:
1. Fetch all posts.
2. Extract all IDs.
3. Fetch all counts in a single query using `GROUP BY postId`.
4. Map the results back to the original items.

```typescript
export async function enrichPosts<T extends { id: string }>(
	items: T[],
	userId?: string
) {
	const ids = items.map(i => i.id);
	
	const counts = await db
		.select({ id: table.id, count: sql`count(*)` })
		.from(table)
		.where(inArray(table.id, ids))
		.groupBy(table.id);
        
    // Map counts back to items...
}
```

### 2. SQL Joins for 1:1 or 1:N Relationships
When fetching an entity that always requires its parent or author, use a `LEFT JOIN` or `INNER JOIN` in the initial query.

```typescript
const result = await db
    .select({ ...posts, author: users })
    .from(posts)
    .leftJoin(users, eq(posts.authorId, users.id));
```

### 3. Subqueries for Single Entity Aggregations
When fetching a single entity (like a user profile) that requires multiple counts, use subqueries in the `SELECT` clause to fetch everything in one round-trip.

```typescript
const user = await db
    .select({
        ...users,
        followerCount: sql`(SELECT count(*) FROM follows WHERE following_id = users.id)`
    })
    .from(users)
    .where(eq(users.id, targetId));
```

## Rules for Future Contributors
1. **Never** perform database queries inside a `.map()`, `.forEach()`, or `Promise.all(list.map(...))` loop.
2. **Always** check if the data can be fetched using a `JOIN` or a `GROUP BY` query.
3. If enrichment logic is shared, use the `enrichPosts` utility in `posts.service.ts`.
4. Use the `Profile: Home Feed` test to verify that new features don't introduce N+1 regressions.
