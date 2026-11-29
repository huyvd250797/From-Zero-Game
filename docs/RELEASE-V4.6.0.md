# From Zero V4.6.0 — Báo cáo phát hành

## 1. Tổng quan

V4.6.0 triển khai một phần từ ZIP V4.5.0. Có M2 và volume B1/B2, còn nhiều P0 chưa đạt.

## 2. Chức năng

Một chuyến M2 có vé, đi xuống ga, chờ tàu và ra đích. Chuyển tuyến hiện phải ra lối chung, mua vé riêng.

## 3. Thiết kế

Sáu ga hư cấu, ray -12, sảnh -5, platform -11,1. Màu/cấu kiện M1 được dùng lại.

## 4. Kiến trúc

Factory dùng chung engine và scene M1, registry tuyến riêng dùng cùng đồng hồ và finance người chơi.

## 5. Đồ họa

Procedural, chưa có asset Metro ngầm chuyên nghiệp. Scene B2 có ray, thành, đèn; tỷ lệ ga cần nghiệm thu.

## 6. Giao thông

Rail block và fleet tái sử dụng M1. Tác nhân người chơi M2 có cao độ riêng.

## 7. NPC

Chưa triển khai hành trình NPC M2, crowd và attendance M2.

## 8. Hạ tầng

Thang hiện dùng tuyến tự động cao độ. Elevator/escalator, portal kỹ thuật và cửa chắn còn thiếu.

## 9. Kinh tế

Vé lượt dùng cashChange/ledger hiện hành. Network ticket, nghề Metro và dịch vụ B1 chưa có.

## 10. Hiệu năng

Lược khối 3D không tương tác, giữ dấu nền/ID/footprint. Chưa benchmark thiết bị; một số footprint vẫn chặn đường.

## 11. Dữ liệu

Nhánh underground tùy chọn trong schema 1. Không cần migration mới. Xuất save trước nâng cấp; ra mặt đất trước rollback.

## 12. Kiểm thử

Xem docs/qa/V4.6.0-RESULTS.txt cho lệnh, PASS/FAIL/exit code. Hai fixture mới kiểm chuyến M2 và không gian theo Y.

## 13. Build/deploy

Dùng npm ci, npm run build, verify:release, smoke:http. Không deploy trong lần bàn giao.

## 14. Gói bàn giao

Full source ZIP, không node_modules, dist hoặc cache. CRC/SHA-256 kiểm khi đóng gói.

## 15. Roadmap

Giữ đầy đủ 20 mốc trong ROADMAP-V5.md. V4.6.0 source một phần, còn 14 mốc chính tiếp theo.

## 16. Phiên bản kế tiếp

V4.7.0 Unified Public Transportation dự kiến planner nhiều chặng, điểm trung chuyển, vé và lịch/capacity. Các P0 V4.6.0 còn thiếu tiếp tục theo dõi riêng.

