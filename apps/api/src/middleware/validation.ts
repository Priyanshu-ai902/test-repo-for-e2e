import { z } from "zod";
import { ValidationError } from "../lib/errors";

export const loginSchema = z.object({
	email: z.string().email("Invalid email format"),
	password: z.string().min(8, "Password must be at least 8 characters"),
});

export const registerSchema = z.object({
	email: z.string().email("Invalid email format"),
	username: z.string().min(3, "Username must be at least 3 characters").max(20),
	displayName: z.string().min(1, "Display name is required").max(50),
	password: z.string().min(8, "Password must be at least 8 characters"),
});

/**
 * Validates data against a schema and throws ValidationError if invalid
 */
export function validate<T>(schema: z.Schema<T>, data: unknown): T {
	const result = schema.safeParse(data);
	if (!result.success) {
		const message = result.error.issues.map((issue) => issue.message).join(", ");
		throw new ValidationError(message);
	}
	return result.data;
}
