# From Zero V4.3.0 — Seaport & Maritime Logistics

## 01. Tổng quan và KPI

Bản source triển khai hai hành trình đầu cuối của vận tải biển. Xem kết quả build và số liệu mô phỏng thực tế tại [báo cáo kiểm thử](qa/V4.3.0-RESULTS.txt). Phạm vi P0 đang nghiệm thu một phần.

## 02. Chức năng

Tìm các cảng trên World Map. Tại An Hải, mua vé và lên phà khi đang neo. Tại đảo Bình Minh, dùng lượt về hoặc mua vé mới. Tại Vịnh Ngọc, mua ca nô, lên bến, dùng phím di chuyển hoặc joystick, phanh bằng G/nút phanh rồi neo gần vị trí xuất phát. Tại cảng cá, mua cá thực sự đã dỡ sau chuyến đánh bắt.

## 03. Thiết kế và UI

Dùng World Map và modal hiện tại. Lớp tuyến tàu bật/tắt, tìm theo tên và dẫn đường trên cạn. Chọn điểm đảo từ đất liền sẽ dẫn tới An Hải; người chơi tiếp tục mua vé và lên phà tại bến. Có bảng tình trạng tàu, nơi đến, giờ sớm nhất khi tàu đang neo và lượt vé còn lại. Bến quay vòng tự động, không đặt chỗ theo chuyến cố định. Có hoàn lượt vé chưa dùng tại bến tương ứng. Chưa có lịch khởi hành nhiều hãng hoặc điều phối lỡ chuyến phức tạp.

## 04. Kỹ thuật

- `maritime-chart.js` khai báo bến, kích thước tàu và luồng. `maritime-route.js` tạo đường cong theo mốc, cung cấp mẫu hướng và khoảng cách.
- `maritime.js` sở hữu trạng thái, reservation, chuyển giao, vé, ca nô, cứu hộ và tích hợp với đồng hồ game. `maritime-residents.js` dùng hồ sơ cư dân vùng hiện tại.
- `three-maritime.js` trình bày các tàu, bến, vệt sóng, cẩu và xe, đọc mô phỏng ở trạng thái hiện hành. GPU resource được quản lý tại renderer. World Inspector xuất dữ liệu JSON cùng kiểm tra invariant.
- Giữ Three.js r180, PWA, cấu hình Vercel, góc nhìn chính top-down, tọa độ 143 điểm vùng cũ và Master Data. Cảng hàng nằm trên bờ Đông Bắc tại trục z = −192. Năm điểm bến thuộc bốn khu vực vận hành, tính thêm bến đảo. Dùng đảo sẵn có quanh (721, 234). Giữ nguyên danh mục bãi tắm.

## 05. Đồ họa

Tàu hàng, phà, tàu cá, ca nô và cứu hộ có thân cong, bố trí boong riêng và ba LOD hình học. Vật liệu sơn, thép, kính dùng MeshStandardMaterial. Dựng procedural. Vệt nước dùng ribbon giới hạn theo thiết bị. Cầu cảng và cẩu thể hiện công việc từ trạng thái đang chạy; đèn bến hoạt động ban đêm. Chưa tích hợp GLB chuyên nghiệp, ray tracing, hoạt ảnh chân vịt và phản xạ vật thể biển.

## 06. Giao thông hàng hải

Định tuyến theo mốc, kiểm tra thân quét theo độ sâu/triều, vùng tắm và đảo. Giảm tốc khi gần bến. Tàu chờ nếu có vật cản. Phà và tàu cá đi qua luồng chung theo lượt. Chỉ xác nhận đến sau khi đã đi hết đường đến bến. Tàu hàng giữ ID và lô hàng khi qua vòng ngoài bản đồ. Mô hình hiện tại giữ mốc chuyển tiếp và phút quay lại, chưa mô phỏng hành trình ngoài vùng ở mức vật lý. Chưa có tìm tuyến thay thế tổng quát, nhiều tàu hàng cạnh tranh cùng cầu cảng hoặc phà chở ô tô.

## 07. NPC và nghề

Một cư dân hiện hữu có hành trình từ nhà đến bến, chờ, lên phà, đi đảo, đi dạo và quay về. Trạng thái đi phà nằm trong bản lưu. Tàu cá có vòng đời tự động theo thời tiết, công việc tại biển và bán khi về bến. Chưa có thị trường việc làm ở cảng, ca làm của công nhân/tài xế hoặc nghề ngư dân đầy đủ cho người chơi.

## 08. Logistics

Nhập từ chuyến ngoài vùng → boong → cẩu → bãi → giao nhận xe → kho. Hàng xuất đi ngược từ kho → xe → bãi → cẩu → tàu. Giới hạn bãi 4 slot, boong 4 slot, kho 12 container. Sổ lượng tách hàng nhập, sản lượng xuất kho, hàng giao kho, hàng xuất tàu và lượng kho đã phân phối. Kho phân phối hàng theo chu kỳ mô phỏng, chưa tích hợp toàn bộ cửa hàng An Lạc. Xe đầu kéo có ID cố định, di chuyển theo đường vùng và đường nối ngắn trong cảng, giữ hàng nếu nơi nhận đầy. Có nhường nhân vật trong kịch bản tuyến, chưa tích hợp hoàn chỉnh người lái, tránh xe động hoặc kéo moóc theo Traffic AI.

## 09. Kinh tế và cứu hộ

Vé, ca nô, nhiên liệu và hải sản ghi vào sổ tài chính hiện có. Giá vé 26.000 đ một lượt, khứ hồi 52.000 đ. Ca nô có giá 1.450.000 đ, giữ ID, vị trí và nhiên liệu khi tải lại. Doanh thu hải sản của tàu theo số lượng đã bán, chưa có sổ lợi nhuận doanh nghiệp cảng hoặc mô phỏng lương cảng. Cứu hộ gần Vịnh Ngọc di chuyển đến ca nô, cấp nhiên liệu và quay lại. Chưa nối cứu thương/PCCC, cứu người ở bãi tắm hoặc kéo tàu mắc cạn.

## 10. Tối ưu và âm thanh

Dùng chung geometry/material, instance cho gân container, giới hạn lịch sử vệt nước, LOD và culling theo camera. Không cấp thêm WebGL context. Trạng thái tàu và container tách khỏi scene; hoạt động tiếp tục khi camera rời. Có nguồn Web Audio theo vị trí cho động cơ, chân vịt và cẩu, tái sử dụng luồng unlock/voice budget. Chưa có bộ âm thanh cảng đầy đủ hay benchmark 60 phút trên thiết bị thật.

## 11. Bản lưu và rollback

Schema gốc giữ số 1. V4.3.0 thêm nhánh tùy chọn `maritime` và kiểm tra tham chiếu, slot, lượng hàng, vị trí tàu và người đi tàu. V4.2.0 không cần migration thủ công. Theo dõi chế độ sao lưu/khôi phục qua menu Quản lý bản lưu. Khi rollback dùng ZIP V4.2.0 và bản lưu đã xuất trước nâng cấp. Do tọa độ trên biển và trạng thái phà mới, không dùng bản lưu đang đi biển của V4.3.0 để quay lại V4.2.0.

## 12. Kiểm thử

Xem số lượng, bước build và môi trường trong báo cáo kiểm thử. Các kiểm tra tích hợp đặc hữu nằm ở `tests/maritime-430.test.mjs`. Mô phỏng lặp xa camera dùng `node scripts/simulate-maritime.mjs`.

## 13. Build và deploy

`npm ci` → `npm run build` → `npm run verify:release` → `npm run smoke:http`. Dùng `npm run build:native-preview` để kiểm tra bản preview riêng. Native Preview không có đồ họa hàng hải Three.js. Không push GitHub hoặc deploy Vercel trong lần bàn giao.

## 14. Gói bàn giao

ZIP source đầy đủ gồm source, lockfile, tài liệu và cấu hình build. Log full regression, build và smoke trình duyệt được giao riêng. Ảnh được chụp từ renderer WebGL của game bằng Chromium.

## 15. Roadmap

Xem [20 phiên bản từ V4.1.0 đến V5.0.0](ROADMAP-V5.md) và [roadmap trước đó](ROADMAP-V4.md).

## 16. Phiên bản kế tiếp

V4.4.0 — International Airport & Aviation dùng quỹ đất sân bay hiện tại để phát triển nhà ga, cổng, đường cất/hạ cánh và đường lăn. Luồng ưu tiên gồm hành khách đi từ thành phố vào nhà ga, kiểm tra vé, boarding, taxiway, cất/hạ cánh theo lịch, rồi tiếp tục hành trình. Cần giữ slot đỗ, hành lý/hàng hóa và chuyến đi khi reload; kiểm thử giao cắt đường lăn, thời tiết, đối tượng xa camera và kết nối xe mặt đất.

## Bảng tiêu chí và chứng cứ

| AC | Trạng thái | Chứng cứ hoặc giới hạn |
|---|---|---|
| 01 | Một phần | Có bố trí cảng và đường tiếp cận, còn thiếu phần điều hành và hạ tầng hoàn chỉnh |
| 02 | Đã kiểm tra | Các vị trí cũ giữ nguyên và tuyến kiểm tra tránh vùng bơi |
| 03 | Một phần | Đủ 5 nhóm cốt lõi và ID, chưa có hồ sơ đầy đủ thủy thủ/chủ tàu/doanh nghiệp |
| 04 | Một phần | Model procedural 5 nhóm, ảnh nghiệm thu hàng và phà |
| 05–06 | Một phần | Triều, sóng, gia tốc, đường cua; chưa có đầy đủ lực cản/tải động |
| 07 | Một phần | Ribbon sau tàu theo hướng/tốc độ, chưa có đầy đủ sóng mũi |
| 08–10 | Một phần | Hull sweep, giữ đích, điều phối luồng. Chưa có đồ thị lập lại tuyến tổng quát |
| 11 | Một phần | Giờ khởi hành và đến thực tế, chưa có lịch chính thức theo số chuyến |
| 12–13 | Một phần | Đặt bến theo ID và lý do chờ, chưa nghiệm thu cạnh tranh nhiều tàu/cùng bến |
| 14–15 | Đã kiểm tra | Tàu tiến tới mốc neo và giữ ID qua nhiều vòng |
| 16 | Một phần | Mốc ngoài khơi, ETA, giữ lô hàng; chưa mô phỏng chuyển động ngoài bản đồ |
| 17–18 | Đã kiểm tra | ID/slot duy nhất, giới hạn bãi/kho và kiểm tra tồn kho |
| 19–20 | Một phần | Cẩu chuyển động theo job, chỉ 1 cẩu trong terminal |
| 21–24 | Đã kiểm tra | Giao nhận theo vị trí, chuyển qua từng bước, test lưu giữa job và khi xe đang chở |
| 25 | Một phần | Bãi nhận hàng riêng, chưa nghiệm thu ùn tắc nhiều xe |
| 26–27 | Đã kiểm tra | Vé và vòng khứ hồi trong mô phỏng; UI chạy thao tác mua/lên phà |
| 28 | Đã kiểm tra | Cư dân hiện có đi từ nhà, qua bến, tham quan và trở về |
| 29–30 | Một phần | Không trừ vé hai lần, có hoàn lượt và trì hoãn do thời tiết. Chuyến không mở bán đại trà |
| 31 | Đã kiểm tra | Một tuyến An Hải–đảo Bình Minh hai chiều |
| 32–33 | Đã kiểm tra | Mua/lái và khôi phục ID/nhiên liệu qua reload |
| 34–35 | Một phần | Tàu cá tự đánh bắt/bán; chưa có nghề chi tiết hoặc mô phỏng công nhân đến ca |
| 36 | Đã kiểm tra | Vé, mua cá và mua ca nô dùng sổ giao dịch sẵn có |
| 37 | Một phần | Tàu cứu hộ đi và quay lại trong vùng giới hạn, hỗ trợ nhiên liệu |
| 38–39 | Một phần | Triều/giới hạn thời tiết và một số nguồn âm theo trạng thái; chưa thử âm thanh thiết bị thật |
| 40 | Đã kiểm tra | Tìm cảng qua World Map, bến/đảo/tuyến lấy từ dữ liệu thực |
| 41 | Một phần | UI mua/lên phà trên viewport Mobile; ca nô điều khiển được trong mô phỏng, chưa nghiệm thu cảm ứng thật |
| 42–44 | Đã kiểm tra | Lưu giữa chuyến và giao nhận, renderer tách simulation, kiểm tra fixture V4.2.0 |
| 45–46 | Một phần | Inspector có invariant/tải; geometry và ribbon giới hạn; chưa đo bộ nhớ dài hạn |
| 47–50 | Xem báo cáo gate | Hồi quy, Three.js, build, hash và HTTP smoke |
| 51 | Đã xác minh render | Ảnh thật ban ngày/đêm, chất lượng nghệ thuật cần nghiệm thu |
| 52 | Chưa xác minh | Chưa đo thiết bị thật, chưa có benchmark chơi liên tục 60 phút |
| 53–54 | Chưa triển khai | Phà chở xe và các biến thể P1 |
