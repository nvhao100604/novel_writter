# Novel Platform

Nền tảng viết và đọc tiểu thuyết dạng blog, được xây dựng theo kiến trúc **Monorepo** (`pnpm workspace` + `Turborepo`) với ranh giới tách biệt rõ ràng giữa Frontend, Backend API và gói Contract dùng chung.

- Theo dõi kiến trúc & checklist phát triển: [`checklist.md`](./checklist.md)
- Nhật ký & tiến độ chi tiết: [`docs/progress.md`](./docs/progress.md)

---

## 1. Cấu Trúc Monorepo

```text
novel_writter-1/
├── apps/
│   ├── web/                # Next.js 16 (App Router, Tailwind CSS v4)
│   │   └── src/app/
│   │       ├── (public)/   # Khám phá truyện, chi tiết truyện, trình đọc chương
│   │       ├── (studio)/   # Dashboard tác giả, tạo truyện, trình soạn thảo chương
│   │       └── (library)/  # Kệ sách cá nhân & lịch sử đọc
│   └── api/                # Hono (TypeScript) + Drizzle ORM + PostgreSQL
│       └── src/
│           ├── app.ts              # Hono app thuần (không mở port)
│           ├── entrypoints/
│           │   ├── node.ts         # Adapter Node server (Local dev / Cloud Run)
│           │   └── vercel.ts       # Adapter Vercel Serverless (hono/vercel)
│           ├── infrastructure/
│           │   ├── env.ts          # Tự động nạp .env.local / .env
│           │   └── db/             # Drizzle client (TCP / Serverless) & 6 bảng schema
│           └── modules/            # auth, novels, volumes, chapters, reader, library
├── packages/
│   ├── contracts/          # @repo/contracts — Zod DTOs & Editor JSON AST (nguồn chia sẻ duy nhất)
│   └── tsconfig/           # @repo/tsconfig — Cấu hình TypeScript dùng chung
├── docs/
│   └── progress.md         # Báo cáo tiến độ dự án
├── checklist.md            # Source of truth về kiến trúc & kế hoạch triển khai
├── docker-compose.yml      # PostgreSQL 16 cục bộ (tùy chọn thay cho Neon)
├── neon.ts                 # Cấu hình dịch vụ Neon (Infrastructure as Code)
└── turbo.json              # Pipeline build / dev / typecheck
```

### Quy tắc ranh giới kiến trúc
- `apps/web` **không bao giờ** import trực tiếp Drizzle ORM, DB schema hay code từ `apps/api`.
- Mọi kiểu dữ liệu và Zod schema chia sẻ giữa Web và API đều đi qua `@repo/contracts`.
- `apps/api/src/app.ts` giữ thuần túy không phụ thuộc runtime; hạ tầng chạy chỉ nằm trong `src/entrypoints/`.

---

## 2. Yêu Cầu Môi Trường

- **Node.js**: `>= 20.0.0` (khuyến nghị Node 22/24)
- **pnpm**: `10.x` (`corepack enable`)
- **Database**: Tài khoản **Neon Postgres** (khuyến nghị) hoặc **Docker** để chạy PostgreSQL 16 cục bộ

---

## 3. Cài Đặt & Cấu Hình Biến Môi Trường

### Bước 1: Cài đặt dependencies
```bash
pnpm install
```

### Bước 2: Kết nối Cơ sở dữ liệu (chọn 1 trong 2 cách)

#### Cách A — Dùng Neon Postgres (Khuyến nghị)
```bash
# Cài Neon CLI (nếu chưa có)
npm i -g neon@latest

# Đăng nhập và kéo biến môi trường về .env.local
neon login
neon deploy
```
Lệnh `neon deploy` sẽ tự động tạo file `.env.local` ở thư mục gốc với:
- `DATABASE_URL` (pooled `-pooler`, dùng cho runtime queries)
- `DATABASE_URL_UNPOOLED` (direct, dùng cho Drizzle migrations / `db:push`)

#### Cách B — Dùng PostgreSQL 16 cục bộ qua Docker
```bash
docker compose up -d
```
Sau đó tạo file `.env.local` ở thư mục gốc (hoặc copy từ `apps/api/.env.example`):
```env
PORT=4000
CORS_ORIGIN=http://localhost:3000
DATABASE_URL=postgresql://novel_user:novel_password@localhost:5432/novel_db
DATABASE_URL_UNPOOLED=postgresql://novel_user:novel_password@localhost:5432/novel_db
DB_DRIVER=tcp
```

Với Frontend (`apps/web`), có thể copy `apps/web/.env.example` sang `apps/web/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:4000
```

### Bước 3: Đồng bộ Schema lên Database
```bash
pnpm db:push
```

---

## 4. Các Cách Chạy Dự Án

### Chạy toàn bộ Monorepo ở chế độ phát triển (Web + API + Contracts watch)
```bash
pnpm dev
```
- **Web (`@repo/web`)**: `http://localhost:3000`
- **API (`@repo/api`)**: `http://localhost:4000`
  - Kiểm tra sức khỏe hệ thống & kết nối DB: `GET http://localhost:4000/health`

### Chạy riêng từng ứng dụng
```bash
# Chỉ chạy API (Hono Node server)
pnpm --filter @repo/api dev

# Chỉ chạy Web (Next.js 16)
pnpm --filter @repo/web dev

# Chạy API với driver HTTP Serverless của Neon để test trước khi deploy Vercel
DB_DRIVER=serverless pnpm --filter @repo/api dev
```

### Build & Kiểm tra TypeScript
```bash
# Build toàn bộ workspace (Turborepo tự build @repo/contracts trước)
pnpm build

# Kiểm tra lỗi TypeScript toàn bộ workspace
pnpm typecheck

# Chạy bản production đã build
pnpm --filter @repo/api start
pnpm --filter @repo/web start
```

### Các lệnh Quản lý Database (Drizzle ORM)
```bash
pnpm db:generate   # Sinh file SQL migration mới vào apps/api/drizzle/
pnpm db:push       # Đẩy trực tiếp schema hiện tại lên DB (dùng DATABASE_URL_UNPOOLED)
pnpm db:migrate    # Chạy các file migration đã sinh
pnpm db:studio     # Mở giao diện Drizzle Studio để xem dữ liệu
```

---

## 5. Hướng Dẫn Deploy Độc Lập

### Deploy `apps/api` lên Vercel (Serverless)
- Đã cấu hình sẵn `apps/api/vercel.json` trỏ về `src/entrypoints/vercel.ts`.
- Thiết lập Root Directory trên Vercel là `apps/api`, thêm biến môi trường `DATABASE_URL` và `CORS_ORIGIN`.

### Deploy `apps/api` lên Google Cloud Run (Docker)
Build Docker image từ **thư mục gốc monorepo**:
```bash
docker build -f apps/api/Dockerfile -t novel-platform-api .
docker run -p 8080:8080 -e DATABASE_URL="postgresql://..." novel-platform-api
```

### Deploy `apps/web` lên Vercel
- Thiết lập Root Directory trên Vercel là `apps/web`.
- Thêm biến môi trường `NEXT_PUBLIC_API_URL` trỏ về URL của `apps/api`.
