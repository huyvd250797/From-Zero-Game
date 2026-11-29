# From Zero V4.6.0 — Underground Metro & Multilevel World

Bản triển khai một phần. Baseline là ZIP V4.5.0 người dùng gửi. Three.js giữ 0.180.0, PWA, Vercel và góc nhìn top-down.

Đã thêm M2 hai chiều với 6 ga, 4 đoàn tàu và vé lượt. M2 sử dụng factory từ engine/renderer M1, giữ ID M1. Tuyến M2 vòng khoảng 700 đơn vị, ray cao độ -12, sảnh -5 và platform -11,1. Ga trung chuyển tại Quảng trường dùng lối vào chung (138,89). Vé chuyển tuyến hiện mua riêng sau khi ra ga, giá M2 8.000 cộng 1.000 mỗi chặng. Chưa có chuyển tuyến nội bộ hoặc vé mạng dùng chung.

Dùng Menu → Metro M2, chọn ga → Đi đến. Tại lối vào dùng Tương tác → Mua vé M2 → Xuống ga B1 – B2. Đóng cửa sổ để thời gian tiếp tục. Camera Auto theo nhân vật, bộ chọn Mặt đất/B2 thay đổi hiển thị. Khi xem ngầm, các đối tượng bề mặt được ẩn tạm thời và khôi phục sau pass render, collision và state được giữ.

WorldSpace có 12 volume và connector thang theo tuyến 3D. Đây là nền tảng truy vấn, chưa phải bộ tìm đường đa tầng tổng quát. Scene hầm có ray, thành và đèn kỹ thuật bằng geometry procedural. Chưa có asset chuyên nghiệp tải ngoài.

Công trình không có cờ interactive được bỏ kiến trúc 3D nặng, thay bằng dấu nền phẳng. ID, dữ liệu nơi ở/nơi làm và footprint navigation được giữ. Một số lô vẫn chặn đường đi dù phần nhà đã lược bỏ; việc tháo footprint cần rà soát đời sống NPC trước khi thực hiện. Chưa xác nhận giảm FPS/độ nóng trên thiết bị thật.

Các P0 chưa hoàn thành gồm portal dốc kỹ thuật, elevator/escalator chức năng, cửa chắn interlock, network ticket, chuyển tuyến nội bộ, NPC sử dụng M2, crowd, dịch vụ thương mại, nghề Metro, cứu hộ ga và acoustic zones. M2 còn dùng màu và cấu kiện M1, chưa có biến thể cam hoàn chỉnh. Scene ga M2 tỷ lệ/hướng platform cần nghiệm thu mỹ thuật. Chưa được coi là hoàn tất đặc tả V4.6.0.

Save schema 1 thêm nhánh underground tùy chọn. Bản cũ được giữ, state M1 độc lập. Khi rollback, đưa nhân vật ra mặt đất và xuất save trước nâng cấp. Không cần chạy migration mới.

Chạy npm ci và npm run dev. Build theo npm run build, npm run verify:release, npm run smoke:http. Chưa push hoặc deploy. Xem QA để biết gate nào thực sự đạt. Các mục chưa thử ghi NOT RUN.

Roadmap giữ V4.6.0 nghiệm thu một phần, tiếp theo V4.7.0 Unified Public Transportation, rồi V4.8.0 Real Economy & Supply Chain. Toàn bộ 20 mốc vẫn trong ROADMAP-V5.md. Còn 14 mốc chính sau V4.6.0.
