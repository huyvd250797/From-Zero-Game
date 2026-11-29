# V4.7.0 — Unified Public Transportation

Trạng thái: PARTIAL, chưa nghiệm thu toàn bộ 33 nhóm P0.

## Audit baseline
ZIP V4.6.0, 600 files; Three 0.180.0, schema 1, Node 24.22.3 trên máy kiểm thử. Baseline production gate PASS: 1052 unit + 29 Three integration. Không rollback.

| Module | Baseline thực tế | Thay đổi |
|---|---|---|
| Metro M1/M2 | Dùng chung factory, 8/6 ga, 4 tàu/tuyến | Giữ ID/ray, dùng cùng dispatch và motion |
| Clock | 1 giây thực/phút game; 60 bước vị trí/phút | Fixed 1/60 giây vật lý; lịch/timer dùng world minute |
| NPC | Một M1, M2 không có planner | Tối đa 4 cư dân roster/tuyến, phân tách ID, bỏ lịch đi bộ trùng |
| Multilevel | Có cao độ/stairs path, thiếu elevator/PSD | Giữ; chưa hoàn thiện các phần thiếu |
| Bus/phà/taxi/aviation | Có engine riêng với mức hoàn thiện khác nhau | Không đổi dispatch; registry đọc xuyên, chưa hợp nhất executor |
| Rendering | M2 tái dùng ga M1 sai hướng | Xoay kiến trúc theo ray M2, khoảng mở ga, màu cam, giữ NPC đúng Y |

## Root cause và lựa chọn gameplay
Baseline maxSpeed=2.8 được cộng theo mỗi giây game: 60 bước/phút game x 1 phút/giây thực = khoảng 168 world units/giây ở 1×, tăng theo đồng hồ. Đóng cửa sau dwell 22 giây game, không xét nhu cầu. Renderer còn ngoại suy theo clock fraction.

Bản sửa dùng 2.1 world units/giây vật lý, 0.135 world units/s², tỷ lệ hình học 0.15 unit/m: tối đa 50.4 km/h game, gia tốc 0.9 m/s². Curve/grade/braking/block cùng giới hạn target speed. Đây là cân bằng game nén, không phải số đo tàu thật. Fixed 60Hz, renderer đọc vị trí; không cộng progress. Main giới hạn catch-up 0.2 giây/frame, không chạy bù thời gian background. Pause/modal dừng motion. Action time advance theo từng phút giữ chính sách clock hiện hữu, không hoàn tất vô điều kiện.

Mẫu số 72 ghế, 0 đứng, 3 toa x 24; không thay tổng capacity baseline. Chỉ NPC stage aboard, train đúng, ID duy nhất mới tính. A: count*5 > seats*3. B: absoluteGameMinute - waitStartedAt >=20. Cần min dwell 22 giây vật lý, không có người qua cửa, không incident và block được cấp. Đóng cửa 3 giây, revalidate trước commit. Ở tốc độ đồng hồ cao, minimum dwell có thể lâu hơn 20 phút game, phù hợp interlock. Timer không reset khi có khách/camera/reload. Ngoài giờ không dispatch từ depot; chuyến đang mang khách tiếp tục đưa khách xuống an toàn rồi về depot.

## Danh tính và tài chính
8 hành khách được chọn từ 303 cư dân regional sẵn có theo đường nhà–ga/nơi làm có tuyến hợp lệ. Không tạo dân số mới. Chia ID chẵn/lẻ giữa hai tuyến, giữ singleton M1 cũ RES_REG_1252. Người mua vé có tiền thật theo ngân sách residentEconomy và transportSpent; người chơi dùng cashChange/ledger cũ. Manifest hiện là ID list tương thích baseline; slot/stage/giờ commit lưu trong journey, không phải registry mới độc lập. Trạng thái boarding chiếm reservation nhưng không tính A. Slot chỉ giải phóng sau alight. Roster occupancy đọc trạng thái transit trước lịch đi bộ cũ.

Nhu cầu nhỏ hơn 60% ghế là bình thường: không tạo khách giả để lấp đầy. Các chuyến này rời sau B và safety gate. Không xác nhận mode choice toàn thành phố hoặc attendance/payroll mới đã hoàn tất.

## Cách dùng
Menu cuộc đời → Mạng giao thông công cộng để xem phương án Metro+đi bộ và bảng tàu; hoặc Metro M1/M2 → đi đến lối vào → mua vé → qua cổng. Bảng tàu có tốc độ quy đổi, số NPC/ghế, timer và lý do. Preview chỉ hướng dẫn tới lối vào đầu; từng chặng mua vé/tương tác riêng. Chuyển M1/M2 hiện qua lối mặt đất chung Quảng trường, vé riêng; chưa có đường chuyển trong paid zone. M2 chọn B2/Auto như baseline.

## Save/rollback
Không cần chạy migration mới; global schema vẫn 1. Extension tùy chọn motion/accumulator, motionSince, waitStartedAt, visit, departureId, npcs/homeId/workId/slot. Save cũ chuyển timebase trong memory: giữ rail distance, quy đổi elapsed của depot/journey, dùng actual arrival làm mốc chờ khi hợp lệ. Nếu không có mốc thì bắt đầu chờ an toàn từ lúc load. Save V4.7 giữ timer gốc. Không lưu GPU hoặc Date.now.
Trước nâng cấp: xuất save JSON trong Settings, giữ ZIP V4.6.0. Rollback app bằng source cũ và khôi phục save đã backup; không ghi đè save mới bằng save cũ nếu chưa chọn phục hồi. Không xóa localStorage hoặc bắt đầu cuộc đời mới.

## Hạn chế bắt buộc công bố
- Chưa có unified bus/Metro/ferry/taxi executor, checkout hoặc fare network; planner heuristic chỉ Metro/walk, chưa time-dependent toàn mạng.
- Thang máy, escalator chức năng, platform screen doors, internal paid transfer/portal từ V4.6 còn thiếu; không báo đã có.
- Model procedural giữ hình học baseline; M2 đã chỉnh hướng/màu, chưa đạt nghiệm thu đồ họa đầy đủ.
- Cabin NPC và door walk có trình tự/timing; không có crowd avoidance/cửa từng toa chính xác đầy đủ.
- Nghề/incident/audio zones mở rộng, taxi pickup fleet thực, park-and-ride reservation mới chưa triển khai.
- Giữ tối ưu zoom xa và 250 công trình không tương tác đã giản lược; không xóa ID/collision footprint thêm.
- Không công bố FPS, pin, nhiệt thiết bị thật; headless SwiftShader không đại diện điện thoại. Chưa deploy.

Vé mới của M2 có namespace M2-ALM-T và lineId; giữ nguyên ID vé cũ. Mô tả giao dịch dùng đúng tuyến M1/M2. Không thay Master Data hoặc xóa vé cũ. Trước khi vào Metro, người chơi phải hoàn tất chặng bus/taxi và rời phương tiện sở hữu; không giữ hai journey Metro cùng lúc.

## Fixture regression cũ được điều chỉnh đúng thay đổi hành vi
`tests/metro-450.test.mjs` và `tests/underground-460.test.mjs` giữ kiểm tra hoàn tất hành trình, save ở từng stage, tiền và ID. Tăng cửa sổ quan sát vì không còn chạy vật lý60lần/giây thực. Bài cũ chỉ có1cư dân nay có4/tuyến: đối chiếu tổng transportSpent của4người với tổng vé; giữ kiểm tra chuỗi của cư dân đầu tiên. Kiểm tra tiền dùng residentEconomy tại thời điểm hiện tại trừ phí vé, vì bài dài nay đi qua nhiều ngày có thu nhập baseline. Thêm bài mới kiểm tra8ID, stage/slot, occupancy, reload và vé duy nhất xuyên hai tuyến. Không xóa/bỏ qua test hay đổi runner.

Giới hạn timebase còn lại: trong realtime, lệnh hoạt động tua nhiều phút game không chạy bù toàn bộ quãng đường vật lý trong một frame; timer lịch cập nhật, physics tiếp tục khi gameplay resume. Chưa có event executor offline toàn mạng. Không coi mô phỏng rail cô lập là full life/world simulation365ngày.

Tái lập QA: `npm ci`, `npm run build` (gồm full unit và Three runtime), `npm run verify:release`, `npm run smoke:http`, `npm run build:native-preview`. Từ thư mục gốc có thể chạy `node --input-type=module < docs/qa/LONG-RUN-30-470.txt` hoặc `node --input-type=module < docs/qa/TRACE-GENERATOR-470.txt`. Benchmark viewport/SwiftShader không đại diện máy thật.

Save đang chạy của V4.6.0 (speed2.8) được validator nhận theo profile cũ khi chưa có motion clock; lần tick đầu giữ nguyên rail coordinate/ID/cash và hạ speed về giới hạn2.1. Fixture JSON được xuất từ engine V4.6.0 thật ở tests/fixtures/save-v460-rail-running.json; không phải reset đời chơi. Vé cũ giữ ID và được hiểu trong namespace tuyến; vé M2 mới có prefix riêng.
