import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AppError, ValidationError, AuthenticationError, ErrorCode } from '../errors';
import { logger } from '../logger';
import { runInContext, getTraceId } from '../context';
import { wrapHandler } from '../grpc-wrapper';

describe('Observability & Error Taxonomy', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('Error Classes', () => {
        it('should create a ValidationError with correct gRPC status', () => {
            const error = new ValidationError('Invalid input');
            expect(error.code).toBe(ErrorCode.VALIDATION_ERROR);
            expect(error.statusCode).toBe(3); // INVALID_ARGUMENT
        });

        it('should create an AuthenticationError with correct gRPC status', () => {
            const error = new AuthenticationError();
            expect(error.code).toBe(ErrorCode.UNAUTHORIZED);
            expect(error.statusCode).toBe(16); // UNAUTHENTICATED
        });
    });

    describe('Context & Tracing', () => {
        it('should generate a unique trace ID if none provided', () => {
            runInContext({}, () => {
                const traceId = getTraceId();
                expect(traceId).toBeDefined();
                expect(traceId).toHaveLength(36); // UUID length
            });
        });

        it('should propagate trace ID through nested calls', () => {
            runInContext({ traceId: 'test-trace-id' }, () => {
                expect(getTraceId()).toBe('test-trace-id');
                runInContext({}, () => {
                    expect(getTraceId()).toBe('test-trace-id');
                });
            });
        });
    });

    describe('Structured Logger', () => {
        it('should log structured JSON with trace ID', () => {
            const spy = vi.spyOn(console, 'log');
            runInContext({ traceId: 'log-trace-id', userId: 'user-1' }, () => {
                logger.info('Test message', { extra: 'data' });
                
                expect(spy).toHaveBeenCalled();
                const logEntry = JSON.parse(spy.mock.calls[0][0]);
                expect(logEntry.message).toBe('Test message');
                expect(logEntry.traceId).toBe('log-trace-id');
                expect(logEntry.userId).toBe('user-1');
                expect(logEntry.metadata.extra).toBe('data');
                expect(logEntry.level).toBe('INFO');
            });
        });
    });

    describe('gRPC Wrapper', () => {
        it('should catch errors and map them to response objects', async () => {
            const handler = async () => {
                throw new ValidationError('Bad request');
            };
            const wrapped = wrapHandler('test.method', handler);
            
            const result = await wrapped({});
            expect(result.success).toBe(false);
            expect(result.error).toBe('Bad request');
            expect(result.code).toBe(ErrorCode.VALIDATION_ERROR);
        });

        it('should start a new context for each request', async () => {
            const handler = async () => {
                return { traceId: getTraceId() };
            };
            const wrapped = wrapHandler('test.method', handler);
            
            const res1 = await wrapped({});
            const res2 = await wrapped({});
            
            expect(res1.traceId).toBeDefined();
            expect(res2.traceId).toBeDefined();
            expect(res1.traceId).not.toBe(res2.traceId);
        });
    });
});
