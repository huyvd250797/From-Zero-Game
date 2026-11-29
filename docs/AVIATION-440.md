# From Zero V4.4.0 — International Airport & Aviation · ALX

## 01. Kết quả và quy mô

ALX sử dụng quỹ REG_7_4 ở phía nam. Bề mặt khu bay khoảng 220 × 50 đơn vị thế giới với runway 218 × 11. Cấu hình bàn giao có bốn stand, ba stand đón khách và một stand cargo. Kích thước, mã và giờ hoàn toàn thuộc mô phỏng game.

## 02. Nhà ga Hoa Sen

Mái cong procedural có mặt trên và mặt dưới, ba mái cánh vươn, chín cánh lớp trong, nhụy giếng trời, kính xanh và đường viền sáng. Tạo hình tham khảo ý tưởng hoa sen Long Thành do người dùng cung cấp. Nguồn tham chiếu ảnh là trang [VnExpress, phối cảnh Long Thành](https://vnexpress.net/dien-mao-san-bay-long-thanh-trong-tuong-lai-4607669.html). Ảnh bàn giao chụp từ runtime ALX. Không nhập tài sản từ các trang tham chiếu.

## 03. Nội thất và tuyến khách

Bốn tầng được phân theo cao độ 1,4 đơn vị. Sảnh có phần thông tầng, đường dốc liên tục, vườn, hồ và màn nước procedural. Cutaway mở khi nhân vật đi qua các tầng và đóng khi ra khỏi tuyến nội thất. Lối vào, gate và chiều về dùng đường đi tự động theo thời gian. Chưa có đi tự do toàn nhà ga, thang máy, bộ chọn tầng hoặc occupancy theo sức chứa từng phòng.

## 04. Kiến trúc

`airport-layout.js` chứa quỹ đất, nhà ga, stand, runway, quỹ Metro, tuyến 3D và catalog. `aviation.js` dùng đồng hồ game cho lịch bay, quyền khai thác, vị trí, vé, hành lý, NPC và hàng hóa. `three-aviation.js` đọc state, dựng và hủy geometry trong renderer chung. Không phụ thuộc renderer để tick chuyến.

## 05. Máy bay và trình bày

Sen 210 thân hẹp, Sen 780 thân rộng, Tre 72 cánh quạt và Long 700F hàng hóa. Dùng mesh thân thuôn, cánh đùn khối, động cơ, kính, đèn và càng. Ba mật độ thân; xa lược cửa sổ/đèn chi tiết. Cánh quạt quay và càng ẩn sau khi lên cao. Chưa có livery được cấp phép hoặc hệ cập nhật lái cơ khí đầy đủ. Số draw calls và triangles toàn cảnh nằm trong log render.

## 06. Taxi, runway và bay

Một quyền độc quyền bảo vệ toàn hành lang taxi/runway theo lượt. Tuyến làm mượt bằng các đoạn cong Bézier ngắn, lấy mẫu theo độ dài, có hàm tăng tốc/giảm tốc khi cất/hạ cánh. Các loại tàu bay dùng cao độ hành trình khác nhau. Khi chờ tiếp cận, máy bay ở ngoài vùng render. Thời tiết đóng quyền khởi hành mới và có thể trì hoãn máy bay đã lăn tới đầu runway. Chưa có đồ thị tránh vật cản tổng quát, giới hạn gió theo hướng, ưu tiên khẩn cấp hoặc điều phối tài nguyên theo từng đoạn taxiway.

## 07. Chuyến và hành khách

Khứ hồi ALX–Hải Minh ở hạng phổ thông, 275.000 đ, đăng ký hành lý thêm 35.000 đ. Lượt về thuộc cùng hành trình; Hải Minh diễn ra ngoài bản đồ. Một vé người chơi tại một thời điểm. Có hoàn vé trước khi làm thủ tục và nhận biết vé lỡ chuyến. Một cư dân vùng hiện hữu đi bộ tới ALX, qua ga, lên tàu, xuống và về nhà. Chưa có hành khách số lượng lớn, xe riêng đi sân bay, hành vi ngoài bản đồ hoặc nhiều chuyến liên danh.

## 08. Cargo, phục vụ và cứu hộ

Long 700F nhận ULD 8 đơn vị ở ngoài bản đồ, trở lại stand rồi xe mặt đất lấy hàng và quay về kho. Ghi đến kho sau khi xe hoàn thành hành trình. Máy bay tiếp nhiên liệu và bảo dưỡng theo thời gian và trạng thái tại stand. Các mô hình kho, hangar, tháp và trạm PCCC có mặt bằng riêng. Chưa nối quy trình nhân viên tiếp nhiên liệu từ depot, điều động PCCC, xe đẩy lùi, xe suất ăn, logistics đường dài hay nhiều lô đồng thời.

## 09. Đường vào và giao thông tương lai

Đường đi bộ và xe hiện có từ An Lạc đến cổng (141,708). Quảng trường, hồ sen, lối dốc, bãi kẻ vạch và quỹ Metro nằm cạnh sảnh. Không bổ sung tuyến bus vận hành hoặc làn xe nhiều cao độ. V4.5.0 giữ phạm vi Metro trên cao.

## 10. UI, camera và âm thanh

World Map tìm địa điểm ALX và bật/tắt lớp sân bay. Bảng tại cổng có chuyến, trạng thái, vé, gate và theo dõi máy bay. F về nhân vật. Inspector lấy dữ liệu runway, plane, cargo, passenger, booking và invariant từ state. Âm thanh cánh quạt/phản lực tổng hợp chạy trong Audio Engine hiện có, giảm theo khoảng cách và chênh cao. Chưa có UI điều phối chuyên sâu hoặc đo âm thanh trên thiết bị thật.

## 11. Save, kinh tế và phục hồi

Schema gốc giữ số 1. Nhánh `aviation` tùy chọn, gồm quyền runway, lịch, máy bay, hành khách, hành lý, cargo và sổ tổng. Tầng và tọa độ được tính lại từ mốc tiến trình lưu. Giao dịch dùng sổ tài chính hiện hữu. Chưa có lương/career sân bay hoặc hệ chi phí doanh nghiệp. Không cần migration thủ công. Rollback dùng save V4.3.0 xuất trước nâng cấp.

## 12. Hiệu năng

Chia sẻ geometry/material, instance vạch sơn/cửa sổ/đèn, LOD tàu và loại khỏi cảnh khi xa. Airport Scene không tạo WebGL context riêng. Số liệu benchmark renderer phần mềm thuộc từng fixture, chưa chứng minh mục tiêu FPS thiết bị. Chưa chạy benchmark phần cứng 60 phút.

## 13. Kiểm thử và build

Xem [kết quả](qa/V4.4.0-RESULTS.txt). Production build chạy toàn bộ unit và Three.js integration; Native Preview là kiểm tra riêng. Vercel chưa deploy.

## 14. Bàn giao

ZIP chứa source, script test, script mô phỏng, tài liệu, lockfile, cấu hình và tài sản từ baseline. Log và ảnh render giao kèm.

## 15. Roadmap

[Roadmap 20 mốc tới V5.0.0](ROADMAP-V5.md) và [roadmap gốc tới V4.0.0](ROADMAP-V4.md).

## 16. Tiếp theo

V4.5.0 — Elevated Metro System. Ưu tiên hành trình từ khu dân cư đến trung tâm và ALX; ray, ga, depot, block tín hiệu, ticketing, NPC, điều phối nhiều cao độ, lưu khi trên tàu và kết nối tuyến đi bộ.

## Ma trận P0/P1

Số thứ tự theo mục 36 của đặc tả. “Một phần” dùng khi lát cắt chạy được nhưng còn yêu cầu chưa đáp ứng.

| Mục | Trạng thái |
|---|---|
| 01 | Kiểm tra baseline và tương thích |
| 02–03 | Một phần. Mặt bằng nén, 4 stand, kiến trúc hoa sen và cảnh quan |
| 04–05 | Một phần. Runway, các tuyến taxi và quyền toàn vùng; thiếu graph tái định tuyến |
| 06 | Bốn mẫu, ba mật độ hình học |
| 07 | Một phần. Cánh quạt, càng và đèn; thiếu cơ khí và GLB chuyên nghiệp |
| 08 | Tích hợp đồng hồ và lưu trạng thái |
| 09–11 | Một phần. Đường bay liên tục và quyền tuyến; chưa có hệ va chạm/ưu tiên toàn cục |
| 12–13 | Một phần. Lịch quay vòng, trạng thái hoạt động; chưa đủ bảng hãng, phục vụ chi tiết |
| 14 | Kiểm tra liên tục giữa pha cất/hạ |
| 15 | Khứ hồi cùng máy bay qua mốc biên |
| 16 | Một phần. Bốn tầng/lối dốc/cutaway, chưa occupancy đầy đủ |
| 17 | Một phần. Một vé người chơi, một hạng, một tuyến |
| 18–20 | Một phần. Hành lý trạng thái, lối đi lên/xuống, một NPC |
| 21–23 | Một phần. Xe cargo, tiếp nhiên liệu tại stand, luồng nhập ULD |
| 24 | Một phần. Vé dùng sổ tài chính; thiếu nghề và chi phí vận hành |
| 25 | Một phần. Đường vào và quỹ đất; thiếu bus hoạt động/đường đa tầng |
| 26 | Một phần. Hoãn và phục hồi; chưa điều phối hủy/chuyển hướng chuyến |
| 27 | Chưa có điều động cứu hộ sân bay |
| 28 | Lát cắt người chơi bay khứ hồi |
| 29–31 | Một phần. Âm tổng hợp, bản đồ/camera/inspector/LOD; thiếu benchmark dài trên máy thật |
| 32 | Kiểm tra bản lưu cũ và hành trình trung gian |
| 33 | Xem kết quả release gate |
| 34–41 | Chưa triển khai phạm vi mở rộng P1 |

## Ma trận AC

| AC | Trạng thái bằng chứng |
|---|---|
| 01 | Mặt bằng REG_7_4 và kiểm tra tọa độ điểm cũ |
| 02 | Hình học runtime, trạm PCCC chưa vận hành |
| 03–06 | Có đường tới stand và quyền độc quyền. Giới hạn loại tàu theo từng cạnh chưa xây dựng |
| 07–08 | ID hữu hạn, bốn hình dáng, ba LOD |
| 09–11 | Một phần. Mô hình procedural, cánh quạt/càng, góc cua và giảm tốc. Chưa bánh quay chi tiết |
| 12–14 | Có vị trí Y liên tục. Kiểm tra điểm cuối/đầu từng pha. Va chạm 3D tổng quát chưa nghiệm thu |
| 15–17 | Một phần. Tuyến theo mốc, cách độ cao, quyền taxi/runway và ba nhãn hãng |
| 18–21 | Test quay vòng thực, rời/quay từ biên, hành khách khứ hồi, giao dịch một lần |
| 22 | Có nhận biết lỡ chuyến và hoàn tiền trước thủ tục; đổi/hủy toàn chuyến chưa triển khai |
| 23 | Một cư dân có đường từ nhà ra ALX và về |
| 24 | Chưa kiểm nghiệp vụ giữ xe của NPC khi đi/về |
| 25–29 | Kiểm tra tuyến nội thất/cầu dẫn, boarding, tàu tới đích và hành lý nhận lại |
| 30 | Occupancy theo phòng chưa triển khai |
| 31–33 | Một phần. Xe cargo có vị trí/tuyến, kiểm tra boarding và thời gian phục vụ |
| 34 | Một phần. Bảo dưỡng theo phút/tình trạng; chưa liên kết hangar/chi phí |
| 35 | Luồng ULD nhập → máy bay → xe → kho; kiểm tra bảo toàn |
| 36–38 | Một phần. Xe nội cảng, đường từ thành phố. Thiếu tuyến bus mới và nghề/ca |
| 39 | Có quỹ Metro |
| 40–41 | Có hoãn vì thời tiết/tài nguyên. Hủy/chuyển hướng chưa có |
| 42 | Chưa điều động PCCC sân bay |
| 43 | Xem hồi quy dịch vụ cũ. Chưa có chức năng khẩn cấp mới để nghiệm thu |
| 44–47 | Một phần. Có âm tổng hợp, UI/bản đồ/camera. Chưa thử thính giác và camera dài trên thiết bị thật |
| 48–50 | Đã tách mô phỏng khỏi render, kiểm tra disposal và số liệu Inspector. Chưa kiểm đủ stress nhiều máy bay |
| 51–54 | Bản lưu cũ, pha trung gian, một lần thanh toán, mô phỏng dài |
| 55–58 | Xem gate và bằng chứng trong log |
| 59 | Ảnh runtime nhiều góc; thiết bị thật chưa nghiệm thu |
| 60–62 | P1 chưa triển khai |
| 63–64 | Mái sen và quảng trường procedural có ảnh thật |
| 65–66 | Có bốn tầng, lối dốc, hiệu ứng nước và cutaway tự động; thiếu chọn tầng và kiểm va chạm nội thất tổng quát |
| 67 | Có đường vào, quảng trường/làn bãi; thiếu tầng đường xe và bus/taxi chức năng |
| 68 | Lưu tiến trình chuyển tầng; occupancy từng phòng chưa có |
| 69–70 | Ảnh runtime và log draw calls/disposal; chưa đo lặp 60 phút trên máy thật |

## Nhật ký kịch bản

PASS chỉ áp dụng cho lát cắt mô tả trong từng mục. Lệnh `node --test tests/aviation-440.test.mjs` dùng fixture local; dữ liệu runtime và exit code nằm trong log đi kèm.

| T | Kết quả |
|---|---|
| 01 | PASS · fixture V4.3.0 trong và ngoài vùng, giữa phà/cẩu |
| 02–03 | PASS · full cycle và invariant quyền độc quyền, nhiều pha đồng thời |
| 04–06 | NOT RUN · chưa có cạnh tranh stand, replan hay động cơ va chạm tổng quát |
| 07 | Lát cắt mua vé/làm thủ tục/chuyến khứ hồi/nhận hành lý. Xem gate trình duyệt |
| 08 | NOT RUN · chưa triển khai hành trình đi xe cá nhân của NPC |
| 09 | PASS · ngăn lặp mua cho một hồ sơ; chưa có kiểm thử bán đồng thời cho nhiều hồ sơ |
| 10–11 | Vé người chơi lỡ chuyến và hoàn đúng một lần PASS. Hủy chuyến sau check-in NOT RUN |
| 12 | PASS · kiểm tra phục vụ trước boarding trong mô phỏng |
| 13 | PASS · lưu giữa cargo cart và cân đối ledger |
| 14 | PASS · hoãn và phục hồi trong mô phỏng dài có thời tiết; chưa đóng/mở runway qua UI |
| 15 | NOT RUN · chưa nối điều động cứu hộ |
| 16 | Một phần · có culling và LOD; chưa chạy camera qua mọi biên Chunk |
| 17–20 | PASS · ngoài bản đồ, vòng quay lại, lưu giữa pha, ledger và 30/365 ngày |
| 21–22 | Xem log viewport Chromium và renderer. Thiết bị thật/âm thanh/bench trước sau NOT RUN |
| 23–24 | Xem release gate và Startup Retry |
| 25 | Ảnh runtime trong log/file đính kèm |
| 26–27 | PASS · tuyến nội thất và chuyển qua bốn tầng giữ bản lưu; đường vào điểm ALX có kiểm tra độc lập |
| 28 | Một phần · chụp cutaway, đêm, LOD và dispose; chưa soak test |

## Ngân sách hình học máy bay

Số tam giác đo từ geometry và số instance của renderer, trước culling. Mỗi mẫu là mã procedural, không có tệp GLB riêng.

| Mẫu | Gần | Trung bình | Xa |
|---|---:|---:|---:|
| Sen 210 | 1.312 | 1.200 | 816 |
| Sen 780 | 1.312 | 1.200 | 816 |
| Tre 72 | 1.336 | 1.224 | 816 |
| Long 700F | 1.060 | 948 | 816 |
