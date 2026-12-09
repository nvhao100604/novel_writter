# Novel Platform — Kiến Trúc & Checklist Triển Khai

Tài liệu chuẩn (**source of truth**) theo dõi tiến độ phát triển, kiểm soát ranh giới kiến trúc và đảm bảo dự án `novel-platform` đi đúng định hướng xuyên suốt các giai đoạn.

---

## 1. Kiến Trúc Cốt Lõi Đã Chốt (Core Decisions)

| Hạng mục | Quyết định kỹ thuật |
| --- | --- |
| **Monorepo** | `pnpm workspace` + `Turborepo` |
| **Frontend (`apps/web`)** | Next.js 16 (App Router, TypeScript, Tailwind CSS), chia 3 Route Groups: `(public)`, `(studio)`, `(library)`. **Tuyệt đối không** import trực tiếp Drizzle ORM hay DB schema. |
| **Backend (`apps/api`)** | Hono (TypeScript) làm RESTful API độc lập, tổ chức theo domain modules: `auth`, `novels`, `volumes`, `chapters`, `reader`, `library`. |
| **Database** | Neon Lakebase Postgres qua Drizzle ORM với 6 bảng cốt lõi: `users`, `novels`, `volumes`, `chapters`, `reading_progress`, `bookshelves`. Dùng `DATABASE_URL` (pooled) cho runtime và `DATABASE_URL_UNPOOLED` (direct) cho migrations. |
| **Adapter Hạ Tầng** | `apps/api/src/app.ts` thuần túy (không mở port); tách riêng `src/entrypoints/vercel.ts` (Vercel Serverless) và `src/entrypoints/node.ts` (Node server / Google Cloud Run). |
| **Hợp Đồng Dùng Chung** | `packages/contracts` (`@repo/contracts`) là gói chia sẻ duy nhất giữa Web & API, chứa Zod schemas cho Request/Response DTOs và cấu trúc JSON của editor. |
| **Nội Dung Chương** | Cột `jsonb` trong bảng `chapters` lưu tách biệt cả `draft_content` (bản nháp đang soạn) và `published_content` (bản đã xuất bản cho độc giả). |
| **Xác Thực (Auth)** | Tự xây dựng Auth + JWT: Access Token ngắn hạn + Refresh Token dài hạn lưu trong `HttpOnly` Cookie. |

---

## 2. Quy Tắc Kỷ Luật Khi Code (Engineering Rules)

- **Ranh giới gói tuyệt đối**: Tuyệt đối không import chéo từ `apps/api` sang `apps/web` (và ngược lại). Mọi kiểu dữ liệu/schema chia sẻ chỉ đi qua `@repo/contracts`.
- **Validate 100% qua Contract**: Mọi payload request/response ở biên API đều phải được validate bằng Zod schema định nghĩa tại `@repo/contracts`.
- **Kiểm tra quyền sở hữu (Ownership Check)**: Mọi mutation endpoint (tác phẩm, quyển, chương, bản nháp) đều bắt buộc kiểm tra quyền sở hữu theo `userId` của người dùng đã xác thực trước khi ghi dữ liệu.
- **Độc lập Runtime**: Giữ toàn bộ logic nghiệp vụ thuần túy trong `apps/api/src/modules/` và `apps/api/src/infrastructure/`, tuyệt đối không để code nghiệp vụ dính chặt vào runtime đặc thù của Vercel hay Node.js.
- **Quản lý Schema qua Drizzle**: Mọi thay đổi DB đều thực hiện qua `schema.ts` và Drizzle migrations (`pnpm db:generate` / `pnpm db:migrate` / `pnpm db:push` dùng `DATABASE_URL_UNPOOLED`), không sửa tay trực tiếp trên production DB.

---

## 3. Kế Hoạch Triển Khai Theo Từng Giai Đoạn (Checklist)

### Phase 0: Scaffold & Hạ Tầng Kết Nối DB
- [x] Khởi tạo monorepo với `pnpm workspace`, `Turborepo`, `@repo/tsconfig`, `@repo/contracts`.
- [x] Dựng khung `apps/web` (Next.js 16 App Router, Tailwind CSS, 3 route groups `(public)`, `(studio)`, `(library)`).
- [x] Dựng khung `apps/api` (Hono thuần tại `src/app.ts`, 6 domain route modules, adapters `node.ts` & `vercel.ts`, `vercel.json`, `Dockerfile`).
- [x] Định nghĩa 6 bảng cốt lõi trong Drizzle (`users`, `novels`, `volumes`, `chapters`, `reading_progress`, `bookshelves`).
- [x] Thiết lập Neon Postgres (`neon init`, `neon deploy`), kết nối pooled (`DATABASE_URL`) cho runtime & direct (`DATABASE_URL_UNPOOLED`) cho migration.
- [x] Kiểm chứng end-to-end: `pnpm db:push`, `npm run build`, `/health` và `/api/novels` chạy thành công trên cả TCP pooled và Serverless HTTP driver.

### Phase 1: Module Auth & JWT
- [ ] Hoàn thiện Zod DTOs cho Auth trong `@repo/contracts` (register, login, refresh, logout, profile).
- [ ] Triển khai băm mật khẩu an toàn (Argon2 / bcrypt) và tiện ích ký/xác thực JWT (Access Token ngắn hạn + Refresh Token dài hạn).
- [ ] Xây dựng các endpoint: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `GET /api/auth/me`.
- [ ] Thiết lập Refresh Token lưu trong `HttpOnly`, `Secure`, `SameSite` Cookie và cơ chế xoay vòng/thu hồi token khi logout.
- [ ] Viết Hono middleware xác thực (`requireAuth`, `optionalAuth`) gắn `userId` vào context.
- [ ] Dựng luồng đăng nhập/đăng ký và tự động refresh token trên `apps/web`.

### Phase 2: Quản Lý Tác Phẩm & Quyển (Novels & Volumes)
- [ ] Hoàn thiện Zod DTOs cho Novels & Volumes (bao gồm phân trang, lọc trạng thái, payload reorder).
- [ ] Triển khai CRUD `novels` (`GET`, `POST`, `GET /:slug`, `PATCH /:id`, `DELETE /:id`) kèm sinh slug duy nhất và kiểm tra `authorId === userId`.
- [ ] Triển khai CRUD `volumes` theo `novelId` kèm kiểm tra quyền sở hữu tác phẩm.
- [ ] Triển khai API sắp xếp lại thứ tự quyển (`PATCH /api/volumes/reorder`) đảm bảo tính nhất quán `order_index` trong transaction.
- [ ] Dựng giao diện quản lý tác phẩm & danh sách quyển trong route group `(studio)` trên `apps/web`.

### Phase 3: Soạn Thảo & Xuất Bản Chương (Chapters & Editor)
- [ ] Cập nhật bảng `chapters` và `@repo/contracts` để tách rõ 2 cột JSONB `draft_content` và `published_content`.
- [ ] Triển khai API tạo chương mới (`POST /api/chapters`), cập nhật metadata chương, xóa chương và sắp xếp thứ tự chương trong quyển (có ownership check).
- [ ] Triển khai API auto-save nháp (`PATCH /api/chapters/:id/draft`) cập nhật `draft_content` và tự động tính `word_count`.
- [ ] Triển khai API xuất bản (`POST /api/chapters/:id/publish`) đồng bộ `draft_content` sang `published_content`, cập nhật `status = 'published'` và `published_at`.
- [ ] Tích hợp Rich-Text Editor (JSON AST khớp `EditorDocument`) trên `(studio)/studio/editor` kèm debounce auto-save và trạng thái lưu/xuất bản.

### Phase 4: Trải Nghiệm Độc Giả & Kệ Sách (Reader & Library)
- [ ] Triển khai API đọc công khai (`GET /api/reader/:novelSlug`, `GET /api/reader/:novelSlug/:chapterSlug`) chỉ trả về chương đã xuất bản (`published_content`) kèm điều hướng chương trước/sau.
- [ ] Xây dựng trang chi tiết truyện và trang đọc chương SSR tối ưu SEO (metadata động, Open Graph, semantic HTML) trong route group `(public)`.
- [ ] Triển khai API lưu và đồng bộ tiến độ đọc (`PUT /api/reader/progress`, `GET /api/library/history`) vào bảng `reading_progress`.
- [ ] Triển khai API quản lý Kệ sách (`GET/POST/DELETE /api/library/bookshelf`) theo các trạng thái (`reading`, `plan_to_read`, `completed`, `dropped`).
- [ ] Hoàn thiện giao diện `(library)/library` hiển thị kệ sách theo tab trạng thái và nút "Đọc tiếp" từ `reading_progress`.

### Phase 5: Tối Ưu Cache, Polish Giao Diện & Chuẩn Bị Deploy
- [ ] Cấu hình chiến lược caching & on-demand revalidation (`revalidateTag` / `revalidatePath`) trên Next.js 16 cho trang danh mục, chi tiết truyện và nội dung chương đã xuất bản.
- [ ] Rà soát tối ưu query & egress trên Neon Postgres (tránh `SELECT *`, đảm bảo index cho các truy vấn chính, phân trang chuẩn).
- [ ] Hoàn thiện UI/UX cho chế độ đọc (typography, font size, theme sáng/tối, responsive mobile) và trạng thái loading/error/empty.
- [ ] Kiểm tra deploy độc lập `apps/api` lên Vercel (`src/entrypoints/vercel.ts` + `vercel.json`) và xác nhận biến môi trường production.
- [ ] Kiểm tra build Docker image từ `apps/api/Dockerfile` và chạy thử container cục bộ sẵn sàng cho Google Cloud Run.
- [ ] Kiểm tra deploy `apps/web` lên Vercel, cấu hình CORS và kiểm thử toàn bộ luồng end-to-end trên môi trường staging/production.
