# V3.22.3 — Emergency Services & Fire Graphics Overhaul

Bản nâng cấp đồ họa PCCC cho góc nhìn top-down của An Lạc. Áp dụng lên source V3.22.2; tiến trình điều xe, thời điểm đến, sơ tán, cường độ và kết thúc sự cố tiếp tục dùng hệ thống mô phỏng hiện có.

| Hạng mục | Nội dung |
| --- | --- |
| Lửa và khói | Cụm lửa nhiều lớp có lõi sáng, tàn lửa và quầng đỏ. Khói bán trong suốt cuộn lên, loang dần và lệch theo gió. Cường độ hình ảnh giảm khi xử lý sự cố. |
| Ánh sáng | Three.js desktop dùng ánh sáng cam cục bộ có nhịp theo lửa và ánh đỏ/xanh theo đèn xe khi di chuyển và khi dừng ứng cứu. Khói và công trình dùng chiều sâu của cảnh. |
| Xe chữa cháy | Thân xe đỏ–kem, kính cabin lớn, cửa khoang cuốn, thang, thiết bị nóc, dải phản quang và đèn ưu tiên. Hình học gốc dùng chung giữa các trình dựng hình, có chi tiết theo LOD. |
| Ứng cứu | Hai lính cứu hỏa có mũ, áo phản quang, bình khí ở mức chi tiết cao và tư thế cầm vòi. Tia nước liên tục theo cung, có đường ống và bụi nước khi chạm mái. Cứu hộ thuần túy chỉ hiện đội ứng cứu. |
| Trạm PCCC An Lạc | Hai cửa gara, dải mái đỏ, kính tầng trên, bảng PCCC 114, chữ mái và ăng-ten. Vẫn vào bằng cửa tương tác cũ. |
| Hiệu năng | Three.js dùng một batch hạt trong suốt, giới hạn 146 hạt cho cảnh ứng cứu desktop và 48 hạt trên mobile. Bỏ phần hiệu ứng ra ngoài vùng nhìn. Mobile/Thấp bỏ đèn động cục bộ, Native dùng lửa và khói dạng hình học. |

## Chạy và xem trong game

1. Giải nén ZIP, mở terminal tại thư mục chứa `package.json`. Dùng Node.js 22 theo cấu hình CI, sau đó chạy `npm ci` và `npm run dev`. Mở `http://localhost:5173`.
2. Vào **Phương tiện & giao thông → Dịch vụ đô thị → PCCC & CNCH**. Có thể chọn **Đến trạm PCCC**, tiếp cận trạm và tạo diễn tập khi chưa có sự cố hoạt động.
3. Chọn tạp hóa, siêu thị, nhà máy hoặc kho hàng, rồi chọn loại cháy công trình. Chọn **Điều xe PCCC**, đóng bảng dịch vụ để đồng hồ game chạy và xem xe đi tới địa điểm.
4. Để xem hiệu ứng đồ họa đầy đủ, chọn **Three.js** và preset **High**. Quan sát gần mái khi có cháy, rồi quan sát vòi nước khi xe đã đến. Chuyển sang Native hoặc cấu hình mobile để đối chiếu ngân sách đồ họa.
5. Chạy `npm run build`, `npm run verify:release` và `npm run smoke:http`. Dùng `npm run preview` để xem bản dựng production.

## Tương thích và triển khai

- Tương thích save schema 1 và đô thị layout 9. Không cần chạy migration mới, biến môi trường hoặc dịch vụ cơ sở dữ liệu.
- Có thể đưa source vào một nhánh Git của repo hiện tại, commit các thay đổi và push nhánh đích đã cấu hình trong Vercel. Khi mở dự án Vercel mới, chọn thư mục chứa `package.json`, build command `npm run build` và output `dist` theo `vercel.json`. Kiểm tra phiên bản trên màn hình khởi động sau triển khai.
- Nếu gặp lỗi thiếu Three.js khi dựng production, chạy `npm ci` với Node.js theo CI và kiểm tra quyền truy cập registry. Bản kiểm thử Native dùng `npm run build:native-preview`.
- Quay lại bản trước bằng source V3.22.2 hoặc deployment trước đó. Dữ liệu save dùng chung schema. Xem thêm [hướng dẫn phát hành](RELEASE-GATE.md).

## Phiên bản kế tiếp

**V3.23.0 — Living City Integration** tập trung nối dịch vụ đô thị với lịch NPC, giao thông và thời tiết. Phạm vi đề xuất gồm điều phối điểm đến và đường tiếp cận tại hiện trường, thể hiện NPC sơ tán và quay lại sinh hoạt, đồng bộ trạng thái sự cố với bản đồ và thông báo, rồi kiểm thử xuyên suốt trên desktop/mobile với save cũ và tình huống tắc đường.
