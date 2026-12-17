# Tool24h — static clone (dump + admin demo)

Bản clone tĩnh của `https://occhocammom.gt.tc/` chạy trên GitHub Pages (không cần PHP).
Toàn bộ `ajax.php` được giả lập phía trình duyệt bằng `assets/clone-shim.js`; dữ liệu lưu trong `localStorage`.
Không có đăng nhập/đăng ký — mọi chức năng mở trực tiếp.

## Cấu trúc

```
index.html            trang chủ (clone từ bản gốc, link đã trỏ sang html tĩnh)
prices.html           bảng giá key (clone)
admin.html            bảng quản trị (mở trực tiếp, không cần đăng nhập)
tool.html             trang dự đoán mô phỏng (?slug=...)
assets/               css/js/ảnh gốc + clone-shim.js
```

## Chức năng

- Trang chủ: toàn bộ giao diện gốc, danh sách cổng game, nút vào tool/dự đoán.
- tool.html: dự đoán TÀI/XỈU mô phỏng, độ tin cậy, lịch sử phiên, đếm ngược.
- admin.html: tổng quan, danh sách người dùng (tạo/xoá/VIP/gia hạn key/đổi MK), giftcode, sửa thông báo trang chủ, reset dữ liệu demo.
- prices.html: bảng giá key.

## Chạy local

Mở trực tiếp `index.html` hoặc dùng static server bất kỳ:

```powershell
python -m http.server 8000
```

## Deploy GitHub Pages

```powershell
powershell -ExecutionPolicy Bypass -File .\deploy.ps1 -Token "ghp_xxx" -Repo "tool24h-clone"
```

Script tạo repo, push toàn bộ file qua Contents API, bật GitHub Pages và in URL `https://<username>.github.io/tool24h-clone/`.

## Ghi chú

- Bản demo tĩnh: không có backend, mọi thứ chạy bằng JS + localStorage.
- Dự đoán trong `tool.html` là mô phỏng cục bộ, không liên quan thuật toán của site gốc.
- Ảnh game vẫn trỏ CDN ngoài (catbox/file.tool24h.site) như bản gốc.
