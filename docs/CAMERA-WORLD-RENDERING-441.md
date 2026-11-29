# From Zero V4.4.1 — Camera & World Rendering Performance

## Camera và chuyển cảnh

- Chơi cận và tầm trung dùng renderer top-down hiện có. Nút toàn cảnh canh tâm và khung chiếu theo kích thước cả vùng An Lạc.
- Pinch đo khoảng cách, góc và tọa độ tâm. Camera đảo phép chiếu của tâm cũ rồi áp dụng thay đổi zoom, xoay và dời điểm nhìn. Khi đến ranh giới bản đồ, clamp giới hạn tâm camera.
- Atlas kích hoạt dưới zoom 0,38 và trả về 3D từ 0,50. Khoảng đệm chống nhấp nháy khi zoom dao động. Trong lúc dựng cảnh quay về, lớp atlas vẫn ở trên canvas trò chơi. Nút, HUD và thao tác canvas tiếp tục dùng đường xử lý hiện có.
- Atlas có hai bề mặt lưu ảnh 768×768. Địa hình thô phủ toàn vùng ngay lúc khởi tạo. Từng dải được tô lại chi tiết theo ngân sách nhỏ. Hạ tầng được vẽ một lần. Các điểm động đọc trực tiếp từ vị trí game, bao gồm hành trình đang bật. Marker máy bay trên atlas chiếu xuống mặt bản đồ.
- Mô phỏng dùng đồng hồ và trạng thái gốc ở cả hai chế độ. Cập nhật xe, người đi bộ và tác nhân va chạm được dùng chung với 3D. Khi ở atlas, bỏ qua dựng mesh động, pass 3D và hiệu ứng màn hình 3D. Tên nhân vật rời được ẩn để giảm nhiễu toàn cảnh.

## Streaming và tài nguyên

- Bản gốc dựng đồng bộ mỗi chunk đang thấy khi cache rỗng. Bộ lập lịch mới chỉ tạo tối đa một mục cache mỗi lần render, ưu tiên vùng chưa có hình gần tâm, rồi mới nâng LOD và tải trước hướng dịch chuyển. Chunk LOD thấp đã có có thể được dùng trong lúc làm bản chi tiết.
- Trần Three.js lần lượt là 64, 76 hoặc 92 mục tùy cấu hình, tính cả hai LOD và tải trước. Hai renderer fallback dùng trần 76. Kích thước bản đồ và đơn vị phân vùng không đổi. Ngưỡng bắt đầu dùng chunk vùng gộp 96 m ở zoom xa chuyển lên 0,76.
- GPU cleanup dùng đúng vòng đời có sẵn của từng renderer. Shader và vật liệu của xe, nhân vật, đèn đường/đèn xe và model ở tầm cận tiếp tục đi qua các pipeline gốc. Các mức FPS và cấu hình chất lượng được giữ nguyên.
- World Inspector JSON có chế độ hiển thị, số chunk đã dựng, hàng chờ, mức sẵn sàng, dung lượng cache theo số mục và thời gian chuẩn bị chunk.
- Bộ đếm draw call, tam giác và texture trong atlas là mẫu 3D gần nhất. `viewMode` xác định khi nào mẫu đó thuộc cảnh trước.
- Một mục hình học vẫn cần được tạo đồng bộ. Giới hạn lượt dựng giảm dồn tải nhưng thời gian mỗi mục phụ thuộc dữ liệu và phần cứng. Cú dịch camera rất xa có thể cần nhiều khung hình để hoàn tất 3D.

## Dữ liệu và phát hành

Ba nhánh renderer tiếp tục dùng Three.js r180 production / WebGL fallback / native preview như bản gốc. Không cần migration. Cài bằng `npm ci`, build `npm run build` và xác minh `npm run verify:release`, `npm run smoke:http`. Kiểm tra native riêng bằng `npm run build:native-preview`. Kết quả snapshot nằm trong [QA](qa/V4.4.1-RESULTS.txt).

Nếu cần rollback, dùng đầy đủ source V4.4.0 và cùng origin. Mở lại ứng dụng sau khi service worker đổi tài nguyên. Giữ bản lưu đang có hoặc nhập lại bản xuất trước khi thử nếu muốn quay về đúng thời điểm.
