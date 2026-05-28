import { AppError, InternalServerError } from './errors';
import { logger } from './logger';
import { runInContext } from './context';

/**
 * Wraps a gRPC handler to provide:
 * 1. Automatic Request Context (Trace ID)
 * 2. Standardized Error Handling
 * 3. Structured Request/Response Logging
 */
export function wrapHandler<TReq, TRes>(
    methodName: string,
    handler: (request: TReq) => Promise<TRes>
): (request: TReq) => Promise<TRes | any> {
    return async (request: TReq) => {
        return runInContext({}, async () => {
            logger.info(`gRPC Request: ${methodName}`, { 
                // Sanitize request: Remove sensitive fields if they exist
                request: sanitizeData(request)
            });

            try {
                const response = await handler(request);
                logger.info(`gRPC Success: ${methodName}`);
                return response;
            } catch (error) {
                const appError = error instanceof AppError 
                    ? error 
                    : new InternalServerError(
                        error instanceof Error 
                            ? error.message 
                            : (typeof error === 'string' ? error : 'Unknown error')
                    );

                logger.error(`gRPC Error: ${methodName}`, appError);

                // For gRPC, we can either throw (which uses status codes) 
                // or return a response with an error field if the proto supports it.
                // Most handlers here return { success: false, error: ... }
                // We'll return a compatible object if it looks like the handler expects it.
                
                // If it's a "getCurrentUser" style method that throws, we re-throw with the right message
                // or we could use gRPC status codes if we had the callback.
                // Given the existing patterns:
                return {
                    success: false,
                    error: appError.message,
                    // We also include the code and traceId for better debugging
                    code: appError.code,
                    traceId: appError.traceId
                };
            }
        });
    };
}

/**
 * Sanitize data by removing sensitive fields
 */
function sanitizeData(data: any): any {
    if (!data || typeof data !== 'object') return data;
    
    const sensitiveFields = ['password', 'sessionToken', 'token', 'secret'];
    const sanitized = { ...data };
    
    for (const field of sensitiveFields) {
        if (field in sanitized) {
            sanitized[field] = '***REDACTED***';
        }
    }
    
    return sanitized;
}
