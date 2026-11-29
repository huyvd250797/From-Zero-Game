# Tái lập browser QA

Dùng Node22+ có WebSocket và Chrome/Chromium. Chỉ dùng browser profile tạm; UI smoke tạo đời QA mới, không chạy trong profile có save đang chơi.

1. `npm ci && npm run build` trong thư mục source.
2. Chạy `npm run preview` (cổng in ra bởi server; đặt PORT=5470 nếu muốn khớp ví dụ).
3. Mở Chrome riêng với `--remote-debugging-port=9492 --user-data-dir=<thư-mục-tạm> about:blank`. Để mô phỏng môi trường đo đã dùng, thêm `--headless --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`; không coi đây là nghiệm thu GPU/mobile thật.
4. Ở terminal khác, từ source root: `node --input-type=module - http://127.0.0.1:5470 dist 9492 < docs/qa/BROWSER-RUNTIME-470.txt`.
5. Thay file cuối bằng BROWSER-UI-470.txt hoặc BROWSER-BENCHMARK-470.txt để kiểm tra UI/zoom. Mỗi lượt dùng tab/profile mới. Script lấy tab page đầu từ CDP.

Benchmark dùng nhánh atlas/culling như main.js,45frame/zoom,bỏ15frame đầu. Dữ liệu là wall time render + gl.finish, không phải GPU timer hay FPS thiết bị. Baseline/candidate phải dùng cùng cảnh/seed/resolution/profile; CPU contention vẫn có thể ảnh hưởng. Các fixture không mô phỏng toàn thành phố60phút.
