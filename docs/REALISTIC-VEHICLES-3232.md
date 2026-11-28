# From Zero V3.23.2 — Realistic Vehicle Graphics Overhaul

V3.23.2 là bản bổ sung trước V4.0.0, nâng cấp từ ZIP V3.23.1 — Realistic Character & Motion Engine.

## Danh mục đã cập nhật

| Nhóm | Mẫu hoặc biến thể |
|---|---|
| Dân dụng cơ bản | Xe đạp, xe máy, ô tô phổ thông, ô tô điện, ô tô cao cấp và xe tải thùng |
| Bộ sưu tập | Honda City, Honda Civic, Kia K3, Kia K5, Toyota Vios, Toyota Fortuner, VinFast VF 6, VF 7, VF 8 |
| Công cộng | Xe buýt tuyến An Lạc và taxi |
| Dịch vụ | Honda CB250P CSGT, VinFast Lux A2.0 tuần tra, xe cấp cứu, xe chữa cháy, xe cứu hộ sàn trượt và xe vận tải hậu cần |

Vỏ xe, cụm đèn, vành, lốp, kính và các chi tiết đọc được từ top-down được làm bằng lưới 3D gốc. Bộ 9 mẫu ô tô có 27 GLB dựng lại ở ba mức chi tiết. Xe dân dụng khác và xe dịch vụ dùng lưới tham số có hình dáng riêng, chia mức chi tiết. Xe chữa cháy có cabin và thùng bo góc, giữ cụm thiết bị và beacon. Bus có cửa trượt hiển thị theo trạng thái dừng và bảng số tuyến. Xe cấp cứu có thân van, xe cứu hộ có sàn trượt thể hiện bằng hình học, xe hậu cần có mui bạt. Mô hình mang phong cách bán hiện thực và dùng thiết kế tham chiếu của dự án. Sơn và kính phản xạ ánh sáng môi trường mô phỏng.

## Cách xem và nghiệm thu

1. Mở **Phương tiện & giao thông → Danh mục xe 3D** trên bản lưu hoặc game mới.
2. Chọn một trong 23 mẫu, kéo thanh xoay và đổi **Studio / Ban đêm / Bề mặt ướt**.
3. Thử **Đèn phanh** ở xe dân dụng, **Mở cửa xe buýt** ở bus và **Đèn ưu tiên** ở xe dịch vụ có beacon.
4. Ra đường xem bánh quay, đèn phanh khi xe giảm tốc, cửa bus khi dừng và phương tiện đang được điều động. Các nút trong danh mục chỉ dùng để xem trước.

Mặt cắt cabin và trình xem nội thất hiện có vẫn truy cập từ màn xem xe của bộ sưu tập. Hình học chi tiết tập trung vào ngoại thất. Kích thước va chạm, giá bán, lịch bus, quyền sở hữu và các dữ liệu save dùng quy tắc hiện có.

## Chạy và kiểm tra

Yêu cầu Node.js 20+ và npm. Giải nén rồi mở thư mục chứa `package.json`.

```bash
npm ci
npm run dev
```

Mở http://localhost:5173. Để xem bản production, dừng server dev trước khi chạy preview ở cùng cổng:

```bash
npm run build
npm run verify:release
npm run smoke:http
npm run preview
```

Chạy `node scripts/bake-realistic-vehicles.mjs` để tái tạo 27 tệp GLB và inventory. Dự án dùng Three.js 0.180.0 theo lockfile. Không cần biến môi trường hay migration SQL. Để triển khai từ GitHub, áp dụng cấu hình Vercel hiện có gồm `npm ci`, `npm run build`, output `dist` và preset **Other**. Xem quy trình [push GitHub, triển khai và quay lại phiên bản trước](LIVING-CITY-323.md).

Nếu màn tải gặp lỗi, bấm **Thử lại**, kiểm tra version trong trang và dùng `npm run verify:release` để đối chiếu tài nguyên. Xuất save trước khi xóa dữ liệu website hoặc đổi bản.

## Mốc kế tiếp

V4.0.0 — Realistic Life Simulation tập trung nghiệm thu tích hợp. So sánh cảnh giờ cao điểm, mưa và ban đêm trên thiết bị thật. Dùng cùng hành trình để kiểm tra giao thông, lưu/tải, đồ họa nhân vật, phương tiện và cập nhật PWA trên Vercel.
