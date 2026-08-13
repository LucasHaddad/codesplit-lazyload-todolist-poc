# OpenSpec SDD: Permission-Guarded Micro-Module Todo System

**OpenSpec Version:** 1.0.0  
**Change ID:** `spec-permission-micro-module-todo`  
**Status:** Approved  
**Target Architecture:** Vite + React (Micro-Modules & Responsive Splitting) | NestJS + Prisma + PostgreSQL + Redis (RBAC API) | Docker & Docker Compose  

---

## 1. Proposal (`proposal.md`)

### 1.1 Executive Summary
This specification defines the end-to-end software design for an enterprise-grade Todo application built with a **micro-module frontend architecture** and a **NestJS + Redis + PostgreSQL backend**. 

The system enforces **zero-trust frontend code splitting**: JavaScript and CSS chunks for restricted capabilities are **never fetched over the network** unless the user explicitly possesses the required role (`READER`, `EDITOR`, or `ADMIN`). Additionally, the system dynamically loads device-optimized bundles (mobile vs. desktop) based on viewport media queries to minimize initial memory footprint and network transfer.

### 1.2 User Persona & Role Matrix

| User Profile | System Permissions | Frontend Micro-Modules Loaded | Backend Capabilities Allowed |
| :--- | :--- | :--- | :--- |
| **READER** | Read-only view of public/own todos | `todo-reader` | `GET /todos` |
| **EDITOR** | View, Create, Update, Delete own todos | `todo-editor` | `GET /todos`, `POST /todos`, `PATCH /todos/:id`, `DELETE /todos/:id` |
| **ADMIN** | Full Todo CRUD + Manage User Profiles/Roles | `todo-editor`, `admin-panel` | All Todo endpoints + `GET /users`, `PATCH /users/:id/role`, `DELETE /todos/any/:id` |

### 1.3 Key Technical Goals
1. **Strict Client-Side Chunk Security**: Prevent unauthorized dynamic `import()` calls before permission verification.
2. **Responsive CSS/JS Isolation**: Produce separate Rollup chunks for mobile and desktop views so mobile clients do not download desktop canvas/chart assets or CSS rules.
3. **Instant Role Invalidation via Redis**: When an Admin updates a user's role, the backend invalidates/updates the Redis key (`user:role:<userId>`) immediately without waiting for JWT expiration.
4. **Isolated Infrastructure**: Containerize Frontend (Nginx SPA proxy), Backend (NestJS Node.js), PostgreSQL 16, and Redis 7 via Docker Compose.

---

## 2. Capabilities & Functional Specifications (`specs/`)

### SPEC-01: Authentication & Live Redis RBAC
- **REQ-01.1**: User authentication shall issue a signed JWT containing `userId` and initial `role`.
- **REQ-01.2**: On every HTTP request, NestJS `RolesGuard` shall check Redis key `user:role:<userId>`. If missing, it fetches the current role from PostgreSQL and populates Redis with a 3600s TTL.
- **REQ-01.3**: Admin role updates shall execute a database transaction updating PostgreSQL and atomically updating the Redis key `user:role:<userId>` to `newRole`.

### SPEC-02: Micro-Module Loader & Permission Guard
- **REQ-02.1**: The frontend shall maintain a central `MODULE_REGISTRY` mapping module IDs to permission rules and dynamic import factories (`importFn`).
- **REQ-02.2**: The `MicroModuleLoader` component shall evaluate `user.role` against `moduleConfig.allowedRoles` **prior** to invoking `importFn()`.
- **REQ-02.3**: If permission is missing, the loader shall return an `Access Denied` UI or `null` without invoking `import()`.

### SPEC-03: Responsive Component & Style Code-Splitting
- **REQ-03.1**: The loader shall use `useMediaQuery('(max-width: 768px)')` to select between `mobile` and `desktop` module variant imports.
- **REQ-03.2**: Module CSS must be co-located within module subdirectories (`mobile.module.css`, `desktop.module.css`). Vite `cssCodeSplit: true` must build distinct CSS links loaded only with their corresponding JS chunk.

### SPEC-04: Todo Management Capabilities
- **REQ-04.1**: `READER` profile sees a simple list view with completion statuses.
- **REQ-04.2**: `EDITOR` profile gets interactive inline creation, title editing, completion toggle, and deletion for their own items.
- **REQ-04.3**: `ADMIN` profile gets full editing capabilities plus an administrative toggle to view and prune any user's todos.

### SPEC-05: Admin User Governance Panel
- **REQ-05.1**: Only users with `ADMIN` role can load the `admin-panel` micro-module bundle.
- **REQ-05.2**: Admins can view a paginated list of all registered users with their current roles.
- **REQ-05.3**: Admins can modify any user's role (`READER` -> `EDITOR` -> `ADMIN`).

---

## 3. Technical Design & Specs (`design.md`)

### 3.1 Architecture Overview

```
                      +---------------------------------------+
                      |             Browser Client            |
                      |  +---------------------------------+  |
                      |  |     Vite + React Host Shell     |  |
                      |  +---------------------------------+  |
                      |      | (If Permission & Breakpoint)   |
                      |      v                                |
                      |  [ Lazy Chunk: admin-panel.js/css ]   |
                      +-------------------|-------------------+
                                          | REST API / JWT
                                          v
                      +---------------------------------------+
                      |         Nginx Reverse Proxy           |
                      +-------------------|-------------------+
                                          | /api/
                                          v
                      +---------------------------------------+
                      |            NestJS API Engine          |
                      |  [ JwtAuthGuard ] -> [ RolesGuard ]   |
                      +-------------------|-------------------+
                                          |
                        +-----------------+-----------------+
                        |                                   |
                        v                                   v
             +---------------------+             +---------------------+
             |    Redis Cache      |             | PostgreSQL Database |
             | (user:role:<userId>)|             | (Users & Todos)     |
             +---------------------+             +---------------------+
```

---

### 3.2 Database Schema (`prisma/schema.prisma`)

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum Role {
  READER
  EDITOR
  ADMIN
}

model User {
  id        String   @id @default(uuid())
  email     String   @unique
  password  String
  role      Role     @default(READER)
  todos     Todo[]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@map("users")
}

model Todo {
  id        String   @id @default(uuid())
  title     String
  completed Boolean  @default(false)
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@map("todos")
}
```

---

### 3.3 NestJS Backend Implementation Specs

#### `src/auth/guards/roles.guard.ts`
```typescript
import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { Role } from '@prisma/client';
import Redis from 'ioredis';
import { InjectRedis } from '@songkeys/nestjs-redis';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    @InjectRedis() private readonly redis: Redis,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles) return true;

    const { user } = context.switchToHttp().getRequest();
    if (!user) return false;

    // Fetch live cached role from Redis
    let liveRole = await this.redis.get(`user:role:${user.id}`);
    if (!liveRole) {
      liveRole = user.role;
      await this.redis.set(`user:role:${user.id}`, liveRole, 'EX', 3600);
    }

    const hasRole = requiredRoles.includes(liveRole as Role);
    if (!hasRole) {
      throw new ForbiddenException('Access denied: insufficient permissions');
    }
    return true;
  }
}
```

#### `src/users/users.service.ts`
```typescript
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '@prisma/client';
import Redis from 'ioredis';
import { InjectRedis } from '@songkeys/nestjs-redis';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    @InjectRedis() private redis: Redis,
  ) {}

  async findAll() {
    return this.prisma.user.findMany({
      select: { id: true, email: true, role: true, createdAt: true },
    });
  }

  async updateRole(userId: string, newRole: Role) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { role: newRole },
    });

    // Instant Redis Cache Invalidation / Synchronization
    await this.redis.set(`user:role:${userId}`, newRole, 'EX', 3600);

    return { id: user.id, email: user.email, role: user.role };
  }
}
```

---

### 3.4 Frontend Micro-Module Specifications

#### `src/modules/registry.ts`
```typescript
import { ComponentType } from 'react';

export type Role = 'READER' | 'EDITOR' | 'ADMIN';
export type DeviceTarget = 'mobile' | 'desktop';

export interface ResponsiveMicroModule {
  id: string;
  allowedRoles: Role[];
  variants: Record<DeviceTarget,> Promise<{ default: ComponentType<any> }>>;
}

export const RESPONSIVE_MODULE_REGISTRY: Record<string, ResponsiveMicroModule> = {
  'todo-module': {
    id: 'todo-module',
    allowedRoles: ['READER', 'EDITOR', 'ADMIN'],
    variants: {
      mobile: () => import('./todo/mobile/MobileTodoModule'),
      desktop: () => import('./todo/desktop/DesktopTodoModule'),
    },
  },
  'admin-panel': {
    id: 'admin-panel',
    allowedRoles: ['ADMIN'],
    variants: {
      mobile: () => import('./admin/mobile/MobileAdminModule'),
      desktop: () => import('./admin/desktop/DesktopAdminModule'),
    },
  },
};
```

#### `src/components/ResponsiveMicroModuleLoader.tsx`
```tsx
import React, { lazy, Suspense, useMemo } from 'react';
import { RESPONSIVE_MODULE_REGISTRY, DeviceTarget, Role } from '../modules/registry';
import { useAuth } from '../context/AuthContext';
import { useMediaQuery } from '../hooks/useMediaQuery';

interface Props {
  moduleId: string;
}

export const ResponsiveMicroModuleLoader: React.FC<Props> = ({ moduleId }) => {
  const { user } = useAuth();
  const isMobile = useMediaQuery('(max-width: 768px)');
  const device: DeviceTarget = isMobile ? 'mobile' : 'desktop';

  const config = RESPONSIVE_MODULE_REGISTRY[moduleId];
  if (!config) return <div>Module Not Found</div>;

  // 1. Permission Gate: Abort early if unauthorized
  const hasAccess = user && config.allowedRoles.includes(user.role as Role);
  if (!hasAccess) {
    return <div className="p-4 color-red">Access Denied: Required permissions missing.</div>;
  }

  // 2. Select Breakpoint Import Factory & Memoize Lazy Component
  const importFn = config.variants[device];
  const LazyComponent = useMemo(() => lazy(importFn), [moduleId, device]);

  return (
    <Suspense className="p-4" fallback="{<div">Loading UI chunk...</div>}>
      <LazyComponent/>
    </Suspense>
  );
};
```

#### `vite.config.ts` (Dynamic CSS & JS Bundle Isolation)
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/src/modules/todo/mobile/')) return 'module-todo-mobile';
          if (id.includes('/src/modules/todo/desktop/')) return 'module-todo-desktop';
          if (id.includes('/src/modules/admin/mobile/')) return 'module-admin-mobile';
          if (id.includes('/src/modules/admin/desktop/')) return 'module-admin-desktop';
        },
      },
    },
  },
});
```

---

### 3.5 Infrastructure & Docker Specifications

#### `backend/Dockerfile`
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
COPY prisma ./prisma/
RUN npm ci
COPY . .
RUN npx prisma generate
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --only=production
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/prisma ./prisma
EXPOSE 3000
CMD ["node", "dist/main.js"]
```

#### `frontend/nginx.conf`
```nginx
server {
    listen 80;
    server_name localhost;
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://backend:3000/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

#### `frontend/Dockerfile`
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine AS runner
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

#### `docker-compose.yml`
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    container_name: todo_postgres
    restart: always
    environment:
      POSTGRES_USER: todo_user
      POSTGRES_PASSWORD: todo_password
      POSTGRES_DB: todo_db
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U todo_user -d todo_db"]
      interval: 5s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: todo_redis
    restart: always
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 5s
      retries: 5

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: todo_backend
    restart: always
    environment:
      DATABASE_URL: "postgresql://todo_user:todo_password@postgres:5432/todo_db?schema=public"
      REDIS_HOST: "redis"
      REDIS_PORT: 6379
      JWT_SECRET: "super_secret_jwt_key_2026"
      PORT: 3000
    ports:
      - "3000:3000"
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    container_name: todo_frontend
    restart: always
    ports:
      - "80:80"
    depends_on:
      - backend

volumes:
  postgres_data:
  redis_data:
```

---

## 4. Implementation Tasks (`tasks.md`)

- [ ] **Phase 1: Project & Container Scaffolding**
  - [ ] Initialize repository structure with `/backend`, `/frontend`, and `docker-compose.yml`.
  - [ ] Write `Dockerfile` for backend and frontend along with `frontend/nginx.conf`.
  - [ ] Verify local database connectivity with Postgres and Redis containers.

- [ ] **Phase 2: Database Model & NestJS Core Engine**
  - [ ] Setup Prisma schema with `User`, `Todo`, and `Role` enum.
  - [ ] Implement NestJS `AuthModule` with JWT login and registration.
  - [ ] Integrate `@songkeys/nestjs-redis` in NestJS.

- [ ] **Phase 3: Security & Live Redis RBAC**
  - [ ] Build `@Roles(...)` decorator and `RolesGuard`.
  - [ ] Implement live Redis key read (`user:role:<userId>`) with automatic database fallback.
  - [ ] Implement `UsersController.updateUserRole` with atomic Redis cache overwrite.

- [ ] **Phase 4: Frontend Micro-Module Infrastructure**
  - [ ] Setup Vite + React TypeScript template.
  - [ ] Build `useMediaQuery` hook for device detection.
  - [ ] Implement `RESPONSIVE_MODULE_REGISTRY` and `ResponsiveMicroModuleLoader`.
  - [ ] Configure `vite.config.ts` Rollup `manualChunks` to isolate module outputs.

- [ ] **Phase 5: Feature Micro-Modules**
  - [ ] Build `todo-module` (mobile + desktop views with co-located CSS modules).
  - [ ] Build `admin-panel` module (mobile + desktop views with role modification table).

- [ ] **Phase 6: E2E Verification & Audit**
  - [ ] Verify Network tab: confirm READER account makes zero network requests for `admin-panel` JS or CSS.
  - [ ] Verify Admin role change: confirm target user receives permission updates instantly via Redis cache refresh.
  - [ ] Test mobile viewport resizing: confirm browser fetches mobile-specific chunk upon crossing breakpoint.