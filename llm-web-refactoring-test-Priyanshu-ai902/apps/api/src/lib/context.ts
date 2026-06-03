import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';

export interface RequestContext {
    traceId: string;
    userId?: string;
    startTime: number;
}

const storage = new AsyncLocalStorage<RequestContext>();

/**
 * Run a function within a request context
 */
export function runInContext<T>(context: Partial<RequestContext>, fn: () => T): T {
    const parentContext = storage.getStore();
    const newContext: RequestContext = {
        traceId: context.traceId || parentContext?.traceId || randomUUID(),
        userId: context.userId || parentContext?.userId,
        startTime: context.startTime || Date.now(),
    };
    return storage.run(newContext, fn);
}

/**
 * Get the current request context
 */
export function getContext(): RequestContext | undefined {
    return storage.getStore();
}

/**
 * Get current trace ID
 */
export function getTraceId(): string {
    return getContext()?.traceId || 'no-trace';
}
