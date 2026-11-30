# Nghiệm thu trên thiết bị thật — chưa thực hiện trong môi trường QA này

Các ảnh viewport390×844 và Chromium SwiftShader chỉ kiểm tra trình duyệt/layout. Không thay iPhone/Android/GPU PC thật, nhiệt/pin hoặc xác nhận nghe âm thanh.

1. Export bản lưu hiện tại, giữ file dự phòng; cài/build đúng source ZIP bàn giao. Ghi thiết bị, OS, browser/PWA, pin đầu phiên, độ sáng, độ phân giải, profile24/30/45, population/seed/save, thời tiết và đồng hồ game.
2. Mở Kinh tế → Ngân sách & vận tải → Bắt đầu đo phiên chơi. Đóng modal và chơi thực. Recorder chỉ đếm frame đang active; pause/background không tăng activeDurationMs.
3. Lần lượt thử ga đông/tàu đến, NPC lên xuống, M1/M2 chuyển tuyến, xe dưới cầu, kho/cảng/sân bay, cửa hàng và xe tải. Lặp zoom gần→overview→gần, pan nhanh, đổi tầng, follow tàu/xe. Ghi lỗi và game minute tái hiện.
4. Bật âm sau thao tác người dùng; nghe tàu chạy/chờ, cửa, ga/hầm, mute/unmute, background/resume. Chỉ nhấn “Tôi đã nghe được âm thanh game” sau khi thực sự nghe; nút không tự kiểm tra chất lượng hoặc đúng mọi nguồn âm.
5. Đủ tối thiểu60phút chơi active, trở lại tab Ngân sách → Dừng và xem số liệu → Xuất kết quả thiết bị JSON. Kiểm tra active60MinutesComplete. Ghi pin cuối phiên và nhiệt bằng phép đo thật nếu có; không quy đổi CPU Node thành nhiệt/pin.
6. Xuất thêm chẩn đoán kinh tế và save trước/sau. Đối chiếu issues[], tiền, hàng, timer Metro, manifest, jobs, reservations, save/load. Ghi phần FAIL/PARTIAL và reproduction; không chỉ nhìn FPS tức thời.

Nhiệt/pin/GPU timing trong JSON lànull vì không có API đáng tin cậy. Frame time là khoảng thời gian frame trình duyệt, không phải GPU timer. P95/p99 >1000ms bị dồn bin1000; interruption >2000ms ghi riêng. Bản ghi tối đa400sample và1001histogram bins, không tăng vô hạn.
