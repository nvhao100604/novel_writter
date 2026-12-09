# Nhật Ký & Tiến Độ Dự Án — Novel Platform

> Cập nhật lần cuối: **2026-12-09**  
> Tài liệu checklist gốc: [`checklist.md`](../checklist.md)  
> Ghi chú Auth & Session: [`auth-notes.md`](./auth-notes.md)

---

## 1. Tổng Quan Tiến Độ

| Giai đoạn | Nội dung chính | Trạng thái | Tỷ lệ |
| --- | --- | --- | --- |
| **Phase 0** | Scaffold monorepo, Drizzle schema & hạ tầng Neon Postgres | Hoàn thành | `6/6` (100%) |
| **Phase 1** | Module Auth & JWT (Access Token + Refresh Token `HttpOnly` Cookie + Web Auth) | Hoàn thành | `6/6` (100%) |
| **Phase 2** | Quản lý Tác phẩm & Quyển (CRUD Novels, Volumes, Reorder) | Đang thực hiện (xong API, chờ UI `(studio)`) | `4/5` (80%) |
| **Phase 3** | Soạn thảo & Xuất bản Chương (`draft_content` / `published_content`, Auto-save) | Đang thực hiện (xong API + SWR layer, chờ UI Editor) | `4/5` (80%) |
| **Phase 4** | Trải nghiệm Độc giả & Kệ sách (SSR SEO, `reading_progress`, `bookshelves`) | Đang thực hiện (xong API + SWR layer, chờ UI Reader & Library) | `3/5` (60%) |
| **Phase 5** | Tối ưu Cache Next.js 16, Polish UI & Deploy (Vercel / Cloud Run) | Chưa bắt đầu | `0/6` (0%) |

---

## 2. Chi Tiết Những Gì Đã Hoàn Thành

### Phase 0 — Scaffold & Hạ Tầng Kết Nối DB
- Thiết lập **pnpm workspace** (`pnpm-workspace.yaml`) + **Turborepo** (`turbo.json`), `@repo/tsconfig`, `@repo/contracts`.
- Dựng khung `apps/web` (Next.js 16 App Router, Tailwind CSS v4, 3 Route Groups `(public)`, `(studio)`, `(library)`) và `apps/api` (Hono thuần tại `src/app.ts`, tách adapter `node.ts` & `vercel.ts`, `Dockerfile`, `.dockerignore`).
- Thiết lập Neon Postgres (`DATABASE_URL` pooled cho runtime, `DATABASE_URL_UNPOOLED` direct cho migrations) với 6 bảng cốt lõi trong `apps/api/src/infrastructure/db/schemas/`.

### Phase 1 — Module Auth & JWT (`apps/api`, `@repo/contracts`, `apps/web`)
- Hoàn thiện Zod DTOs cho Auth trong `@repo/contracts` (`register`, `login`, `refresh`, `logout`, `me`, không rò rỉ `passwordHash` / `tokenVersion`).
- Thêm cột `token_version` vào bảng `users` (`drizzle/0001_charming_vin_gonzales.sql`) và áp dụng lên Neon Postgres.
- Triển khai `bcryptjs` (hash/verify mật khẩu), `jose` `HS256` (Access Token `15m` + Refresh Token `7d` mang `sub`, `tokenVersion`), cookie `HttpOnly` (`Path=/api/auth`, tự động `SameSite=None; Secure` ở production), CORS theo allowlist `CORS_ORIGINS` (`credentials: true`), và structured logging tiếng Anh.
- Hoàn thiện 5 endpoint `/api/auth/register`, `/api/auth/login`, `/api/auth/refresh`, `/api/auth/logout`, `/api/auth/me` cùng middleware `requireAuth` & `optionalAuth`.
- Nối luồng Auth cross-origin trên `apps/web`: `api-client.ts` (giữ `accessToken` trong RAM, single-flight refresh + retry khi `401`), `AuthProvider`, các trang `/register`, `/login` và trang protected `/studio`.

### Phase 2 — Quản Lý Tác Phẩm & Quyển (`apps/api` & `@repo/contracts`)
- Bổ sung tiện ích `slugify` tiếng Việt (hỗ trợ đầy đủ dấu & `đ`/`Đ`, tự thêm hậu tố ngẫu nhiên khi trùng slug) và helper validate HTTP (`parseJsonBody`, `parseQuery`, `parseUuidParam`, `parseSlugParam`).
- Triển khai module `novels` (`repository`, `service`, `routes`):
  - Public: `GET /api/novels` (lọc `status != 'draft'`, `authorId`, `search`, phân trang), `GET /api/novels/:slug` (chặn `draft` với người ngoài, kèm `author` snippet, `totalChapters`, `totalWords`).
  - Studio (`requireAuth` + ownership check): `GET /api/studio/novels`, `GET /api/studio/novels/:novelId`, `POST /api/novels`, `PATCH /api/novels/:novelId` (giữ nguyên slug khi đổi title, `409` khi trùng slug chỉ định), `DELETE /api/novels/:novelId`.
- Triển khai module `volumes` gắn dưới `/api/novels/:novelId/volumes`: `GET`, `POST` (tự tăng `orderIndex`), `PATCH /:volumeId`, `PUT /reorder` (atomic transaction trong Drizzle + fallback single-SQL cho `neon-http`), `DELETE /:volumeId`.

### Phase 3 — Soạn Thảo & Xuất Bản Chương (`apps/api` & `@repo/contracts`)
- Nâng cấp bảng `chapters` tách 2 cột JSONB `draft_content` (`NOT NULL`) và `published_content` (nullable) qua migration `drizzle/0002_split_chapter_draft_published_content.sql` và áp dụng lên Neon Postgres.
- Cập nhật `@repo/contracts/chapters` (`chapterDetailSchema` trả `draftContent` + `publishedContent`, `chapterReaderSchema` chỉ trả `content` từ `publishedContent` + `navigation`, bổ sung `reorderChaptersInputSchema` & response envelopes).
- Bổ sung tiện ích `apps/api/src/infrastructure/utils/editor.ts` trích xuất text từ `EditorDocument` AST và tính `wordCount` chuẩn tiếng Việt phía server.
- Triển khai module `chapters` (`repository`, `service`, `routes`):
  - Public Reader (`/api/novels/:novelSlug/chapters`): `GET /`, `GET /:chapterSlug` (chỉ chương `published` thuộc truyện không `draft`, sắp xếp theo volume `NULLS LAST` + `orderIndex`, điều hướng `prevChapter`/`nextChapter` chuẩn xác).
  - Studio (`/api/studio/novels/:novelId/chapters`): `GET /`, `GET /:chapterId`, `POST /`, `PATCH /:chapterId`, `PUT /:chapterId/draft` (auto-save cô lập hoàn toàn với bản đã xuất bản), `POST /:chapterId/publish`, `POST /:chapterId/unpublish`, `PUT /reorder` (atomic transaction), `DELETE /:chapterId`.
- Đã kiểm chứng `typecheck`, `build` toàn monorepo và test end-to-end toàn bộ Phase 2 & Phase 3 trên Neon Postgres.

### Phase 4 (Backend) & Frontend Data-Fetching Layer (`apps/api`, `apps/web`, `@repo/contracts`)
- Triển khai module `library` (`repository`, `service`, `routes`) trên `apps/api`:
  - Bookshelves (`/api/library/bookshelf`): `GET` (lọc `status`, phân trang, chặn `draft` của người khác), `PUT /:novelId` (upsert `onConflictDoUpdate`), `DELETE /:novelId`.
  - Reading Progress (`/api/library/progress`): `GET` (danh sách đọc gần đây kèm snippet `novel` & `chapter`), `GET /:novelId` (`{ progress: null }` khi chưa đọc), `PUT /:novelId` (xác thực chương thuộc truyện & `published`, upsert), `DELETE /:novelId`.
- Hoàn thiện tầng Data-Fetching trên `apps/web` xây trên `api-client.ts`, `@repo/contracts` và `swr`:
  - Pure services (`apps/web/src/services/`): `novels.service.ts`, `volumes.service.ts`, `chapters.service.ts`, `library.service.ts`.
  - Centralized SWR keys (`swr-keys.ts`) + global `<SwrProvider>` (`swr-config.tsx`, gắn trong `app/layout.tsx`).
  - Domain SWR hooks (`apps/web/src/hooks/`): `use-novels.ts`, `use-volumes.ts`, `use-chapters.ts` (có `useChapterAutoSave` debounce `1500ms` & tắt focus/reconnect revalidation khi đang sửa nháp), `use-library.ts` (auth-gated cho toàn bộ endpoint cần đăng nhập).

---

## 3. Kế Hoạch Tiếp Theo (Xây Dựng UI trên `apps/web`)

1. **Author Studio UI (`(studio)`)**: Dashboard danh sách truyện, tạo/sửa tác phẩm, quản lý & sắp xếp quyển/chương, tích hợp Rich-Text Editor (`EditorDocument`) với debounce auto-save và nút Xuất bản / Hủy xuất bản.
2. **Public Reader UI (`(public)`)**: Trang khám phá truyện (`/`), trang chi tiết truyện (`/novels/[slug]`), trang đọc chương (`/novels/[slug]/chapters/[chapterSlug]`) có điều hướng trước/sau, lưu tiến độ đọc và thêm vào kệ sách.
3. **Library UI (`(library)`)**: Kệ sách theo tab trạng thái (`reading`, `plan_to_read`, `completed`, `dropped`) và danh sách "Đọc tiếp" từ `reading_progress`.
