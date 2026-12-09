# Nhật Ký & Tiến Độ Dự Án — Novel Platform

> Cập nhật lần cuối: **2026-12-09**  
> Tài liệu checklist gốc: [`checklist.md`](../checklist.md)

---

## 1. Tổng Quan Tiến Độ

| Giai đoạn | Nội dung chính | Trạng thái | Tỷ lệ |
| --- | --- | --- | --- |
| **Phase 0** | Scaffold monorepo, Drizzle schema & hạ tầng Neon Postgres | Hoàn thành | `6/6` (100%) |
| **Phase 1** | Module Auth & JWT (Access Token + Refresh Token `HttpOnly` Cookie) | Chưa bắt đầu | `0/6` (0%) |
| **Phase 2** | Quản lý Tác phẩm & Quyển (CRUD Novels, Volumes, Reorder) | Chưa bắt đầu | `0/5` (0%) |
| **Phase 3** | Soạn thảo & Xuất bản Chương (`draft_content` / `published_content`, Auto-save) | Chưa bắt đầu | `0/5` (0%) |
| **Phase 4** | Trải nghiệm Độc giả & Kệ sách (SSR SEO, `reading_progress`, `bookshelves`) | Chưa bắt đầu | `0/5` (0%) |
| **Phase 5** | Tối ưu Cache Next.js 16, Polish UI & Deploy (Vercel / Cloud Run) | Chưa bắt đầu | `0/6` (0%) |

---

## 2. Chi Tiết Những Gì Đã Hoàn Thành (Phase 0)

### 2.1. Kiến trúc Monorepo & Ranh giới gói
- Thiết lập **pnpm workspace** (`pnpm-workspace.yaml`) + **Turborepo** (`turbo.json`).
- `@repo/tsconfig`: Cấu hình TypeScript dùng chung (`base.json`, `node.json`, `nextjs.json`).
- `@repo/contracts`: Gói hợp đồng duy nhất giữa Frontend và Backend, chứa Zod schemas cho DTOs (`common`, `auth`, `novels`, `volumes`, `chapters`, `library`) và AST JSON của editor (`editor.ts`).
- Đảm bảo ranh giới tuyệt đối: `apps/web` chỉ phụ thuộc `@repo/contracts`, không import Drizzle hay mã nguồn `apps/api`.

### 2.2. Backend API (`apps/api`)
- Hono app thuần tại `src/app.ts` (gắn `logger`, `cors`, `notFound`, `onError`, `/health` và 6 domain route modules: `auth`, `novels`, `volumes`, `chapters`, `reader`, `library`).
- Kiến trúc Adapter tách biệt runtime:
  - `src/entrypoints/node.ts`: Chạy `@hono/node-server` theo biến môi trường `PORT` (local dev & Google Cloud Run).
  - `src/entrypoints/vercel.ts`: Adapter `hono/vercel` cho Vercel Serverless.
- Sẵn sàng cấu hình deploy độc lập với `apps/api/vercel.json` và `apps/api/Dockerfile`.

### 2.3. Cơ sở dữ liệu (Neon Postgres + Drizzle ORM)
- Đã tách 6 bảng cốt lõi thành các file độc lập trong `apps/api/src/infrastructure/db/schemas/`:
  - `users.ts`, `novels.ts`, `volumes.ts`, `chapters.ts`, `reading-progress.ts`, `bookshelves.ts` và export tập trung tại `schema.ts`.
- Khởi tạo dự án trên Neon (`neon.ts`, `neon deploy`) và kéo biến môi trường về `.env.local`:
  - Runtime queries sử dụng `DATABASE_URL` (pooled `-pooler`), hỗ trợ tự động chuyển đổi giữa `pg.Pool` (TCP) và `@neondatabase/serverless` (HTTP serverless).
  - Drizzle migrations / push (`drizzle.config.ts`) ưu tiên `DATABASE_URL_UNPOOLED` (direct connection).
- Đã kiểm chứng end-to-end:
  - `pnpm db:push` đẩy đầy đủ 6 bảng lên Neon Postgres.
  - `pnpm build` / `npm run build` pass toàn bộ 3 workspace (`@repo/contracts`, `@repo/api`, `@repo/web`).
  - `GET /health` và `GET /api/novels` chạy thành công trên cả TCP pooled driver lẫn Serverless HTTP driver.

### 2.4. Frontend (`apps/web`)
- Next.js 16 (App Router, Turbopack, React 19, Tailwind CSS v4).
- Dựng khung skeleton với 3 Route Groups điều hướng được:
  - `(public)`: `/`, `/novels/[slug]`, `/novels/[slug]/chapters/[chapterSlug]`
  - `(studio)`: `/studio`, `/studio/novels/new`, `/studio/editor`
  - `(library)`: `/library`

---

## 3. Kế Hoạch Tiếp Theo (Phase 1 — Module Auth & JWT)

1. Hoàn thiện Zod DTOs cho Auth trong `@repo/contracts` (`register`, `login`, `refresh`, `logout`, `me`).
2. Triển khai hash mật khẩu an toàn (Argon2 / bcrypt) và tiện ích ký/xác thực JWT (Access Token ngắn hạn + Refresh Token dài hạn).
3. Xây dựng các endpoint `/api/auth/register`, `/api/auth/login`, `/api/auth/refresh`, `/api/auth/logout`, `/api/auth/me` kèm `HttpOnly`, `Secure`, `SameSite` Cookie.
4. Viết Hono middleware `requireAuth` và `optionalAuth` gắn `userId` vào context.
5. Dựng luồng đăng nhập, đăng ký và tự động refresh token trên `apps/web`.
