# Chirp Monorepo Setup Guide

## Quick Start (Under 2 Minutes)

### 1. Install Dependencies
```bash
pnpm install
```

### 2. Environment Setup
Copy `.env.example` to `.env` in `apps/api`:
```bash
cp apps/api/.env.example apps/api/.env
```
Ensure `GRPC_JWT_SECRET` is set to a secure 32+ character string.

### 3. Database Initialization
```bash
pnpm db:migrate
pnpm db:seed
```

### 4. Run Development Environment
```bash
# Run all services
pnpm dev

# Or run specific apps
pnpm dev:user   # Frontend User Client
pnpm dev:admin  # Admin Dashboard
pnpm dev:api    # gRPC API
```

## Quality Control

### Running Tests
```bash
pnpm test        # Run all tests
pnpm test:unit   # Unit tests only
```

### Linting & Formatting
```bash
pnpm lint        # Check for issues
pnpm lint:fix    # Auto-fix issues
```

## CI/CD Pipeline
- **Pre-commit:** Husky runs `lint-staged` on every commit.
- **CI:** GitHub Actions runs build, lint, typecheck, and tests on every PR.

## Architecture Highlights
- **gRPC:** High-performance internal communication.
- **Turbo:** Optimized monorepo task execution.
- **Argon2id:** Industry-standard secure password hashing.
- **Tracing:** Unified request tracing with Trace IDs in all logs.
