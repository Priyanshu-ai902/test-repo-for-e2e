import { getContext } from './context';

export enum LogLevel {
    INFO = 'INFO',
    WARN = 'WARN',
    ERROR = 'ERROR',
    DEBUG = 'DEBUG',
}

interface LogEntry {
    timestamp: string;
    level: LogLevel;
    message: string;
    traceId?: string;
    userId?: string;
    duration?: number;
    metadata?: Record<string, any>;
    error?: {
        message: string;
        stack?: string;
        code?: string;
    };
}

/**
 * Structured Logger
 */
export const logger = {
    info(message: string, metadata?: Record<string, any>) {
        this.log(LogLevel.INFO, message, metadata);
    },

    warn(message: string, metadata?: Record<string, any>) {
        this.log(LogLevel.WARN, message, metadata);
    },

    error(message: string, error?: any, metadata?: Record<string, any>) {
        this.log(LogLevel.ERROR, message, metadata, error);
    },

    debug(message: string, metadata?: Record<string, any>) {
        if (process.env.NODE_ENV !== 'production') {
            this.log(LogLevel.DEBUG, message, metadata);
        }
    },

    log(level: LogLevel, message: string, metadata?: Record<string, any>, error?: any) {
        const context = getContext();
        const entry: LogEntry = {
            timestamp: new Date().toISOString(),
            level,
            message,
            traceId: context?.traceId,
            userId: context?.userId,
            metadata,
        };

        if (context?.startTime) {
            entry.duration = Date.now() - context.startTime;
        }

        if (error) {
            entry.error = {
                message: error.message || String(error),
                stack: error.stack,
                code: error.code,
            };
        }

        // In production, we log JSON
        // In development, we can make it more readable if desired, but requirements specify JSON structured logs
        console.log(JSON.stringify(entry));
    }
};
