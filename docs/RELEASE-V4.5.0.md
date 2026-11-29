# From Zero V4.5.0 — Elevated Metro System

## 1. Tổng quan

Có source tuyến M1 với 8 ga, 4 đoàn 3 toa, ray hai chiều, vé lượt và một hành trình NPC thử nghiệm. Bản phát triển đang nghiệm thu một phần. Kết quả build/test và số đo nằm trong QA.

## 2. Chức năng

Người chơi tới lối ga, mua vé, qua cổng, đi lên, chờ tàu mở cửa, lên tàu và ra tại ga đích. Có hoàn vé trước khi vào, đổi xuống ga kế tiếp, HUD và theo dõi đoàn. Dùng Menu Metro M1 hoặc tìm Ga Metro trên World Map.

## 3. Thiết kế

Ga lấy cảm hứng thẩm mỹ Metro Việt Nam với mái vòm, kính và biển tên. M1 có sơ đồ tuyến bấm chọn ga, hai hướng, ETA từ state. Tên/vị trí ga, giá vé và tỷ lệ do lần triển khai lựa chọn, liệt kê trong METRO-450.md.

## 4. Kiến trúc

Tách layout/rail sampling, simulation và scene. World clock hiện hành điều khiển cập nhật một giây game và phần lẻ giữa các phút. Chuyển trạng thái có kiểm điều kiện; camera và mesh chỉ đọc state.

## 5. Đồ họa

Asset procedural gốc, dùng Three.js r180. Có ba LOD toa, bogie, kính, ghế, HVAC, đèn và cửa chuyển động cơ bản. Gom geometry tĩnh theo vật liệu, chia sẻ geometry đoàn tàu. Nghiệm thu mỹ thuật gần/xa, tỷ lệ đường cong và chi tiết cơ khí còn một phần.

## 6. Giao thông

Ray tách mạng đường bộ. Block giữ theo chiều dài đoàn và vùng phía trước; tàu dừng/chờ khi chưa được cấp. Trụ có vị trí đã kiểm tránh đường và có collision mặt đất. Tầng rail/station giúp xe dưới cầu tiếp tục đi.

## 7. NPC

Một cư dân hiện có được chọn theo tuyến đi bộ khả thi. Có nhà, nơi làm, vé, chuyến đi và quay về cùng ID. Ngân sách dùng kinh tế cư dân nền cộng chi phí vé đã lưu. Chưa có planner nhu cầu Metro cho toàn dân và đồng bộ attendance tổng quát.

## 8. Depot và hành trình

Đội tàu hữu hạn xuất depot theo hàng chờ, phục vụ hai hướng, quay về và bảo dưỡng. Tốc độ, vị trí dọc ray, cửa, manifest và thời điểm sự kiện đều nằm trong save. Lịch theo ngày và tối ưu headway còn thiếu.

## 9. Kinh tế

Vé lượt trừ tiền qua Financial Ledger một lần. Refund kiểm trạng thái vé. Operator ghi tổng thu, hoàn và chi phí bảo dưỡng phát sinh. Sổ điện, lương nhân viên và kinh doanh vận tải đầy đủ chưa có.

## 10. Hiệu năng

Giữ atlas/zoom hysteresis và scheduler V4.4.1. Metro tải tối đa một tile tĩnh mỗi frame với cache 28 mục; 22 mục hiển thị ưu tiên gần. Các train model chia sẻ tài nguyên. Chỉ số đo Chromium được báo riêng với đơn vị và cấu hình. Thiết bị vật lý, nhiệt/pin và 60 phút chơi còn chờ.

## 11. Dữ liệu

Schema 1 và khóa save hiện hành dùng lại. Nhánh metro tùy chọn chứa fleet, block, vé, manifest, NPC, lịch sử và sự cố. Master Data và asset GLB baseline được so sánh với ZIP gốc. Không cần migration mới. Hướng dẫn rollback nằm trong METRO-450.md.

## 12. Kiểm thử

Full regression, Three.js integration, mô phỏng dài hạn và các fixture Metro kiểm vé, chuyến đi, collision tầng, NPC nhiều ngày và dữ liệu hỏng. Chi tiết kết quả thật và AC/TC nằm trong docs/qa.

## 13. Build và triển khai

Node.js ≥20, npm ci, npm run build, npm run verify:release, npm run smoke:http. Native Preview kiểm riêng. Vercel giữ root From-Zero, output dist. Chưa push hoặc deploy trong lần bàn giao này.

## 14. Gói bàn giao

FromZero-V4.5.0-Elevated-Metro-System.zip là full source, gồm tài sản, lockfile, cấu hình, tests và tài liệu. Loại dependency đã cài, build và cache. CRC, số tệp, dung lượng và SHA-256 xác minh sau đóng gói. Log hồi quy đầy đủ bàn giao riêng.

## 15. Roadmap

Giữ đủ 20 mốc từ V4.1.0 đến V5.0.0 trong ROADMAP-V5.md, lịch sử tới V4.0.0 trong ROADMAP-V4.md. V4.5.0 có source và nghiệm thu một phần. Còn 15 mốc chính sau V4.5.0. Vị trí 5/20 chưa được coi là 25% nghiệm thu hoàn tất.

## 16. Phiên bản tiếp theo

V4.6.0 — Underground Metro & Multilevel World. Mở rộng ray/ga ngầm, graph chuyển tầng, camera cắt lớp, collision cao độ và streaming. Tái sử dụng vé, fleet, schedule, block và passenger journey M1. Kiểm hành trình từ đường xuống ga ngầm và chuyển tuyến trên cao, save/reload trong thang hoặc trên tàu. V4.7.0 tiếp tục liên thông bus, Metro và phà.
