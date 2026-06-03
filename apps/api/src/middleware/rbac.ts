import { AuthorizationError } from "../lib/errors";
import type { AuthContext } from "./auth";

export type UserRole = "user" | "admin" | "moderator";

/**
 * Higher-order function to check for specific roles
 */
export function requireRoles(allowedRoles: UserRole[]) {
	return (context: AuthContext) => {
		if (!allowedRoles.includes(context.role as UserRole)) {
			throw new AuthorizationError(
				`Access denied. Required roles: ${allowedRoles.join(", ")}. Current role: ${context.role}`,
			);
		}
	};
}

/**
 * Specifically requires admin role
 */
export const requireAdmin = requireRoles(["admin"]);

/**
 * Requires admin or moderator role
 */
export const requireStaff = requireRoles(["admin", "moderator"]);

/**
 * Checks if a user is accessing their own resource or is an admin
 */
export function requireOwnerOrAdmin(context: AuthContext, resourceOwnerId: string) {
	if (context.userId !== resourceOwnerId && context.role !== "admin") {
		throw new AuthorizationError("You do not have permission to perform this action");
	}
}
