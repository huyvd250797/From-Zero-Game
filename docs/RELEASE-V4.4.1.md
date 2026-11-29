# From Zero V4.4.1 — Camera & World Rendering Performance

## 1. Tổng quan và chỉ số

Bản vá hiệu năng camera và dựng cảnh cho V4.4.0. Chỉ số thiết kế gồm tối đa một mục chunk mới mỗi khung hình, trần cache theo renderer và cơ chế giữ atlas đến lúc 3D sẵn sàng. Thời gian đo trước/sau và phạm vi nghiệm thu ở [báo cáo QA](qa/V4.4.1-RESULTS.txt).

## 2. Chức năng

Tự động chuyển atlas theo zoom, giữ điểm neo khi cuộn hoặc chụm hai ngón, quay về cảnh chơi bằng **Về bản thân**. Nút toàn cảnh canh cả vùng An Lạc. Atlas dùng dữ liệu game cho vị trí người chơi, tàu, máy bay và đường đang chỉ dẫn.

## 3. Thiết kế

HUD tồn tại trong các mức zoom. Atlas dùng địa hình và đường có tên, cảng, ALX và vùng nước. Nhãn được giới hạn để tránh chồng lấn. Nhấn và kéo vẫn đi qua canvas của gameplay. Camera duy trì góc nhìn top-down.

## 4. Kiến trúc

Ba renderer dùng bộ lập lịch cache chung. Mô phỏng giao thông dùng cùng hàm cập nhật ở atlas và 3D. Atlas dùng canvas 2D cùng phép chiếu camera. [Kiến trúc và thông số](CAMERA-WORLD-RENDERING-441.md).

## 5. Đồ họa

Đường dựng vật liệu, đèn, bóng, hoạt ảnh nhân vật và model xe đang dùng ở tầm cận được tái sử dụng. Atlas đơn giản hóa địa hình và kiến trúc theo khoảng cách xem. Kiểm tra ảnh ngày/đêm trên mọi thiết bị còn mở.

## 6. Giao thông

Atlas giữ tuyến GPS đang bật và đọc vị trí hàng không/hàng hải từ trạng thái có sẵn. Xe đường bộ tiếp tục cập nhật tác nhân có thể va chạm. Quy tắc chạy xe dùng bản V4.4.0.

## 7. NPC

Tiến trình NPC, đồng hồ và trạng thái người đi bộ tiếp tục cập nhật khi nhìn toàn cảnh. Avatar, bảng tên riêng và hiệu ứng 3D xuất hiện trong cảnh 3D. Thay đổi chỉ tập trung vào camera và phần trình bày.

## 8. Logistics

Tiến trình lô ULD, container, máy bay và tàu tiếp tục được quản lý bởi các module baseline. Hành trình và trạng thái lưu có hồi quy độc lập.

## 9. Kinh tế

Bản vá không sửa định giá, giá vé, tồn kho hoặc cách ghi giao dịch. Kiểm tra tương thích lưu/tải đối chiếu tiền, vé và hành lý của các fixture trong game.

## 10. Hiệu năng

Phần tốn CPU/GPU ở zoom toàn vùng được thay bằng hai lớp atlas cố định. Từng lần nâng LOD có giới hạn. Mục tiêu PC/Mobile giữ theo cấu hình hiện hành. Số liệu SwiftShader là mốc so sánh trong môi trường kiểm thử. FPS, nhiệt và pin thiết bị thật chờ nghiệm thu.

## 11. Dữ liệu

Bản lưu schema 1 và khóa lưu hiện có dùng lại. Không có migration. Master Data được so sánh từng tệp với ZIP V4.4.0. Bản lưu từ V4.4.0 và rollback được kiểm thử theo fixture.

## 12. Kiểm thử

Full unit regression và Three.js integration chạy qua production gate. Ca thử bổ sung kiểm neo camera, ngưỡng chuyển atlas, giới hạn cache và hoàn thiện LOD. Xem kết quả thực tế, lệnh, cảnh thử và phần chưa đo trong [QA](qa/V4.4.1-RESULTS.txt).

## 13. Build và triển khai

Dùng Node.js 20 trở lên, `npm ci`, `npm run build`, `npm run verify:release` và `npm run smoke:http`. Vercel dùng cấu hình và output `dist` hiện có. Bản phát hành xác minh trên môi trường cục bộ. Triển khai Vercel chưa thực hiện.

Để rollback, cài lại ZIP V4.4.0 trên cùng origin rồi tải lại để PWA đổi cache. Giữ một bản xuất save riêng trước khi thay bản triển khai.

## 14. Gói bàn giao

Full source `FromZero-V4.4.1-Camera-and-World-Rendering-Performance.zip`, bao gồm tài sản, tài liệu, test và cấu hình build. Dependency cài lại từ lockfile. Gói không chứa `node_modules` và thư mục build. CRC, số mục, dung lượng và SHA-256 được xác minh khi đóng gói.

## 15. Roadmap

V4.4.1 là bản vá bổ sung sau V4.4.0. [Roadmap đầy đủ và trạng thái 20 mốc đến V5.0.0](ROADMAP-V5.md). [Các mốc đến V4.0.0](ROADMAP-V4.md).

## 16. Phiên bản tiếp theo

**V4.5.0 — Elevated Metro System.** Xây tuyến trên cao, ga, depot, điều phối tàu, vé và hành trình NPC. Kết nối ALX, trung tâm và khu dân cư bằng các tuyến đến ga có thật. Kiểm tra chuyển cao độ, xung đột với mạng đường và tương thích hành trình đã lưu. Metro ngầm và tích hợp đa phương thức tiếp tục theo V4.6.0 và V4.7.0.
