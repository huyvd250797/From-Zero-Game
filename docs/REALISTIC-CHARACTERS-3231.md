# From Zero V3.23.1 — Realistic Character & Motion Engine

Bản bổ sung phát triển trên V3.23.0 — Living City Integration. ZIP V3.22.3 được gửi lại trùng bản nền đã sử dụng để xây V3.23.0. Bản nâng cấp tiếp nối các tính năng Living City.

## Trải nghiệm

1. Bắt đầu game hoặc mở save hiện có.
2. Chọn **Nhân vật → Ngoại hình nhân vật**. Dùng **Cận mặt**, **Toàn thân** và **Xoay nhân vật** để xem hình khối, tóc, mặt và trang phục của lựa chọn hiện tại. Nút **Hủy** ở trái và **Lưu ngoại hình** ở phải.
3. Thử đi bộ, chạy, dừng và đổi hướng. Quan sát nhịp bước từ camera top-down. Có thể dùng bộ chọn động tác trong cửa sổ ngoại hình để so sánh ở cùng góc máy.
4. Thử lấy xe, đỗ rồi xuống xe. Nhân vật có tư thế theo loại phương tiện và dùng điểm tiếp cận bên cạnh xe. Kiểm tra hành khách bus ở trạm và các NPC đang đón con.
5. Vào một công trình đã hỗ trợ nội thất. Nhịp bước theo chuyển động thật của nhân vật trong phòng. Tư thế ngồi, đọc, làm việc và các hoạt động nội thất tiếp tục dùng trạng thái tương tác hiện có.

## Kỹ thuật

- Mô hình gốc do source tạo gồm đầu, cằm, hốc mắt, mũi, tai, bề mặt tóc, cổ áo, đường may, giày và ba lô. Bốn GLB nam/nữ có hai mức chi tiết. Mẫu mặc định có 5.604 tam giác ở mức cao và 1.140 tam giác ở mức thấp. Hình học GPU dùng chỉ mục và các màu vertex tuyến tính, giữ rig 13 xương tương thích.
- Nhịp bước dựa trên quãng đường đã đi. Chân tiếp đất neo theo pha bước, chân còn lại nhấc khi vung. Phần chuyển tư thế hòa trộn ở ngoài trời và trong nội thất. Nhân vật đứng yên khi tạm dừng. Giảm chuyển động, tốc độ rất cao và tải lại dùng tư thế đích để tránh phát lại động tác lên/xuống xe.
- Lớp hiển thị không ghi lại vé, chi tiêu hoặc trạng thái hoạt động. Điểm xuống xe người chơi được thử ở hai bên, kiểm tra đường đi và xe đang đỗ gần đó. Xe giữ vị trí đã đỗ. Khi không có điểm bên nào phù hợp, game dùng vị trí xuống dự phòng của cơ chế cũ.
- Chuyển động lên/xuống dùng các điểm tiếp cận và dáng người tương ứng. Cửa xe hoạt họa riêng cho từng mẫu, hoạt ảnh qua cửa riêng của từng kiến trúc và in-game face micro-animation vẫn là phạm vi mở.
- Không thay đổi cấu trúc save. Không cần chạy migration SQL. Tỷ lệ cơ thể theo tuổi, ngoại hình và hoạt ảnh dùng chung dữ liệu giữa Three.js và đường hiển thị dự phòng. LOD và ngân sách hiển thị mobile hoạt động độc lập với số 497 NPC trong mô phỏng.

## Chạy và kiểm tra

Dùng Node.js 20+ và npm. Three.js khóa ở 0.180.0. Game dùng lưu trữ trình duyệt. Giải nén, mở thư mục chứa `package.json`, sau đó chạy:

```bash
npm ci
npm run dev
```

Mở **http://localhost:5173**. Để dựng và kiểm tra bản production, dừng server dev trước khi dùng preview cùng cổng:

```bash
npm run build
npm run verify:release
npm run smoke:http
npm run preview
```

Có thể tái tạo bốn GLB từ source bằng `node scripts/generate-character-glb.mjs`. Không cần tài khoản, khóa API hoặc tải mô hình bên ngoài. Thông tin push GitHub, cấu hình Vercel và phương án nâng cấp nằm trong [hướng dẫn phát hành](LIVING-CITY-323.md). Cấu hình Vercel hiện có dùng preset Other, `npm ci`, `npm run build` và thư mục `dist`.

Nếu lỗi màn tải, dùng **Thử lại**, đối chiếu log build và kiểm tra tài nguyên qua `npm run verify:release`. Xuất save trước khi xóa dữ liệu website hoặc quay lại bản cũ.

## Mốc tiếp theo

**V4.0.0 — Realistic Life Simulation** tập trung nghiệm thu toàn bộ hành trình và phát hành. So sánh FPS, frame time và thời gian tải trên PC/iPhone thật, kiểm tra save giữa hành trình, xác nhận tương thích bản lưu cũ và nghiệm thu PWA trên URL Vercel.
