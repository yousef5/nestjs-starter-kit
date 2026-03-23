<div align="center">

# NestJS Starter Kit

### The production-grade NestJS boilerplate you actually need

<br>

<img src="https://img.shields.io/badge/NestJS-11-e0234e?style=for-the-badge&logo=nestjs&logoColor=white" />
<img src="https://img.shields.io/badge/Prisma-6-2d3748?style=for-the-badge&logo=prisma&logoColor=white" />
<img src="https://img.shields.io/badge/TypeScript-5-3178c6?style=for-the-badge&logo=typescript&logoColor=white" />
<img src="https://img.shields.io/badge/PostgreSQL-16-4169e1?style=for-the-badge&logo=postgresql&logoColor=white" />
<img src="https://img.shields.io/badge/Docker-Ready-2496ed?style=for-the-badge&logo=docker&logoColor=white" />
<img src="https://img.shields.io/badge/License-MIT-22c55e?style=for-the-badge" />

<br><br>

**Auth with refresh token rotation** · **CASL authorization** · **Prisma multi-file schema** · **File uploads** · **SSE notifications** · **Docker + CI/CD**

</div>

---

## Why This Starter?

Most NestJS starters give you JWT auth and a TODO module. This one gives you everything you actually need in production:

| Feature | Other Starters | This Starter |
|---------|:-:|:-:|
| JWT + Refresh Token Rotation | - | yes |
| Account Lockout | - | yes |
| RBAC + ABAC (CASL) | - | yes |
| Multi-file Prisma Schema | - | yes |
| Soft Deletes | - | yes |
| Cursor + Offset Pagination | - | yes |
| File Uploads (Local + S3 ready) | - | yes |
| SSE Real-time Notifications | - | yes |
| Structured Logging (Pino) | - | yes |
| Health Checks (Terminus) | - | yes |
| Event-driven Architecture | - | yes |
| Rate Limiting | - | yes |
| Multi-stage Docker | - | yes |
| GitHub Actions CI | - | yes |
| Standard API Response Envelope | - | yes |

---

## Quick Start

```bash
# Clone
git clone https://github.com/yousef5/nestjs-starter-kit.git
cd nestjs-starter-kit

# Install
npm install

# Setup env
cp .env.example .env

# Start services (PostgreSQL + Redis)
docker compose -f docker/docker-compose.yml up -d postgres redis

# Generate Prisma client & push schema
npx prisma generate
npx prisma db push

# Run
npm run start:dev
```

API runs at `http://localhost:3000/api/v1`
Swagger docs at `http://localhost:3000/docs`

---

## Features

### Auth
- Register, login, logout
- JWT access tokens (short-lived) + refresh tokens (long-lived, rotated)
- Account lockout after failed attempts
- Password reset flow with secure tokens
- Change password (authenticated)
- Global JWT guard — routes are protected by default, use `@Public()` to opt out

### Authorization (CASL)
- Role-based: `ADMIN`, `MODERATOR`, `USER`
- Attribute-based: users can only edit their own resources
- `@CheckPolicies()` decorator for declarative access control
- CASL abilities translate to Prisma `where` clauses

### Database (Prisma)
- Multi-file schema — one `.prisma` file per domain model
- Soft delete via Prisma Client extensions (not deprecated middleware)
- Offset pagination + cursor pagination helpers
- Prisma exception filter (P2002, P2025, P2003 → proper HTTP errors)

### Posts (Example CRUD)
- Full CRUD with ownership checks
- Auto-generated unique slugs
- Filter by status, search in title/content
- Sort by createdAt, title, publishedAt
- Soft delete + restore (admin)
- Publish/unpublish workflow

### File Uploads
- Image upload (5MB, jpg/png/webp/gif)
- File upload (10MB, any type)
- Storage provider interface — swap local to S3 with one env var
- File tracking in database

### Notifications
- In-app notifications stored in DB
- SSE endpoint for real-time push
- Mark as read / mark all read
- Unread count

### Events
- `@nestjs/event-emitter` for decoupled communication
- Typed events: `UserRegisteredEvent`, `PostCreatedEvent`, `PostPublishedEvent`
- Listeners auto-create notifications on key events

### Infrastructure
- **Pino logger** — structured JSON in production, pretty in dev
- **Request ID** — UUID on every request, propagated through logs
- **Health checks** — `/health`, `/health/ready`, `/health/live`
- **Rate limiting** — configurable TTL and limit per route
- **Helmet** — security headers
- **Compression** — response compression
- **Timeout** — 30s request timeout

---

## Project Structure

```
src/
├── main.ts                          # Bootstrap
├── app.module.ts                    # Root module
├── config/                          # Typed config with Joi validation
├── database/                        # Prisma service, pagination helpers
├── logger/                          # Pino structured logging
├── common/
│   ├── constants/                   # App constants, error codes
│   ├── decorators/                  # @Public, @CurrentUser, @Roles
│   ├── dto/                         # Pagination, sort, API response
│   ├── filters/                     # Exception filters
│   ├── interceptors/                # Response transform, timeout
│   ├── middleware/                   # Request ID
│   └── utils/                       # Hash, slug helpers
└── modules/
    ├── auth/                        # JWT + refresh + lockout
    ├── users/                       # User CRUD + profile
    ├── casl/                        # RBAC + ABAC authorization
    ├── posts/                       # Example CRUD (copy this!)
    ├── uploads/                     # File upload + storage providers
    ├── notifications/               # In-app + SSE real-time
    ├── events/                      # Event emitter + listeners
    └── health/                      # Terminus health checks

prisma/schema/
├── schema.prisma                    # Datasource + generator
├── user.prisma                      # User + Role enum
├── auth.prisma                      # RefreshToken, PasswordReset
├── post.prisma                      # Post + PostStatus enum
├── notification.prisma              # Notification
└── file.prisma                      # File uploads tracking
```

---

## API Endpoints

### Auth
| Method | Endpoint | Auth | Description |
|--------|----------|:----:|-------------|
| POST | `/auth/register` | No | Register |
| POST | `/auth/login` | No | Login → tokens |
| POST | `/auth/refresh` | No | Rotate tokens |
| POST | `/auth/logout` | Yes | Revoke refresh |
| GET | `/auth/me` | Yes | Current user |
| POST | `/auth/forgot-password` | No | Request reset |
| POST | `/auth/reset-password` | No | Reset with token |
| POST | `/auth/change-password` | Yes | Change password |

### Users
| Method | Endpoint | Auth | Description |
|--------|----------|:----:|-------------|
| GET | `/users` | Admin | List (paginated) |
| GET | `/users/:id` | Yes | Get user |
| PATCH | `/users/:id` | Yes | Update (self/admin) |
| DELETE | `/users/:id` | Admin | Soft delete |

### Posts
| Method | Endpoint | Auth | Description |
|--------|----------|:----:|-------------|
| POST | `/posts` | Yes | Create |
| GET | `/posts` | Yes | List (paginated, filterable) |
| GET | `/posts/:id` | Yes | Get by ID |
| GET | `/posts/slug/:slug` | Yes | Get by slug |
| PATCH | `/posts/:id` | Yes | Update (owner/admin) |
| DELETE | `/posts/:id` | Yes | Soft delete (owner/admin) |
| POST | `/posts/:id/publish` | Yes | Publish draft |
| POST | `/posts/:id/restore` | Admin | Restore deleted |

### Uploads
| Method | Endpoint | Auth | Description |
|--------|----------|:----:|-------------|
| POST | `/uploads/image` | Yes | Upload image (5MB) |
| POST | `/uploads/file` | Yes | Upload file (10MB) |
| GET | `/uploads/:id` | Yes | Get file info |
| DELETE | `/uploads/:id` | Yes | Delete (owner/admin) |

### Notifications
| Method | Endpoint | Auth | Description |
|--------|----------|:----:|-------------|
| GET | `/notifications` | Yes | List (paginated) |
| GET | `/notifications/unread-count` | Yes | Unread count |
| GET | `/notifications/stream` | Yes | SSE real-time |
| PATCH | `/notifications/:id/read` | Yes | Mark read |
| PATCH | `/notifications/mark-all-read` | Yes | Mark all read |
| DELETE | `/notifications/:id` | Yes | Delete |

### Health
| Method | Endpoint | Auth | Description |
|--------|----------|:----:|-------------|
| GET | `/health` | No | Overall health |
| GET | `/health/ready` | No | Readiness (DB) |
| GET | `/health/live` | No | Liveness |

---

## API Response Format

All responses follow a consistent envelope:

```json
// Success
{
  "data": { ... },
  "meta": {
    "timestamp": "2026-03-23T12:00:00.000Z",
    "requestId": "550e8400-e29b-41d4-a716-446655440000"
  }
}

// Paginated
{
  "data": [ ... ],
  "meta": {
    "total": 100,
    "page": 1,
    "perPage": 20,
    "totalPages": 5,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}

// Error
{
  "error": {
    "statusCode": 404,
    "code": "ENTITY_NOT_FOUND",
    "message": "Post not found",
    "timestamp": "2026-03-23T12:00:00.000Z",
    "requestId": "550e8400-e29b-41d4-a716-446655440000"
  }
}
```

---

## Configuration

All env vars are validated at startup with Joi — the app refuses to start with missing or invalid config.

| Variable | Default | Description |
|----------|---------|-------------|
| `NODE_ENV` | `development` | Environment |
| `PORT` | `3000` | Server port |
| `DATABASE_URL` | — | PostgreSQL connection string |
| `JWT_SECRET` | — | Access token secret |
| `JWT_EXPIRY` | `15m` | Access token expiry |
| `JWT_REFRESH_SECRET` | — | Refresh token secret |
| `JWT_REFRESH_EXPIRY` | `7d` | Refresh token expiry |
| `BCRYPT_ROUNDS` | `12` | Password hash rounds |
| `MAX_LOGIN_ATTEMPTS` | `5` | Before account lockout |
| `LOCKOUT_DURATION_MINUTES` | `15` | Lockout duration |
| `REDIS_HOST` | `localhost` | Redis host |
| `REDIS_PORT` | `6379` | Redis port |
| `STORAGE_DRIVER` | `local` | `local` or `s3` |
| `STORAGE_LOCAL_PATH` | `./uploads` | Local storage path |
| `THROTTLE_TTL` | `60` | Rate limit window (sec) |
| `THROTTLE_LIMIT` | `60` | Max requests per window |

See `.env.example` for full list.

---

## Docker

```bash
# Development (with hot reload + mailpit)
docker compose -f docker/docker-compose.yml --profile dev up -d

# Production build
docker compose -f docker/docker-compose.yml up -d

# Just the services (run app locally)
docker compose -f docker/docker-compose.yml up -d postgres redis
```

The production Dockerfile uses multi-stage builds:
1. **deps** — install production dependencies
2. **build** — compile TypeScript + generate Prisma
3. **production** — minimal Alpine image, non-root user, health check

---

## Adding a New Module

Copy the `posts` module as a template:

```bash
cp -r src/modules/posts src/modules/your-module
```

Then:
1. Rename files and classes
2. Add your Prisma model to `prisma/schema/your-model.prisma`
3. Run `npx prisma generate`
4. Import the module in `app.module.ts`

The posts module demonstrates every pattern: pagination, filtering, sorting, soft delete, ownership checks, events, Swagger docs.

---

## Tech Stack

| Package | Version | Purpose |
|---------|---------|---------|
| NestJS | 11.x | Framework |
| Prisma | 6.x | ORM |
| PostgreSQL | 16 | Database |
| Redis | 7 | Cache + Queues |
| Passport + JWT | latest | Authentication |
| CASL | latest | Authorization |
| Pino | latest | Logging |
| Terminus | latest | Health checks |
| Multer | latest | File uploads |
| Docker | latest | Containerization |

---

## License

MIT - use it for anything.

---

<div align="center">

**Built by [Mohammed Yousef Ali](https://github.com/yousef5)**

If this saved you time, give it a star!

</div>
