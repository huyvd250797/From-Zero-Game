# V4.1.0 — Massive World Expansion

## Chạy và kiểm tra

Chạy `npm ci`, `npm run dev` rồi mở địa chỉ được in ra. Vào **Bản đồ vùng đô thị An Lạc**, tìm **Trạm đèo**, **Chợ nông sản** hoặc **Điểm dừng ven biển**. Chọn **Đi đến địa điểm** khi đi bộ hoặc đang lái ô tô. Khu dịch vụ có nghỉ và nạp nhiên liệu trong giờ phục vụ. Mở **Menu cuộc đời → World Inspector → Xuất JSON** sau một lượt di chuyển để ghi lại các chỉ số của thiết bị.

Các lệnh bàn giao gồm `npm run build`, `npm run verify:release`, `npm run smoke:http`, `npm run build:native-preview` và `node scripts/simulate-regional-world.mjs`. Build production chạy Full Unit Regression cùng Three.js integration. Có thể mở bản production bằng `npm run preview`. Bản native preview chạy bằng `node scripts/serve.mjs dist-native-preview`.

## Kiến trúc

- `regional-world.js` giữ hệ tọa độ An Lạc 0–384 và tạo vùng bao quanh −384 đến 768. Bộ sinh deterministic tách khỏi Excel Master Data. Phân khu và địa điểm dùng ID ổn định. Hàm địa hình là nguồn cho lưới, vật liệu, nhận biết nước và độ dốc.
- `regional-terrain.js` tạo địa hình và công trình theo cửa sổ camera. Lưới 32 m dùng khi xem gần và ô 96 m khi xem rộng. Tái dùng cache, prefetch và cơ chế dispose của Three.js r180. Dữ liệu vị trí và trạng thái cư dân tồn tại ngoài trình render.
- `regional-navigation.js` nối đồ thị An Lạc với đồ thị vùng qua bốn cửa ngõ, ghép đường cục bộ với A* ngoài vùng. Cache có giới hạn, đường bị khóa trong lần tìm lại không được lấy từ cache tĩnh. Xe đi qua cầu đường bộ và khu vực hầm. Cầu đi bộ tách cao độ khỏi vành đai và được kiểm thử tách va chạm với ô tô phía dưới.
- `regional-population.js` sinh danh tính, nhà ở, điểm đến, phương tiện, thu nhập và hành trình đi làm hoặc học theo lịch. Cư dân được lấy mẫu theo phút game, với giới hạn số đường đi chuẩn bị mỗi khung. Mô hình kinh tế của cư dân vùng mới dùng công thức theo ngày, chưa phải sổ giao dịch Living City chung.
- `world-inspector.js` xuất FPS, CPU frame time, số tam giác, draw calls, texture, trạng thái cache, cư dân và xe quan sát được. Trường không do trình render cung cấp xuất `null`.
- Bản lưu giữ schema 1 và layout 9. Mở rộng miền tọa độ hợp lệ và thêm trường quay về có kiểm tra. Cơ chế sao lưu, checkpoint và retry sẵn có được giữ. Không cần chạy migration thủ công.

## Đối chiếu phạm vi

| Hạng mục | Trạng thái của bản mã nguồn |
|---|---|
| Thế giới, phân khu, quỹ đất và An Lạc | 9× diện tích tọa độ. 18 phân khu cũ và 40 mới. Giữ ID và tọa độ nội đô. Quy hoạch sân bay, cảng, hai hành lang Metro và đảo. |
| Địa hình và tải vùng | Có mặt đất, đồi núi, đá, rừng, đồng ruộng, sông mở rộng, hồ, bờ biển, vịnh và đảo. Có tải và giải phóng mesh theo vùng. Chưa tách bộ tạo mesh sang Web Worker. |
| Mạng đường và nhiều tầng | Có các tuyến mới, đường dốc, cầu, hầm, vạch đường, đồ thị làn và cầu đi bộ nhiều cao độ. Còn thiếu nút giao ô tô xếp tầng tổng quát, làn khẩn cấp và hệ thống thu phí hoàn chỉnh. |
| Định tuyến và lái đường dài | Ô tô và người đi bộ nối được An Lạc với vùng ngoài. Dịch vụ nghỉ và nạp năng lượng dùng nhu cầu, thời gian và phí hiện có. Chưa mở đầy đủ hành trình xe máy/xe đạp xuyên vành đai và kịch bản vượt xe an toàn riêng cho toàn mạng mới. |
| Công trình | Biến thể theo phân khu, ID, địa chỉ, cửa, giờ, sức chứa và bãi đỗ theo dữ liệu. Một số điểm dùng nghỉ và nạp năng lượng. Nội thất vùng mới và kinh tế công trình chuyên sâu còn mở. |
| Cư dân vùng | Thêm 303 cư dân theo lịch và tuyến đường. Chuyển động khi quan sát, mô phỏng theo thời gian ở xa. Còn thiếu mô phỏng mua sắm, chuyển việc, quan hệ và lưu từng giao dịch qua Living City. |
| Dịch vụ | Có trạm vùng, chọn đơn vị có đường tới đích và tuyến quay về đã lưu. Chưa hoàn thiện điều phối đồng thời nhiều sự cố, tồn kho đội xe từng đơn vị và bộ công cụ PCCC cho địa điểm ngoài danh sách hiện hành. |
| Bản đồ, camera và chẩn đoán | Bản đồ liên vùng, tìm và lọc, ghim, GPS, pinch zoom, Minimap mặc định ẩn và World Inspector JSON. Các lớp mật độ giao thông vùng mới, theo dõi NPC vùng trực tiếp và một số chỉ số kẹt xe chưa đủ. |
| Hiệu năng thực tế | Báo cáo QA liệt kê môi trường và phép đo thực tế. Safari iPhone, 60 phút chạy liên tục và nghiệm thu Vercel còn mở. |

## Ma trận nghiệm thu

| AC | Kết quả |
|---|---|
| AC01–AC03 | Đạt kiểm thử diện tích 9×, dữ liệu An Lạc và các loại địa hình đã dựng. |
| AC04–AC05 | Đạt kiểm thử vị trí lưới theo cao độ, phương tiện qua cầu và độ dốc. Còn cần QA trực quan ở nhiều góc nhìn. |
| AC06 | Đạt kiểm thử tải mesh và release cache trong Chromium. |
| AC07 | Nghiệm thu một phần. Đã thử chuyển camera liên vùng. Cần đo khựng khi lái liên tục trên thiết bị thật. |
| AC08 | Đạt kiểm thử khớp cao độ mép lưới giữa hai chunk liền kề. |
| AC09–AC11 | Đạt kịch bản danh tính cư dân, tiến độ hành trình độc lập camera, hành trình vào trung tâm và tải lại bản lưu xe. Tương tác Living City mở rộng còn một phần. |
| AC12 | Đạt cho người đi bộ phía trên và ô tô phía dưới. Chưa có hệ thống tổng quát cho hai đường ô tô chồng tầng. |
| AC13 | Có cầu và đường hầm trong đồ thị vùng. Kiểm thử định tuyến và bước di chuyển qua cầu, qua hầm. Còn cần nghiệm thu trực quan khi tự lái. |
| AC14–AC15 | Có quỹ đất cảng, sân bay và hai hành lang Metro trên dữ liệu và bản đồ. |
| AC16 | Đạt tìm điểm đến vùng từ bản đồ trong Chromium. |
| AC17–AC18 | Camera và phục hồi tuyến kế thừa V4.0.0. Chưa đủ dữ liệu thiết bị hoặc mọi kịch bản kẹt xe vùng mới để kết luận. |
| AC19 | Đạt kịch bản một xe công an đi và quay về với bản lưu hợp lệ. Điều phối đa trạm và vòng đời mọi nhiệm vụ còn một phần. |
| AC20 | Đạt so sánh bản lưu từ source V4.0.0 và bản lưu vị trí ngoài An Lạc. |
| AC21 | Đạt dung lượng cache thực tế trong bài Chromium và cache tuyến bounded. |
| AC22 | Đạt các hành trình đại diện khứ hồi bốn hướng bằng mô phỏng. Chưa lái thử mọi đường. |
| AC23 | Chạy 30 và 365 ngày game cho kịch bản hiện có, đồng thời kiểm tra danh tính, thu nhập và hành trình cư dân vùng. |
| AC24–AC26 | Xem log release và kết quả build kèm bản giao. |
| AC27 | Chromium desktop và mobile mô phỏng đã kiểm tra. Safari, điện thoại thật và 60 phút liên tục còn mở. |
| AC28 | Qua toàn bộ hồi quy của source và thêm kiểm thử vùng mới. Các luồng mở rộng chưa đủ nghiệm thu được liệt kê trong bảng phạm vi. |
| AC29 | Branding đối chiếu package, lockfile, manifest và HTML. Chưa triển khai Vercel. |
| AC30 | Unit test startup retry và giữ bản lưu đã chạy. Không thực hiện tiêm lỗi vào ứng dụng đang chạy trên iPhone. |
