# From Zero V4.2.0 — Ocean & Coastal Life

## Kiến trúc và phạm vi

| Hạng mục | Hiện trạng |
|---|---|
| Biển và sóng | `three-ocean.js` dùng tọa độ thế giới và cao độ đáy để dựng một lưới biển có hai độ phân giải. Shader có ba thành phần sóng, Fresnel, lấp lánh theo ánh sáng, màu theo độ sâu, họa tiết đáy biến dạng và bọt động ở bờ. Phản xạ và khúc xạ được xấp xỉ trong shader. |
| Địa hình ngoại ô | `regional-terrain.js` pha màu cỏ, cát và đá ở đỉnh lưới, thêm nhịp màu ruộng. `coastal-nature.js` sinh thân, cành, lá và tán. Hình học dùng lại qua InstancedMesh và có mức chi tiết theo vùng. Chất lượng nghệ thuật còn cần nghiệm thu. |
| Thủy triều và thời tiết | `coastal-water.js` lấy mốc từ phút game. Thủy triều dịch mực nước, độ sâu và mép sóng. Cờ an toàn dùng thời tiết hiện hữu. Màu cát nền thay đổi theo cao độ, còn vùng nước phủ thay đổi khi triều lên/xuống. |
| Bãi biển và bản đồ | An Hải, Bình Minh và Vịnh Ngọc dùng điểm đến có sẵn trong V4.1.0. Tìm kiếm, điểm ghim, dẫn đường, cờ vùng bơi và đồ họa dù/ghế cơ bản. Mạng đường hiện có được tái sử dụng. |
| Di chuyển trong nước | Nhân vật chuyển đi bộ → lội → bơi → lội. Tính cao độ và tiêu hao năng lượng. Có hoạt ảnh khớp cơ bản và gợn nước. Các xe đường bộ bị chặn ở mép nước, có ngoại lệ cho đường hợp lệ như cầu. Hỗ trợ quay về bờ theo bước khi kiệt sức. |
| Cư dân | Một nhóm cư dân vùng mở rộng đi biển cuối tuần bằng phương tiện đã gán. Hành trình dùng tuyến vùng và lối đi đến bãi. Lội/bơi theo cùng kiểm tra biên nước với người chơi. Lịch ngoại tuyến được lấy mẫu theo phút game. Dịch vụ mà NPC có thể dùng và mô phỏng gia đình còn thiếu. |
| Dịch vụ và kinh tế | Menu theo vị trí và giờ. Có mua dụng cụ, mua mồi, đánh bắt và bán cá. Dùng vật phẩm cá và sổ giao dịch hiện có. Đây là dịch vụ tương tác tại điểm đến. Mô hình kinh doanh đầy đủ với ca trực, sức chứa, doanh thu và chi phí NPC chưa có. |
| Âm thanh | Web Audio phát lớp sóng và chuyển tiếp theo khoảng cách/gió qua Audio Engine hiện có. Chưa có bộ âm thanh riêng cho bơi, chim biển và sinh hoạt bãi tắm. |
| Streaming và chẩn đoán | Tái sử dụng chunk/cache địa hình. Biển dùng một lưới khu vực có LOD theo mức zoom và chế độ thiết bị, giải phóng khi ra xa. World Inspector bổ sung mực nước, cờ, tam giác mặt biển và dữ liệu cứu hộ trong JSON. |

## Phạm vi còn thiếu

- Phản xạ vật thể trong cảnh theo thời gian thực, khúc xạ dùng ảnh render, PBR cát có bản đồ normal/roughness riêng, đường ven biển và promenade mới với mạng xe buýt, nâng cấp đầy đủ sông/hồ và công trình nông thôn, tài sản GLB chuyên nghiệp.
- Ca trực, nhân vật và thiết bị cứu hộ, lịch sử từng nhiệm vụ và bàn giao cứu thương. Cơ chế quay lại bờ hiện bảo toàn vị trí di chuyển qua từng bước và có bộ đếm kết quả.
- Đảo nhỏ dùng nền tảng từ V4.1.0. Cảnh quan/điểm câu cá riêng trên đảo, hệ sinh vật, lặn, nghề ngư dân, dấu chân, SUP và bóng chuyền còn thiếu.
- NPC đi theo nhóm gia đình và giám sát trẻ dưới nước, giao thông công cộng tới bãi, danh mục dịch vụ đầy đủ và hành trình dùng nhiều dịch vụ trong ngày.
- Chất lượng hình ảnh nghệ thuật, nhiệt độ máy, FPS phần cứng và độ ổn định sau 60 phút cần nghiệm thu trên thiết bị thật.

## Bản lưu

Giữ định dạng hiện tại. Trường `coastal` là tùy chọn, được kiểm tra khi có mặt. Thời điểm thủy triều tính lại từ giờ game. Kiểm tra vị trí cho phép các vị trí bơi hợp lệ và cát lộ theo triều. Bản lưu V4.1.0 mở trực tiếp, không có bước chuyển đổi thủ công. Khi cần giữ riêng bản lưu trước nâng cấp, dùng luồng xuất bản lưu sẵn có trong game.

## Chạy thử

1. Tìm **Bãi biển An Hải** trên World Map và bắt đầu chỉ đường. Đến điểm dừng bằng đường V4.1.0.
2. Xuống xe, mở hoạt động ở điểm ven biển và dùng lối ra bãi tắm. Đi bộ xuống vùng cờ xanh/vàng, kiểm tra lội và bơi rồi quay lại bờ.
3. Tại Bình Minh, mua cần và mồi, câu cá rồi bán tại menu ven biển. Kiểm tra tồn kho và sổ giao dịch.
4. Đổi giờ hoặc thời tiết và xem mặt biển, bọt, độ sâu, màu ánh sáng, cùng các số liệu trong World Inspector.
5. Lưu ở ven biển, mở lại, di chuyển vào nội địa rồi xuất JSON World Inspector kiểm tra cache.

## Phạm vi tiêu chí

| Tiêu chí | Bằng chứng hoặc phần còn thiếu |
|---|---|
| AC01–AC11 | Shader chạy trên WebGL 2 và có ảnh thật. Phản xạ chỉ mô phỏng nguồn trời, chuyển tiếp cát ướt chủ yếu theo cao độ và vùng triều. |
| AC12–AC17 | Đã đổi địa hình ngoài đô thị, cây và đồng ruộng. Sông/hồ còn dựa phần lớn vào renderer cũ. Mức chân thực của cây và cảnh núi đang nghiệm thu. |
| AC18–AC24 | Có chuyển trạng thái, giới hạn nước và hoạt ảnh bơi cơ bản. Có kiểm thử biển An Hải, lưu giữa lúc bơi, quay lại bờ và quét chuyển động xe. Chưa kiểm thử mọi đoạn bờ và mọi loại xe bằng thao tác tay. |
| AC25–AC31 | Lịch cuối tuần, hành trình đi/về cùng xe và một số hoạt động đã được thực thi. Dùng đường hiện có. Chưa có tuyến công cộng dành riêng cho bãi biển hay cơ chế cả gia đình dùng một xe. |
| AC32–AC35 | Kiểm thử câu cá, tồn kho và thu tiền bán. Các tương tác nhà hàng/chợ đặt tại điểm dịch vụ; doanh nghiệp và khách NPC chưa vận hành đầy đủ. |
| AC36–AC42 | Có hỗ trợ người chơi kiệt sức và lớp âm thanh biển. Ca trực/phương tiện cứu hộ, sinh vật biển mới và hoàn thiện đảo chưa có. Giữ nền tảng vị trí đảo V4.1.0. |
| AC43–AC50 | Dùng lưới biển liên tục và mô phỏng giờ game độc lập khỏi dữ liệu render. Kiểm thử hồi quy, xóa geometry/material biển và kiểm tra bản lưu. Chưa có nghiệm thu chạy liên tục toàn bờ trên thiết bị thật. |
| AC51–AC55 | Xem báo cáo kiểm thử. Ảnh lấy từ WebGL trong trình duyệt. Mục tiêu 24/30/45 FPS Mobile và 60 FPS Desktop cần benchmark phần cứng. |
