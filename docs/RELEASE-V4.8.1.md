# V4.8.1 — Smart NPC Mobility & Underground Parking

Baseline: V4.8.0 Real Economy & Supply Chain (ZIP người dùng gửi). Trạng thái: PARTIAL, chưa nghiệm thu stable.

## Đã triển khai
- `underground-parking.js`: chỗ đỗ hữu hạn, phân loại phương tiện, phân tầng logic, mã chỗ riêng, tìm cổng hợp lệ theo footprint; có kiểm tra đường và vật cản. Ưu tiên công trình, sau đó bãi công cộng/mặt đất. Công suất là heuristic từ footprint, chưa phải thiết kế kiến trúc từng tòa.
- `resident-itinerary.js`, `scheduled-citizens.js`: phân bổ chỗ đỗ tại nhà và điểm đến cho core residents, chặng dốc vào/ra hầm, xe giữ ID theo chủ; lịch ngày nghỉ, fallback bus, cache lịch trình. Giữ nguyên dân số nguồn và schema save.
- `mobility-parking.js`, `renderer.js`, `vehicle-visual.js`, `three-vehicle-assets.js`: xe đã đỗ ngầm tồn tại ở tầng dữ liệu, không tham gia render/collision mặt đất; cổng/dốc đơn giản và hạ độ cao xe lúc ra/vào. Không dựng nội thất hầm.
- `npc-density.js`, `main.js`, `population.js`: ngân sách NPC hiển thị thông thường dùng chung theo chất lượng; ID dedup và ưu tiên tương tác. Actor cần bảo vệ có thể vượt cap. Không xóa cư dân.
- `economy-citizens.js`: dùng khả năng thanh toán hiện có cho lựa chọn bus fallback. Không thêm nguồn tiền độc lập.
- Inspector: số chỗ đỗ và trạng thái slot, thông tin công trình; cập nhật version và manifest.

## So sánh logic lịch trình ngày đầu — 432 core residents
| Chỉ số | V4.8.0 | V4.8.1 |
|---|---:|---:|
| Có cặp chỗ đỗ nhà/điểm làm việc (339 người có xe) | 97 | 335 |
| Chỉ đi bộ | 304 | 78 |
| Có chặng xe đường bộ (gồm taxi) | 110 | 333 |
| Có hành trình bus, không thuộc nhóm xe đường bộ | 18 | 21 |

Đây là phân loại lịch trình theo logic, không phải lượt chuyến thực tế/FPS. 339/339 có chỗ ở nhà; 4 người còn thiếu cặp chỗ. 314 cặp có chỗ ngầm. Lúc 02:00 mô phỏng có 339 dòng xe đỗ ảo, không cần model xe đỗ trên mặt đất. Không suy ra toàn bộ nhóm named/regional đã được tích hợp hầm.

## QA
- 48/48 kiểm thử trọng tâm, gồm underground-parking-481, living-city-323, smart-mobility, education-school-life-322, citizen-economy-480, release.
- Native preview build PASS, xác thực 279 asset SHA-256; không phải production PWA.
- Production build BLOCKED vì Three.js 0.180.0 chưa cài và môi trường không truy cập npm registry; chưa chạy Three runtime integration hoặc browser FPS.
- Chưa chạy toàn bộ regression suite. Log thực tế: `docs/qa/v481/`.

## Phần chưa hoàn thành / cần nghiệm thu
- Mobility ngầm mới áp dụng chính cho 432 core residents. Named/regional vẫn dùng mobility kế thừa. Chưa có Metro đa phương thức toàn bộ NPC/Park & Ride.
- Chưa có hàng đợi cổng hầm có reservation thời gian thực, phí đỗ xe ledger, UI quản lý đầy đủ hoặc người chơi trực tiếp lái xuống tầng hầm. Vị trí đỗ dựa vào lịch trình và slot; chưa bảo đảm lưu bền mọi trạng thái nhiên liệu/hư hỏng của từng xe qua save/load mới.
- Chưa hoàn thành unified full AI scheduler 4 LOD, spatial hash toàn bộ va chạm, pooling toàn bộ actor. Ngân sách render/cache không thay thế các phần này.
- Chưa benchmark FPS/CPU PC/mobile; mục tiêu 40% CPU và 60 FPS chưa được chứng minh. Cần kiểm tra hình ảnh cổng/dốc và hành vi ra/vào trên Three.js.
- Schema save giữ nguyên, nhưng chưa nghiệm thu toàn bộ save cũ trên thiết bị thật. Không xác nhận các P0 kế thừa V4.8.0 đã hoàn tất.

## Chạy lại
`npm ci`, `npm run build`, `npm test`, `npm run test:three`; cần Node >=20 và truy cập npm. Native preview: `npm run build:native-preview`.

Không lấn sang phạm vi du lịch V4.9.0.
