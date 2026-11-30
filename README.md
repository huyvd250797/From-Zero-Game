# From Zero V4.9.1 — Tourism Operations & Economy Integration

Nâng cấp trực tiếp V4.9.0; sửa regression deploy và bổ sung startup/retry preflight, vận hành khách sạn bằng cư dân hiện hữu, giao hàng bằng xe tải và khách du lịch gắn chuyến vận tải. **PARTIAL — không phải production-ready.** Xem [báo cáo V4.9.1](docs/RELEASE-V4.9.1.md), [QA](docs/qa/v491/) và [release gate bắt buộc](docs/RELEASE-GATE.md).

Kiểm tra trước deploy: `npm ci`, `npm run test:preflight`, `npm run test:regression`, `npm run build`. Không thay production bằng Native Preview. Đọc dòng `[FAILED TEST]` / `[BUILD FAILED]` trong log nếu Vercel báo exit 1.

---

# From Zero V4.9.0 — Tourism, Resorts & Hospitality

Bản nâng cấp trực tiếp V4.8.1: 3 cơ sở, 28 phòng, đặt/nhận/trả phòng, tiền giữ chỗ, khách tham quan theo tuyến đi bộ khu vực và ngân sách NPC dùng chung. **PARTIAL — chưa nghiệm thu production/thiết bị thật.** Xem [báo cáo V4.9.0](docs/RELEASE-V4.9.0.md) và [QA](docs/qa/v490/).

---

# From Zero V4.8.0 — Real Economy & Supply Chain

Bổ sung chín nhóm đã chốt ngày30/11/2026 trên source V4.8.0 đã bàn giao; không rollback. **Chưa tự nghiệm thu stable hoặc FPS thiết bị thật.** Kết quả cuối: [báo cáo](docs/RELEASE-V4.8.0.md) và [QA JSON](docs/qa/v480-scope/results.json). Log v480/v480-continuation/v480-finish là lịch sử.

- Cân bằng thanh khoản/đơn nhiên liệu, tuyển việc có ngân sách, vốn lưu động hữu hạn; lương không bị giữ bởi buffer hoàn nợ.
- Xe cảng dùng traffic/fuel/collision chung; cứu hộ/chuyển tải bằng xe thật, hàng đúng ID, xe gốc và xe nhận quay về.
- Xuất biển/air cargo theo lot/order/container/ULD, chỉ ghi tiền khi native carrier đạt điểm giao ngoài bản đồ.
- 432core+65named+303regional cư dân cùng ledger; nhóm hộ là membership, không nhân bản ví. Quan sát đến cửa trước lương/checkout.
- Doanh nghiệp người chơi mua hàng bằng đơn xe tải, bán từ lot cho khách có tài khoản; không macro random sales trong realEconomy.
- Phí/vé/hoàn tiền và chi vận hành có đối ứng; shared operator/staff contracts được ghi rõ trong [kiến trúc](docs/ECONOMY-480.md).
- 9tab kinh tế, bộ lọc, phân trang, biểu đồ dữ liệu thật và hoạt ảnh aggregate từ batch/loading. Bộ đo phiên chơi thực trên thiết bị trong tab Ngân sách & vận tải.

Giữ Three.js0.180.0, top-down PC/Mobile, PWA, Vercel, map và tối ưu overview; Metro strict >60% NPC ONBOARD/số ghế hoặc>=20phút game kèm cửa/block safety; xe đỗ tắt đèn và công trình tương tác Bờ Đông kế thừa.

## Chạy local / production

Node>=20 theo package, khuyến nghị Node22 khi triển khai. QA dùng Node24.22.3, dependency/lockfile giữ nguyên.

```sh
npm ci
npm run dev
npm run build
npm run verify:release
npm run smoke:http
```

Build thật chạy full regression, Three runtime, vendor graph và SHA. Native preview là bổ sung. Vercel build `npm run build`, output `dist`, không cần backend/secret mới, không tự deploy. Không dùng log build cũ cho snapshot mới.

## Save và nghiệm thu

Schema1, extension optional; không SQL/file migration bắt buộc. Export save trước thử, không reset cuộc đời hoặc tài sản. Tài khoản và lot seed/mapping một lần; quyền đường topology3 được tái dựng4 từ vị trí thật. Bản lưu gameplay thực tế riêng của Boss chưa được cung cấp để kiểm tra toàn bộ.

[72AC/34IT](docs/qa/V4.8.0-AC-IT.md), [roadmap đủ20mốc](ROADMAP.md), [quy trình thiết bị thật](docs/qa/v480-scope/DEVICE-QA.md). Không đồng nhất long-run logic với phiên chơi60phút hoặc iPhone/Android/nhiệt/pin/nghe âm thanh. P1 nâng cao không triển khai trong lần bổ sung này.
