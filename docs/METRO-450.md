# From Zero V4.5.0 — Elevated Metro System

## Baseline và lựa chọn thiết kế

ZIP V4.4.1 Camera & World Rendering Performance là nền nâng cấp. Three.js khóa tại 0.180.0, giữ PWA và cấu hình Vercel. Bản đồ An Lạc giữ 1.152 × 1.152 đơn vị, seed 410062. Master Data được đối chiếu với ZIP gốc.

| Nền tảng | Kiểm tra source | Sử dụng trong V4.5.0 |
|---|---|---|
| Camera, điểm neo pinch, atlas, cache chunk | Có | Giữ và thêm tuyến/marker Metro |
| Đồng hồ game và tick cuộc sống | Có | Phút game và bước logic một giây game |
| Lane/pedestrian/regional graph | Có | Lối ga dùng cùng đường đi bộ |
| Sân bay ALX và hành khách | Có, baseline nghiệm thu một phần | Cửa ga sân bay nối cửa landside ALX |
| Metro | Chỉ có hành lang quy hoạch | Một tuyến vận hành |
| Kinh tế cư dân vùng | Công thức thu/chi theo ngày | Chi phí vé gắn cùng ID cư dân |
| Nghề Metro và nhân viên ga | Thiếu | Chưa triển khai |
| Collision theo cao độ | Có | Bổ sung rail/station và vật cản trụ |

Chọn M1 dọc trục 144, nối tám ga từ trung tâm đến khu công cộng phía trước sân bay. Lối ga ở điểm walkable, ga sân bay dùng cửa (141,708). Kiểm hành lang ray và trụ so với công trình, làn xe. Hai vòng cong đầu tuyến nối hai hướng. Mặt bằng nén theo tỷ lệ game. Tỷ lệ đường cong và kiến trúc còn chờ nghiệm thu mỹ thuật.

## Thông số thực tế

| Hạng mục | Cấu hình |
|---|---|
| Tuyến hoạt động | M1, hai hướng trên cao |
| Ga | 8 |
| Fleet | 4 ID cố định ALM-01…ALM-04 |
| Toa | 3/đoàn |
| Capacity | 72/đoàn, luồng hiện có gồm người chơi và một cư dân thử nghiệm |
| Tổng ray vòng hai hướng | Khoảng 1.389,91 đơn vị |
| Thân toa / khe nối | 3,25 / 0,22 đơn vị |
| Cao độ | 10 trên nền trung tâm, điều chỉnh theo địa hình vùng |
| Trụ | 27, kiểm tránh đường và công trình |
| Block | 24 đơn vị |
| Tốc độ / gia tốc | 2,8 đơn vị/giây game / 0,85 đơn vị/giây² game |
| Dừng ga | 22 giây game, cộng chuyển khách/đóng cửa |
| Xuất depot | Cách tối thiểu 3 phút game, còn phụ thuộc quyền nhập tuyến |
| Giờ hoạt động | 05:30–23:00 game |
| Giá vé | 8.000 + 1.000 × số chặng, cuối tuyến 15.000 đồng |
| Depot | 4 vị trí, lối nhập/rời tuyến và bảo dưỡng |

Các thông số do lần triển khai lựa chọn theo tỷ lệ game. ETA dùng khoảng cách ray, dừng ga và trạng thái chờ. Bảng lịch theo từng ngày và tối ưu headway toàn mạng chưa triển khai.

| Mã | Ga |
|---|---|
| M1-01 | Trung tâm An Lạc |
| M1-02 | Quảng trường |
| M1-03 | Khu thương mại |
| M1-04 | Đại học An Lạc |
| M1-05 | Khu dân cư Nam |
| M1-06 | Công nghiệp Nam |
| M1-07 | Trung chuyển sân bay |
| M1-08 | Sân bay quốc tế An Lạc |

## Cách chơi

Mở World Map, lọc Ga Metro, tìm ga và Đi đến địa điểm. Tới lối vào, xuống xe, dùng Tương tác, chọn ga đích và mua vé. Bấm Qua cổng và lên sân ga, đóng cửa sổ để thời gian tiếp tục. Nhân vật đi vào, lên cao, chờ và lên tàu khi cửa mở. HUD hiển thị trạng thái và ga tiếp theo. Tại đích, nhân vật xuống và đi ra lối ga.

Menu Metro M1 có tuyến, ETA và theo dõi từng đoàn. Về bản thân đưa camera về nhân vật. Cửa sổ gameplay tạm dừng thời gian theo cơ chế hiện có.

Ga sân bay nối cửa ALX. Ra ga rồi dùng Vào nhà ga Hoa Sen để tiếp tục Aviation Engine. Vé máy bay mua riêng. Xe đã đỗ tiếp tục do hệ thống sở hữu baseline quản lý.

## Kiến trúc và tài nguyên

metro-layout.js cung cấp ray lấy mẫu theo khoảng cách cung, ga, platform, depot, block, trụ và tuyến lên/xuống. metro.js quản lý fleet, tốc độ, quyền block, cửa, vé, khách, depot và sự cố tạm giữ. Logic độc lập mesh/camera. World Inspector đọc registry và kiểm invariant.

three-metro.js tạo asset procedural của An Lạc. Có mái vòm, kính, ghế, cửa, cầu thang, toa bo cong, bogie, đèn và ba LOD. Không có GLB Metro tải ngoài. Geometry/material toa dùng chung. Phần tĩnh gom theo vật liệu, tối đa một tile Metro được dựng mỗi frame; cache tối đa 28 mục và tối đa 22 mục chọn hiển thị. MetroScene sở hữu và dispose tài nguyên. Atlas giữ cơ chế V4.4.1.

Trụ nằm trong danh sách vật cản mặt đất. Hành khách có layer rail/station và cao độ để xe dưới đường tiếp tục đi. Mô phỏng dùng một giây game; phần lẻ world clock giúp cập nhật giữa các phút. Save chứa state logic, vé, manifest và block.

Một cư dân có sẵn được chọn theo tuyến đi bộ từ nhà tới ga và từ ga đích tới nơi làm. Vé được trừ vào ngân sách của cùng ID, giữ chi phí qua ngày và dùng công thức kinh tế cư dân baseline. Chưa triển khai lựa chọn Metro cho toàn dân số và đồng bộ attendance/occupancy tổng quát.

## Phần còn thiếu

Nghề Metro và nhân viên theo ca chưa triển khai. Đường tiếp cận có trong mạng hiện hữu; planner bus–Metro và bãi slot/reservation dành riêng cho ga chưa có. Xe sở hữu vẫn giữ tại điểm đã đỗ. Thang máy/thang cuốn thể hiện kiến trúc cơ bản, tuyến hoạt động hiện dùng đường đi tự động lên/xuống.

Cửa toa có chuyển động cơ bản và ghế có geometry. Khớp nối cơ khí, nhiều lá cửa và nội thất chi tiết còn hạn chế. Chuyển nhánh depot chưa nghiệm thu tính liên tục của từng toa. Tạm giữ kỹ thuật, thời tiết, hoàn vé và về depot có logic; vòng điều phối cứu hộ ga với các đơn vị khẩn cấp chưa có.

Audio tổng hợp gốc qua engine hiện hữu cho động cơ và âm báo. Thông báo giọng đọc, kiểm nghe Safari/iPhone chưa thực hiện. Ga đông khách chưa nghiệm thu. P0 còn các mục hoàn thành một phần.

## Chạy, save và rollback

Không cần chạy migration mới. Schema 1 thêm nhánh tùy chọn metro; save cũ vẫn đọc được. Cài Node.js ≥20, chạy npm ci rồi npm run dev. Production dùng npm run build, npm run verify:release và npm run smoke:http. Vercel giữ root From-Zero, output dist.

Xuất save trước triển khai. Khi rollback V4.4.1, dùng bản lưu đã xuất trước nâng cấp hoặc đưa nhân vật ra mặt đất bằng V4.5.0 trước. Bản cũ có thể từ chối vị trí nằm trên Metro. PWA đổi cache theo fingerprint/version và giữ khóa fromzero.save.v1.
