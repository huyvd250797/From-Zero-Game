# From Zero V4.7.0 — Unified Public Transportation

**PARTIAL — chưa đạt toàn bộ P0, chưa được người dùng nghiệm thu.**

## 1. Tổng quan/KPI

Ưu tiên sửa 3 vấn đề Metro. Logic speed/dispatch và 8 hành trình cư dân đã có test; chưa hoàn tất Unified Public Transportation.

## 2. Baseline

Nguồn chính là ZIP V4.6.0 được đính kèm. Audit module và root cause tại TRANSIT-470.md.

## 3. Kiến trúc

Dùng chung createMetroEngine; read-through transit-network, không tạo clock/wallet/renderer mới. Three 0.180.0, PWA/Vercel giữ nguyên.

## 4. Simulation và tốc độ

Tách game clock khỏi physical clock; 60Hz, max2.1 unit/s, scale0.15. Giữ consist dọc cung, giới hạn curve/grade/braking.

## 5. Dispatch

Strict >60% NPC ONBOARD hoặc >=20 phút game, minimum dwell/door/incident/block vẫn bắt buộc; atomic event ID.

## 6. NPC/manifest

4 cư dân thật/tuyến từ roster. Đi từ nhà, vé, ga, boarding4s, cabin, alight4s, work/home. Capacity72 không tăng. Chưa có NPC multimodal đầy đủ.

## 7. Giao thông đa phương thức

Registry đọc M1/M2/bus/ferry. Preview có Metro/walk và chuyển lối ngoài; chưa có bus–Metro executor hay vé chung.

## 8. UI/Map/Camera

Menu mạng giao thông, bảng NPC/ghế/timer/reason, tốc độ km/h; giữ top-down/floor/map/minimap mặc định ẩn.

## 9. Đồ họa và audio

Procedural baseline; sửa hướng ga M2 theo ray, màu cam và NPC cabin đúng Y. Audio mở rộng chưa nghiệm thu nghe thật.

## 10. Performance

Giữ LOD/chunk/cache baseline. Không có thiết bị iPhone/Android thật, chưa chơi60phút. CPU timing không phải FPS/GPU timing.

## 11. Dữ liệu/save

Schema1 giữ nguyên, extension optional. Không cần chạy migration mới. Backup/rollback tại TRANSIT-470.md.

## 12. Kiểm thử

Log lệnh, counts và exit code đính kèm QA-RESULTS-470.txt. Bảng66AC/30IT phân biệt PASS/PARTIAL/NOT RUN.

## 13. Build/deploy

Production gate phải đọc log cuối, native preview tách riêng. Chưa push/deploy.

## 14. Gói bàn giao

Full source ZIP, không node_modules/dist/cache/secret; CRC/filecount/SHA xác minh sau khi đóng.

## 15. Roadmap

Giữ đủ20mốc ở ROADMAP-V5.md. Không suy ra35% hoàn thành từ vị trí7/20. Các bản cũ chưa tái nghiệm thu đầy đủ.

## 16. Phiên bản kế tiếp

V4.8.0 Real Economy & Supply Chain: tồn kho/sản xuất/đơn hàng/ledger logistics; không triển khai trước trong bản này. Cần hoàn thiện P0 còn thiếu của V4.7 trước khi nghiệm thu.
