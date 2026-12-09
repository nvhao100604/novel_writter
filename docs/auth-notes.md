# Auth & Session Notes (`apps/api` & `apps/web`)

> Cập nhật lần cuối: **2026-12-09**

---

## 1. Hành vi thu hồi phiên bằng `token_version` khi Logout

### Cơ chế hiện tại (MVP)
- Mỗi user có cột `token_version` (`integer`, mặc định `0`) trong bảng `users` ([users.ts](../apps/api/src/infrastructure/db/schemas/users.ts)).
- Refresh Token (`HttpOnly` cookie, `Path=/api/auth`) mang payload `{ sub: userId, tokenVersion }`.
- Khi gọi `POST /api/auth/logout`, backend thực hiện:
  1. Tăng `users.token_version = token_version + 1` trong database ([service.ts](../apps/api/src/modules/auth/service.ts)).
  2. Xóa `HttpOnly` refresh cookie trên trình duyệt hiện tại.
- Khi gọi `POST /api/auth/refresh`, nếu `payload.tokenVersion !== user.tokenVersion`, API trả về `401 Unauthorized` và xóa refresh cookie.

### Lưu ý khi phát triển & sử dụng thực tế
- **Đăng xuất trên toàn bộ thiết bị cùng lúc**: Vì `token_version` lưu ở cấp độ user (không tách theo từng thiết bị), việc bấm Logout ở 1 trình duyệt sẽ khiến refresh token của **tất cả các thiết bị/trình duyệt khác** của cùng user bị vô hiệu hóa khi đến lượt refresh (Access Token ngắn hạn vẫn hợp lệ cho đến khi hết hạn `15m`).
- **Lý do giữ nguyên cho giai đoạn MVP**:
  - Thiết kế gọn nhẹ, an toàn, không cần thêm bảng `refresh_tokens` hay job dọn dẹp token hết hạn.
  - Rất hữu ích khi cần thu hồi khẩn cấp toàn bộ phiên (ví dụ sau khi đổi mật khẩu).
- **Lưu ý khi làm UI trên `apps/web` & test**:
  - Tránh bất ngờ nếu test song song cùng 1 tài khoản trên 2 trình duyệt: đăng xuất ở trình duyệt A sẽ làm trình duyệt B bị yêu cầu đăng nhập lại ở lần refresh tiếp theo.
  - Có thể cân nhắc ghi rõ trong UX (nếu cần) hoặc đảm bảo interceptor tự refresh trên `apps/web` xử lý mượt trạng thái `401` (xóa state user hiện tại và điều hướng về trang đăng nhập).

### Hướng nâng cấp sau MVP (nếu cần đăng xuất từng thiết bị)
- Tạo bảng `user_sessions` (hoặc `refresh_tokens`) lưu `session_id`, `user_id`, `token_hash`, `user_agent`, `expires_at`, `revoked_at`.
- Khi logout thiết bị hiện tại chỉ đánh dấu `revoked_at` cho đúng `session_id`; giữ `token_version` hoặc nút **"Đăng xuất khỏi mọi thiết bị"** khi đổi mật khẩu / nghi ngờ lộ tài khoản.
