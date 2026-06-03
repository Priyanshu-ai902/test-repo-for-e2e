/**
 * Standardized Error Codes for the application
 */
export enum ErrorCode {
    BAD_REQUEST = 'BAD_REQUEST',
    UNAUTHORIZED = 'UNAUTHORIZED',
    FORBIDDEN = 'FORBIDDEN',
    NOT_FOUND = 'NOT_FOUND',
    CONFLICT = 'CONFLICT',
    INTERNAL_ERROR = 'INTERNAL_ERROR',
    VALIDATION_ERROR = 'VALIDATION_ERROR',
    DATABASE_ERROR = 'DATABASE_ERROR',
}

/**
 * Base Application Error
 */
export class AppError extends Error {
    constructor(
        public readonly code: ErrorCode,
        public readonly message: string,
        public readonly statusCode: number = 13, // Default to Internal (gRPC 13)
        public readonly details?: any,
        public readonly traceId?: string
    ) {
        super(message);
        this.name = this.constructor.name;
        Error.captureStackTrace(this, this.constructor);
    }
}

export class ValidationError extends AppError {
    constructor(message: string, details?: any) {
        super(ErrorCode.VALIDATION_ERROR, message, 3, details); // gRPC 3: INVALID_ARGUMENT
    }
}

export class AuthenticationError extends AppError {
    constructor(message: string = 'Authentication required') {
        super(ErrorCode.UNAUTHORIZED, message, 16); // gRPC 16: UNAUTHENTICATED
    }
}

export class AuthorizationError extends AppError {
    constructor(message: string = 'Permission denied') {
        super(ErrorCode.FORBIDDEN, message, 7); // gRPC 7: PERMISSION_DENIED
    }
}

export class NotFoundError extends AppError {
    constructor(message: string) {
        super(ErrorCode.NOT_FOUND, message, 5); // gRPC 5: NOT_FOUND
    }
}

export class ConflictError extends AppError {
    constructor(message: string) {
        super(ErrorCode.CONFLICT, message, 6); // gRPC 6: ALREADY_EXISTS
    }
}

export class DatabaseError extends AppError {
    constructor(message: string, details?: any) {
        super(ErrorCode.DATABASE_ERROR, message, 13, details); // gRPC 13: INTERNAL
    }
}

export class InternalServerError extends AppError {
    constructor(message: string = 'An unexpected error occurred') {
        super(ErrorCode.INTERNAL_ERROR, message, 13); // gRPC 13: INTERNAL
    }
}
