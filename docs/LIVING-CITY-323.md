# From Zero V3.23.0 — Living City Integration

V3.23.0 phát triển từ V3.22.3. Thành phố bắt đầu với 497 NPC gồm 65 nhân vật định danh và 432 cư dân nền có lịch biểu. Số cư dân nền thay đổi theo dân số của từng phân khu trong mô phỏng.

## Trải nghiệm

1. Bắt đầu hoặc mở bản lưu From Zero. Mở **Quan hệ xã hội → Dân cư → Xem hành trình cư dân**.
2. Chọn phân khu và cư dân. Bảng hiển thị lịch trong ngày, nơi cư trú và làm việc/học tập, trạng thái, phương tiện và khoản mua đã hoàn tất nếu có.
3. Theo dõi giờ tan làm hoặc đến sớm tại bãi đỗ. Các hành trình sử dụng xe cá nhân có đoạn đi bộ đến xe, lái tới điểm đỗ, rồi đi bộ tới cửa. Xe giữ cùng mã chủ sở hữu và vị trí đỗ xác định giữa các hành trình.
4. Một số hộ đi bộ đến đón trẻ tại trường rồi dùng chung đường về nhà. Trường học và công trình công cộng đọc số cư dân có mặt từ cùng lịch hành trình.
5. Với sự cố PCCC, mở **Phương tiện → Dịch vụ đô thị → PCCC & CNCH** để điều xe. Cư dân có tuyến cắt lối vào sự cố sẽ hạn chế tiếp cận, chọn tuyến đường hợp lệ khác khi có hoặc chờ tại biên. Hỗ trợ công an/cứu thương được điều theo loại sự cố, mức độ và điểm tiếp cận khả dụng. Xe PCCC đã xử lý sự cố có tuyến về trạm.

Cư dân nền có ngân sách tiêu dùng theo nhóm và bảng kê hàng đã mua trong ngày, được suy ra từ hành trình đã hoàn thành. Khoản này độc lập với ví, kho đồ và sổ tài chính của người chơi, đồng thời được tính lại sau khi tải save. Nhân vật định danh giữ sổ thu chi và quan hệ hiện có.

## Chạy và triển khai

Yêu cầu Node.js 20+ và npm. Three.js được khóa ở 0.180.0. Game chạy bằng trình duyệt và dùng lưu trữ cục bộ. Không cần biến môi trường, Supabase hay migration SQL.

```bash
npm ci
npm run dev
```

Mở http://localhost:5173. Dừng server bằng Ctrl+C trước khi chuyển sang lệnh preview trên cùng cổng.

```bash
npm test
npm run test:three
npm run build
npm run verify:release
npm run smoke:http
npm run preview
```

`npm run build` kiểm tra đồng bộ version, cú pháp, dữ liệu, hồi quy, Three.js và tạo bản production trong `dist/`. Khi npm lỗi, kiểm tra Node, quyền truy cập registry và chạy lại `npm ci` ở thư mục chứa `package.json`. Khi lỗi tải game, kiểm tra log trình duyệt, thử lại bằng **Thử lại** và đối chiếu phiên bản tài nguyên với `npm run verify:release`. Xuất save trước khi xóa dữ liệu website.

Với GitHub repo đang sử dụng, clone repo và chuyển tới nhánh cần nâng cấp, pull bản mới nhất, rồi chép nội dung thư mục `From-Zero` đã giải nén vào đúng thư mục gốc. Kiểm tra `git status` và `git diff` trước khi commit.

```bash
git status
git add -A
git commit -m "Release From Zero V3.23.0"
git push
```

Với repo mới, có thể dùng `git init -b main`, tạo repo GitHub trống và `git remote add origin <repository-url>`. Sau commit đầu, dùng `git push -u origin main`. Khi repo đích đã có lịch sử, dùng phương án clone và tích hợp ở trên để tránh ghi đè.

Trên Vercel, import đúng repo và nhánh, chọn thư mục chứa `vercel.json`, preset **Other**, install `npm ci`, build `npm run build`, output `dist`. Kiểm tra menu hiển thị V3.23.0, luồng tải save, bảng cư dân và cảnh PCCC trên URL deploy trước khi nghiệm thu.

## Tương thích và phạm vi nghiệm thu

- Giữ schema save hiện tại. Xuất bản lưu từ màn **Quản lý bản lưu** trước khi thay version. Có thể nhập lại bản xuất V3.22.3 nếu quay về source cũ.
- Giới hạn hiển thị theo camera và cấu hình đồ họa độc lập với số cư dân trong mô phỏng. 60 FPS PC và 30 FPS mobile là mục tiêu đo trên thiết bị thật.
- Ngân sách của cư dân nền được tính theo ngày. Sức chứa dùng cho phân bổ cư trú và việc làm cùng số người thực tế trong lịch. Điều phối hàng chờ thời gian thực ở mọi cửa công cộng và nội thất đầy đủ cho mọi công trình vẫn đang mở.
- Chuyển tuyến khi có sự cố áp dụng cho hành trình cư dân tương ứng. Bus giữ mạng lưới cố định, dùng thời gian đến/chờ/chuyển tuyến và tìm chuyến thay thế nếu lỡ. Điều phối giao thông trên toàn mạng theo mật độ từng làn vẫn đang mở.
- Điều kiện tiếp ứng thực hiện theo quy tắc của game. Hệ thống tiến hành theo lượt điều xe PCCC hiện có. Thử nghiệm iPhone vật lý và nghiệm thu URL Vercel cần đo riêng.

## Mốc tiếp theo

Đề xuất bản bổ sung **V3.23.1** để nghiệm thu và ổn định tích hợp trước **V4.0.0 — Realistic Life Simulation**. Kịch bản ưu tiên gồm giờ cao điểm kết hợp mưa và sự cố, giữ liên tục khi tải save giữa hành trình, đo tốc độ khung hình trên PC/iPhone và làm rõ trạng thái chuyến đi trong giao diện.
