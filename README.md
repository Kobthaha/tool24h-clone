# Tool24h — static clone (dump + admin demo)

Bản clone tĩnh của `https://occhocammom.gt.tc/` chạy được trên GitHub Pages (không cần PHP).
Toàn bộ `ajax.php` được giả lập phía trình duyệt bằng `assets/clone-shim.js`; dữ liệu lưu trong `localStorage`.

## Cấu trúc

```
index.html            trang chủ (clone từ bản gốc, link đã trỏ sang html tĩnh)
prices.html           bảng giá key (clone)
login.html            đăng nhập / đăng ký (local)
admin.html            bảng quản trị (chỉ role admin)
tool.html             trang dự đoán mô phỏng (?slug=...)
assets/               css/js/ảnh gốc + clone-shim.js
```

## Tài khoản mặc định

| Vai trò | Tên đăng nhập | Mật khẩu |
|---|---|---|
| Quản trị viên | `admin` | `Admin@2026` |
| Người dùng demo | `demo` | `demo123` |

Đổi mật khẩu admin trong `admin.html` → tab Người dùng → Đổi MK.

## Chức năng admin

- Tổng quan: số người dùng, số tài khoản có key/VIP, số admin, số cổng game.
- Người dùng: cấp/bỏ VIP, gia hạn key +7 ngày, đổi mật khẩu, xoá, tạo tài khoản mới (user/admin).
- Giftcode: thêm/xoá mã giảm giá (dùng ở giỏ mua key).
- Cấu hình: sửa thông báo quan trọng trên trang chủ, reset dữ liệu demo.

## Chạy local

Mở thư mục bằng một static server bất kỳ, ví dụ:

```powershell
# trong thư mục tool24h-clone
python -m http.server 8000
# hoặc mở trực tiếp index.html cũng chạy (không cần server)
```

## Deploy GitHub Pages

Cần một Personal Access Token (classic: scope `repo`, hoặc fine-grained: quyền `Contents` + `Pages` + `Administration` cho repo mới).

```powershell
powershell -ExecutionPolicy Bypass -File .\deploy.ps1 -Token "ghp_xxx" -Repo "tool24h-clone"
```

Script tạo repo, push toàn bộ file qua Contents API (không cần cài git), bật GitHub Pages và in ra URL `https://<username>.github.io/tool24h-clone/`.

Nếu repo đã tồn tại, script cập nhật đè file.

## Ghi chú

- Đây là bản demo tĩnh: mật khẩu hash bằng djb2 lưu localStorage, không phải bảo mật thật.
- Dự đoán trong `tool.html` là mô phỏng cục bộ, không liên quan thuật toán của site gốc.
- Các ảnh game vẫn trỏ CDN ngoài (catbox/file.tool24h.site) như bản gốc.
