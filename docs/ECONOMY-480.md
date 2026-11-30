# From Zero V4.8.0 — Real Economy & Supply Chain

Tài liệu hiện hành cho lần bổ sung chín nhóm Boss đã chốt ngày 30/11/2026. QA cuối và giới hạn: `docs/qa/v480-scope/results.json`, `RELEASE-V4.8.0.md`. Các thư mục v480/v480-continuation/v480-finish là lịch sử, không thay bằng chứng snapshot này.

## Baseline và nguồn chuẩn

Tiếp tục ZIP V4.8.0 đã bàn giao SHA-256 `11074ab0f88c044450b3e3c1c9b0c46392bd462a881410490427fa133feb38d0` (873 file, 13.999.293 byte). Không rollback về đặc tả V4.7.0. Three.js 0.180.0, Node>=20, PWA/Vercel/top-down, map và canonical Master Data giữ nguyên. Một world clock, một renderer, một maritime/fleet registry, một ledger. Quy tắc Metro strict >60% NPC ONBOARD/số ghế hoặc >=20 phút game vẫn qua interlock cửa/block.

`economic-ledger.js` giữ VND nguyên an toàn, payer/payee, stream/sequence idempotency, watermark/checkpoint; tổng tiền = opening + nguồn khai báo - sink khai báo. Giữ 256 journal entries gần nhất, không phải archive đầy đủ từng giao dịch cả năm. PLAYER/PLAYER_ACCOUNT/company/population là proxy vào số dư cũ, không nhân bản tài khoản. Legacy boundary còn được gắn nhãn rõ.

## Cân bằng, cung ứng và lao động

- `economy-continuity.js`: CITY cho vốn lưu động một lần bằng chuyển khoản, không mint tiền, không xóa nợ lương. Retail 5 triệu₫, dự trữ 500.000₫; FARM/FACTORY 15 triệu₫, dự trữ 2 triệu₫. Hoàn 5% tiền vượt dự trữ và các cam kết mua hàng mỗi ngày. Buffer hoàn nợ không được trừ khỏi tiền có thể trả lương; chỉ giữ tiền đã cam kết cho đơn hàng. Đơn chưa tất toán và phí vận chuyển được giữ trong dự tính thanh khoản trước trả lương/hoàn nợ.
- Lao động chọn chỗ làm đủ ít nhất7ngày lương sau cam kết mua hàng, ca không chồng; đổi việc của phụ huynh tái tính đường đón con và giữ giờ hẹn tại trường; văn phòng tối đa96 chỗ theo diện tích/số tầng, giả định gameplay6m²/chỗ. Regional dùng các văn phòng hiện hữu; không tạo công trình để trả lương. Dịch vụ văn phòng có hợp đồng đặt trước, chỉ ghi thu theo phút làm được quan sát, giá lương/phút×1,5, thuế dịch vụ20%. Thu ngoài bản đồ là nguồn công khai.
- Hỗ trợ thiết yếu CITY→sinh viên15.000₫/ngày, người thất nghiệp35.000₫/ngày. Trợ cấp thành phố50.000₫/cư dân/ngày là source gameplay đã có, không phụ thuộc thâm hụt. Không quảng cáo đây là mô hình kinh tế vĩ mô thực tế.
- Nguồn ngoài bản đồ hữu hạn mỗi ngày tại GATEWAY: fuel200.000mL, crude200L, resin64kg, seed32packs, case24; hàng dễ hỏng max(24,ceil(core/3)). Có giá và provenance; không tự nạp trực tiếp siêu thị/trạm xăng.
- Trạm nhiên liệu min40.000/target100.000mL; kho cảng/sân bay min10.000/target40.000mL. Xe đang thiếu nhiên liệu không giữ bến trống chặn chính xe tiếp tế. Phải đi tuyến về hợp lệ, giữ cargo/ID; không free fuel.

## Catalog, lô, sản xuất và doanh nghiệp người chơi

60SKU =54 trước đây +6 sản phẩm doanh nghiệp cũ được adapter giữ ID. Giá cơ sở canonical không sửa. Gạo250g/phần, các hàng cũ thường500g; EC_CASE20kg; fuel mL là quy đổi gameplay. FEFO, reservation, expiry sink, giá vốn theo lô và split bằng BigInt; tối đa1024lot,64order/batch history,16activeorder. Không xóa hàng tốt để ép giới hạn. Batch chỉ xuất khi đủ thời gian, input, nhân lực và sức chứa.

`economy-enterprise-stock.js` ánh xạ6 sản phẩm legacy vào lô. Tồn đầu kỳ cũ seed đúng một lần, khai báo origin. Mua thêm tạo purchase order/road shipment, chưa giao chưa có stock. Khách phải có NPC ID/tài khoản và quan sát tại địa điểm; công ty đang mở hoặc có nhân sự vận hành. Khách mua một lần theo lượt; B2B software dùng doanh nghiệp đủ vốn và nhân viên hiện hữu tại văn phòng, giới hạn kỳ. Không còn cộng doanh thu random trong nhánh realEconomy. Giá vốn/tồn tiền dùng cùng ledger/proxy. Chi phí nhân sự hợp đồng cũ vẫn là chi phí đối ứng CITY, chưa thay thành mô phỏng tuyển từng nhân viên cho mọi công ty người chơi. Đóng công ty cần hoàn hàng thực tế; đơn chưa bốc có thể hủy.

## Logistics, quyền đường và cứu hộ

Ba compact4×1,45, payload120kg, thuê3triệu₫/30ngày, giữ cùng maritime registry. Xe cảng gốc9,3×2,4 dùng cùng authority chuyển động/traffic/fuel cho chuyến legacy, không lập fleet thứ hai. Route lane offsets, clearance, signal và swept body giữ nguyên va chạm. Nhiên liệu compact300µL/worldunit có fractional remainder; thông số gameplay.

`economy-road-safety.js` topology4 gom các convex control volumes còn khoảng cách<17unit, đủ để đuôi semi thoát quyền A trước mũi xe yêu cầu B. Khoảng tiếp cận/giải phóng theo kích thước xe. Không giữ quyền đường kế tiếp suốt thời gian dỡ hàng. Save topology cũ tái dựng từ vị trí thật; các xe đã ở trong volume được ra khỏi volume đó, collision vẫn kiểm tra. Không dịch chuyển/xóa xe để sửa deadlock. Xe rỗng đang rời bến sau transload có quyền thoát qua volume của chính xe nhận hàng trong cùng nhiệm vụ; vẫn kiểm tra body collision, không mở quyền cho xe khác. Bến bốc dỡ có owner trước xuất phát; xe phải rời bến sau giao.

`economy-road-assistance.js` dùng xe compact thực đang rảnh: đi tới xe hỏng, phục vụ10phút game, thanh toán dịch vụ20.000₫ CITY và nhiên liệu có đối ứng. Chuyển tải ở khoảng cách<=10unit, kiểm tra tải120kg, chuyển đúng lot/order/custody một lần, cập nhật vehicleId/bay owner. Xe gốc được phục hồi di chuyển rỗng trên tuyến hợp lệ để thoát bến rồi quay về; không teleport, không tắt collision. Chưa mô phỏng nghề sửa xe hoặc cẩu kéo chuyên nghiệp.

## Xuất nhập biển và hàng không

`economy-exports.js`: một export active/mode,64history; source hàng thật ở PORT_STORE/AIR_CARGO. Mua hàng từ supplier bằng đơn xe tải trước khi xuất. Load split/reserve lot sang `EXPORT_CUSTODY:containerId`, giữ origin/cost/orderId. Cảng dùng truck→yard slot đã giữ→crane→ship; sân bay dùng cart7phút→cargo aircraft, chờ handoff trước rời service. Payment WAREHOUSE←EXTERNAL chỉ sau phương tiện native đạt biên giao ngoài bản đồ; reload không thu lần hai. Hết hạn/cancel ghi sink và giá vốn, không bán hàng hỏng. Không tuyên bố mô phỏng thủ tục xuất nhập khẩu ngoài đời.

Luồng nhập fisheries/sea/air kế thừa: chỉ nhận sau dỡ ở kho thật, không reset container/ULD theo camera. Máy bay/ship/carrier native được kiểm thử vòng đời riêng, không suy từ test hàm settleExport.

## Toàn bộ cư dân và vị trí đến thực tế

Baseline800cư dân =432core +65canonical có tên +303regional. `economy-residents.js` nối tài khoản có tên trực tiếp population.cash; regional giữ tài khoản hiện hữu. Lương/mua/tiêu thụ/fare đi qua cùng ledger. Household là liên kết membership và tổng số dư, không tạo một ví thứ hai nhân tiền. Adult family children sử dụng số dư gia đình hiện có qua proxy, observed workplace mới phát sinh lương; không phân trẻ em vào việc người lớn. Nghề/chỗ làm/ID nhà/xe cũ giữ, assignment mới là extension.

`economy-presence.js` và WalkerRecovery giữ pending arrival khi actor bị cản; không snap vị trí vào nhà/văn phòng chỉ vì lịch logic đánh dấu inside. Payroll/checkout cần quan sát đến điểm đúng; offscreen vẫn đi theo route/thời gian có ID. Không coi unit test một walker là nghiệm thu mọi đường đi của toàn thành phố trên thiết bị thật. Main đưa snapshot recovered vào economic presence; Metro và connector vẫn do authority tương ứng sở hữu.

## Chi phí vận tải/ngân sách

`economy-transport-costs.js`: hóa đơn theo actual distance/active minutes, không theo render FPS; maintenance2₫/worldunit, điện Metro4₫/unit, staff50₫/active game minute, CITY→TRANSIT3triệu₫/ngày từ ngân sách hiện có. Số dư thiếu giữ invoice due, không âm; ledger/khách/giá được đối soát. Ship/plane mua nhiên liệu từ PORT_STORE/AIR_CARGO hoặc GATEWAY ngoài map,100mL/asset fuel unit là gameplay.

Vé bus/taxi/ferry/flight/Metro quan sát theo tripId/visit, dedup, không tính vé bán thành hành khách onboard. Hoàn vé trả từ TRANSIT, preflight không đủ tiền; không ghi INC_TEMP như nguồn mint mới. Shared operator TRANSIT thanh toán các dịch vụ vận hành; TRANSPORT_STAFF là tài khoản nhà cung cấp nhân lực, chưa phân bổ mọi khoản chi về từng hãng tư nhân hoặc từng tài xế thật. Xe cá nhân/EV kế thừa vật lý/chi phí cũ qua ledger boundary, chưa biến mọi lần đổ xăng NPC thành đơn tới một trạm địa phương.

## UI, đồ họa và performance

`economy-dashboard.js`:9tab, query/owner/SKU/status/period,25dòng/trang,366daily snapshots, chart tích lũy delivery và nợ lương; thiếu hai kỳ hiện chưa đủ dữ liệu. Inspector/export JSON cùng engine, không random metrics. `three-economy.js`:48crate+64crop+24handling instance, tối đa3 InstancedMesh bổ sung khi gần; đang dừng/không có batch/không có bốc dỡ không chạy hoạt ảnh giả. Giữ LOD/overview, không render chi tiết cả thế giới. Đồ họa còn procedural và aggregate, không phải bộ dây chuyền riêng cho mọi SKU.

`river-layout.js`: thay cấp phát mảng/object trong banks() bằng trường literal với công thức tương đương, golden4096tọa độ không đổi. CPU microbenchmark250.000query×5 trước/sau chỉ chứng minh giảm CPUquery, không phải FPSGPU/điện thoại.

`runtime-soak.js`: recorder cục bộ histogram1001bins và400samples, tách active/pause/wall; p50/p95/p99 từ frame thật, draw/triangles/cache/heap khi có API. Chỉ đánh dấu60phút khi activeMs>=3.600.000. Nhiệt/pin/GPU timing=N/A, nghe âm thanh chỉ do người dùng xác nhận, không suy đoán từ AudioContext. Hướng dẫn:DEVICE-QA.md.

## Save, QA và triển khai

Schema1 giữ extension tùy chọn; không SQL/migration bắt buộc, không xóa save. Proxy/map opening idempotent, validate IDs/block/slots/lots/exports/rescue/employment/household/elevator đang có. Save topology3 được tái dựng quyền đường4 từ vị trí thật. Sao lưu/export save trước thử, recovery startup giữ nguyên. Không lưu GPU/mesh/route cache render vào save.

Long-run ghi rõ phạm vi432core+65named+303regional+roadfreight; native rail/sea/air kiểm thử riêng. Test365ngày không đồng nghĩa phiên chơi60phút hoặc FPSthiết bị. Kết quả cuối trong results.json, raw logs và AC/IT. Build production chạy toàn regression/runtime/vendor/integrity, native-preview bổ sung. Không tự deploy. `npm ci` cần truy cập registry/cache hợp lệ; nếu thiếu ghi blocker, không đổi lockfile để né.
