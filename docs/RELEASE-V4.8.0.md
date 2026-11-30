# From Zero V4.8.0 — Real Economy & Supply Chain

Bổ sung đúng chín nhóm Boss chốt ngày30/11/2026. **Source đã sửa thực tế; trạng thái nghiệm thu phân biệt theo phạm vi. Không tự công nhận stable, đạt FPS hoặc nghiệm thu thay Boss.** Tên bộ source: `FromZero-V4.8.0-Real-Economy-and-Supply-Chain.zip`.

## 1. Tổng quan và KPI

| Nhóm đã chốt | Kết quả triển khai / giới hạn nghiệm thu |
|---|---|
| Cân bằng kinh tế dài hạn | Sửa vòng kẹt bến nhiên liệu/giao lộ; nguồn tiếp tế hữu hạn trả tiền; bảo vệ tiền đơn hàng, buffer không chặn lương; chỗ làm đủ7ngày lương, giữ lịch đón con khi chuyển việc. Kết quả dài hạn ở mục12. |
| Logistics và cứu hộ | Xe cảng dùng chung route/collision/signal/fuel; cứu hộ và chuyển tải bằng xe có ID thật; regression kiểm tra cargo giao xong và hai xe quay depot. Mô hình sửa chữa gameplay, chưa có nghề cẩu kéo chuyên sâu. |
| Xuất nhập khẩu | Sea truck→yard→crane→ship→offmap và air cart→aircraft→offworld; lot/order/container/ULD liên kết, nhận tiền một lần sau giao. Native lifecycle integration được chạy. |
| Tài chính toàn bộ dân cư | 432core+65named+303regional vào cùng ledger, household là membership; proxy family không nhân ví. Không tự tăng dân số làm đẹp nhu cầu. |
| NPC đến nơi thực tế | Walker giữ pending arrival, lương/mua cần quan sát đúng cửa; timed journey offscreen giữ ID. Đã test logic; chưa nghiệm thu mọi tuyến vật lý trên điện thoại thật. |
| Doanh nghiệp người chơi | 6 sản phẩm nối lot/đơn vận tải/khách có tài khoản/P&L; bỏ random sales trong realEconomy. Staffing cũ vẫn là hợp đồng dịch vụ có đối ứng, chưa mô phỏng tuyển từng nhân viên. |
| Chi phí vận tải và ngân sách | Common fare/refund/operator invoices, distance/active minute, fuel sea/air/truck và CITY appropriation. TRANSIT/staff clearing là mô hình chung; chưa kế toán riêng mọi hãng/tài xế hoặc toàn bộ trạm sạc NPC. |
| UI và đồ họa kinh tế | 9tab, bộ lọc/phân trang/biểu đồ366ngày, inspectorJSON; batch/loading/crop/crate instance từ state. Chưa bộ model/animation công nghiệp riêng cho mọi SKU. |
| Nghiệm thu thực tế | Production/unit/Three/HTTP/browser được ghi mục12. **iPhone/Android, GPU PC thật, nhiệt/pin, nghe âm và60phút chơi active: NOT RUN.** Có recorder và hướng dẫn để đo, không giả kết quả. |

Không mở rộng P1 hoặc V4.9.0. Các khả năng kế thừa không được tự đổi thành đã nghiệm thu toàn bộ.

## 2. Baseline và audit

Nguồn là snapshot V4.8.0 đã bàn giao SHA-256 `11074ab0f88c044450b3e3c1c9b0c46392bd462a881410490427fa133feb38d0`,873file/13.999.293byte. Không rollback về roadmap V4.7.0. Đọc package/lock, clock, ledger/lots/orders, carrier authority, rail dispatch, NPC schedules/presence, renderer, save/recovery và gates. Baseline có các module nhưng long-run trước đó dừng tiếp tế,48.302.939₫nợ lương và195core thất nghiệp ở ngày365; build PASS của baseline không chứng minh kinh tế ổn định.

Node>=20 theo package, QA Node24.22.3, khuyến nghị deploy22; Three0.180.0 pin giữ. Không thêm dependency/backend, không đổi canonical Master Data, Vercel/PWA/map/top-down. Lần `npm ci --offline` exit1 ENOTCACHED vì tarball Three không có trong cache registry; build dùng dependency0.180.0 đã có, kiểm module/vendor/SHA thật. Cài sạch từ registry vẫn cần xác minh ở môi trường có quyền mạng thích hợp.

Bảng có/thiếu/hỏng và cầu nối: `qa/v480-scope/baseline-audit.md`.

## 3. Kiến trúc và thay đổi source

Nguồn chuẩn vẫn là realEconomy + economic-ledger, maritime fleet, schedule/registry dân cư. Module mở rộng continuity, exports, residents/family-work/regional-labor, presence, enterprise-stock, transport-costs, dashboard và runtime-soak. Main chỉ quan sát/render/UI, không tạo engine hay ví thứ hai. Danh sách chính xác và SHA từng file thay đổi so baseline: `qa/v480-scope/source-changes.json`; snapshot source/tests/scripts: `runtime-freeze.json`.

Lỗi phát hiện khi nghiệm thu được sửa từ trace: convex control volumes gần nhau giữ quyền lẫn nhau; nhiệm vụ transload giữ bay và lock chéo; khoản buffer trả nợ chặn payroll; phụ huynh bị giữ việc thiếu vốn. Không tắt collision/assertion hoặc tạo khách/hàng/tiền để ép PASS.

## 4. Tiền, thanh khoản và cân bằng

Giao dịch nội bộ có payer/payee, VND integer, idempotency. CITY cho retail5triệu/industrial15triệu vốn lưu động hữu hạn một lần; hoàn5% surplus/ngày, principal/repaid ghi rõ. Cam kết mua hàng được giữ trước lương; dự trữ hoàn nợ không được giữ lại thay lương. Không xóa công nợ cũ hoặc mint tiền bù thiếu.

Nguồn dịch vụ văn phòng ngoài bản đồ là hợp đồng đặt trước và phút làm quan sát, không thu nhập random khi đứng ngoài nhà. Nguồn public grant50k/core/ngày là chính sách gameplay đã khai báo, không phụ thuộc thâm hụt. Không mô tả đây là mô hình kinh tế Việt Nam. Các account nguồn/sink và tổng đối soát được xuất QA.

## 5. Hàng hóa, sản xuất và doanh nghiệp

60SKU, FEFO, batch/BOM, cost basis, expiry/split/reservation; không đổi ID canonical. Doanh nghiệp mua nguyên liệu/stock tạo đơn, xe phải giao mới có hàng. Khách mua có ID/số dư, quan sát tại địa điểm, giảm lot và tiền đúng một lần; softwareB2B dùng khách doanh nghiệp hợp lệ. Macro/random sales bị bỏ trong nhánh kinh tế mới. Giữ chi phí hợp đồng nhân sự cũ có đối ứng; không nhận là đã xây thị trường quản trị nhân sự chuyên sâu.

## 6. Logistics, nhiên liệu và cứu hộ

Trạm trống được giải phóng bay; xe thiếu fuel tại depot không chặn xe tiếp tế. GATEWAY có năng lực hữu hạn hàng ngày, đơn phải trả tiền và đi thật. Xe cảng cũ chuyển qua cùng road safety/fuel authority. Ba compact thuê có registry/ID/120kg, không clone fleet. Chuyển tải chuyển đúng lot/order/vehicle và custody một lần ở khoảng cách<=10unit; dịch vụ20k₫, phục vụ10phút game, xe gốc rỗng thoát bến và quay depot.

Junction topology4 bảo vệ thân xe bằng convex volumes, khoảng hở17unit giữa nhóm quyền theo bán kính tiếp cận/đuôi semi. Reload quyền cũ từ vị trí thật; quyền rời bến của xe rỗng chỉ thuộc nhiệm vụ transload đó, vẫn collision. Không teleport/clear fleet.

## 7. Xuất nhập khẩu biển và hàng không

Một outbound active/mode,64history. Lô tới PORT_STORE/AIR_CARGO bằng shipment thật, reserve/split khi load. Sea giữ yard slot trước rời kho; cẩu đưa đúng container lên đúng ship. Air cargo cart bàn giao ULD trước aircraft rời service; không dùng import cart đồng thời. Chỉ boundary delivery mới ghi doanh thu EXTERNAL→WAREHOUSE; reload không ghi trùng, hàng hết hạn có sink/cost. `export-lifecycle-480.test.mjs` chạy native carrier, không chỉ gọi hàm settle.

## 8. NPC, hộ và điểm đến

800ID cư dân hiện hữu, số dư canonical đọc population.cash; regional/core giữ số dư cũ. Household tổng hợp membership, không tự tạo ví cộng tiền. Gia đình trưởng thành chỉ có công nếu timed work journey quan sát. Những liên kết mới không xóa tài sản/nhà/xe.

WalkerRecovery giữ vị trí thật khi bị cản, không snap theo inside flag; kinh tế đợi arrival. Phụ huynh chuyển chỗ làm tái tính đường đi bộ đến trường và giờ rời việc, vẫn giữ điểm/giờ đón con. Không tuyên bố mọi tuyến gần camera đã nghiệm thu trên mọi thiết bị.

## 9. Giao thông, Metro và ngân sách

Giữ >60% NPC ONBOARD/số ghế hoặc>=20phút game cho M1/M2, kèm validtrip/cửa/block. Player/waiting/ticket không được tính ngưỡng. Movement clock tách game clock. Full regression có boundary60/61,19/20, interlock/timer/manifest.

Operating invoice theo distance/active game minute, không theo frame. Bảo dưỡng2₫/unit, điệnMetro4₫/unit, staff50₫/phút; CITY→TRANSIT3triệu₫/ngày. Vé bus/taxi/ferry/flight ghi theo observed visit; refund lấy tiền operator, không ghi nguồn INC_TEMP mới. Shared staff/operator account là abstraction còn lại, không nhận mọi nhân viên được chia lương riêng hay mọi fuel/EV đã thành kho địa phương.

## 10. UI/UX, đồ họa và audio

9tab, filtersquery/owner/SKU/status/period,25dòng/trang, dailycharts từ snapshot thật, N/A nếu thiếu dữ liệu. Kinh tế không refresh toàn modal mỗi frame. Near chỉ thêm tối đa3InstancedMesh:48crate+64crop+24handling; animation theo batch/loading thật; overview ẩn chi tiết. Bộ cấu kiện procedural/aggregate, không photorealistic hoặc asset thương mại mới.

Ảnh app thật: `qa/v480-scope/economy-desktop.png`, `economy-mobile.png`, `freight-loaded-night.png`, `freight-parked-night.png`. Freight image là fixture từ hai đơn chạy bằng engine, chưa tích hợp toàn population trong cảnh render riêng đó. Catalog professional vehicles có9slot,0model installed; fallback procedural baseline giữ nguyên và được kiểm integrity, không claim asset chuyên nghiệp mới.

UI desktop1100×760/mobileviewport390×844 kiểm overflow/errors trong browser log. Ảnh là render app thật. Audio và asset/license kế thừa; không báo đã nghe nếu chỉ có context/runtime. Device recorder cho xác nhận nghe thủ công.

## 11. Hiệu năng và bản lưu

Giữ cache/LOD/overview/một WebGL context. River banks() bỏ cấp phát nóng,4096tọa độ golden giữ checksum; microbenchmark250kquery×5 trước99,449ms→sau10,803ms median. Đây là CPUquery, không phải FPS GPU/mobile. Browser near/far có môi trường SwiftShader và rawmetrics, không xác nhận target24/30/45/60.

Cảnh benchmark432core registered/179render candidates/8trains,1100×760/quality2: lượt near cuối trên SwiftShader329drawcalls/54.445triangle/35geometry/22texture;wall render+gl.finish p50=269,8ms/p95=754,5ms. Overview hai lượt0detailedGLdrawcalls nhưng Canvas2D vẫn có chi phí. Đây là near frame time cao trên GPU phần mềm; không che số hoặc suy ra đạt FPS mục tiêu. Cùng nominal config nhưng CPU contention/asset-build completion khác baseline, không claim tỷ lệ tăng FPS. P99/input latency/nhiệt/pin=N/A trong bài ngắn này.

Schema1, optional fields; mapping tiền/lô một lần, IDs/đơn/tàu/cargo/manifest/công nợ giữ. Không SQL/migration bắt buộc. Startup retry không xóa dữ liệu; validate extension và save các giai đoạn trong regression. Export save trước thử; chưa có bản lưu gameplay riêng của Boss để nghiệm thu toàn bộ. Không lưu mesh/GPU handles.

## 12. QA cuối và bằng chứng

| Gate | Kết quả snapshot cuối |
|---|---|
| Full unit regression |1155PASS /0FAIL /0SKIP;169245.298ms;exit0|
| Three.js runtime thật |30PASS /0FAIL /0SKIP;4789.613ms;exit0|
| Production build |PASS;294asset/17vendor;exit0|
| Release SHA/HTTP |PASS294resource;exit0|
| Native preview |PASS277asset;exit0;chỉ bổ sung|
| Chromium production UI/freight/offline |PASSdesktop/mobileviewport; không có runtime/shader exception trong script; software renderer|
| Survivor balance/long-term scripts |PASS30ngày×3độkhó và1825ngày người chơi; không phải365ngày economy|
| Economy1/7/30/365ngày |PASS invariants/save/bounds/road liveness trong scope800cư dân+roadfreight; native modes kiểm riêng;exit0|
| npm ci clean |BLOCKED;offlineENOTCACHED;exit1;dependency cached đúng pin được dùng|
| Thiết bị thật/audio nghe/nhiệt/pin/60phút |NOT RUN|

Ngày365: 2048đơn đã giao, nợ lương core0₫, nhóm khác0₫, thất nghiệp core0;402lot/64order-history/256journal-entry;savevalid=True. Tổng tiền cuối68,318,165,560 = opening11,052,680,000 + nguồn57,265,485,560 - sink0;issues=[]. Vốn CITY cho vay còn26,360,210₫, không xóa công nợ để ép xanh. Save-store roundtrip thực tế tại ngày365:1.198.977byte/giới hạn2.000.000byte, ghi/đọc lại hai lần giữ ID/tiền/job/cargo. Thời gian wall của toàn kịch bản1763.737s có bao gồm tranh chấp CPU, không phải GPU/FPS.


`results.json` và raw logs là nguồn số liệu cuối. Test từng AC/IT phân biệt PASS/FAIL/PARTIAL/NOT RUN, không lấy unit thay thiết bị thật. Historical failed runs giữ nhãn diagnostic/superseded; không cộng pass của nhiều lần chạy.

## 13. Giới hạn và việc chưa xác minh

Chưa đánh giá công suất/lợi nhuận sản xuất nội địa trong một bài365ngày đồng thời chạy mọi native rail/sea/air/city engine. Bài economy/road và native lifecycle riêng không thay phép nghiệm thu đó. Thiết bị thật, nhiệt/pin, nghe âm và60phút gameplay active chưa làm được tại đây. Có `DEVICE-QA.md` và recorder, không dùng Node hay viewport giả làm bằng chứng thiết bị. Kế toán từng hãng/từng nhân viên thuê, mọi EV/trạm xăng riêng và model/animation chuyên biệt toàn ngành còn là abstraction đã nêu. Journey/chuyển tuyến legacy nhiều mode giữ trạng thái PARTIAL theo baseline, không tự công nhận toàn P0 vì phần kinh tế mới đã có source.

## 14. Package và triển khai

Full source ZIP đúng tên, không node_modules/dist/cache/secret; runtime assets/license/deploy config giữ. CRC/unzip/count/bytes/SHA ghi manifest riêng để tránh tự tham chiếu hash. Không tự deploy. Sau tải: sao lưu save, giải nén, Node22, npm ci, npm run build, verify:release, smoke:http. Vercel outputdist và buildnpm run build. Nếu install/build lỗi đọc log/exitcode; không thay production bằng native preview.

## 15. Roadmap đầy đủ và tiến độ

Trạng thái theo source và phạm vi kiểm tra; không tự nghiệm thu thay người dùng. Giữ riêng các hotfix trong lịch sử baseline.

| Milestone | Phiên bản | Tên | Trạng thái |
|---|---|---|---|
| M7 — World Expansion & Transportation | V4.1.0 | Massive World Expansion | Kế thừa source; chưa nghiệm thu lại đầy đủ |
| M7 — World Expansion & Transportation | V4.2.0 | Ocean & Coastal Life | Kế thừa source; chưa nghiệm thu lại đầy đủ |
| M7 — World Expansion & Transportation | V4.3.0 | Seaport & Maritime Logistics | Kế thừa source; chưa nghiệm thu lại đầy đủ |
| M7 — World Expansion & Transportation | V4.4.0 | International Airport & Aviation | Kế thừa source; chưa nghiệm thu lại đầy đủ |
| M8 — Advanced Mass Transit & Economy | V4.5.0 | Elevated Metro System | PARTIAL trong baseline; bảo toàn, không xác nhận đã nghiệm thu |
| M8 — Advanced Mass Transit & Economy | V4.6.0 | Underground Metro & Multilevel World | PARTIAL trong baseline; bảo toàn, không xác nhận đã nghiệm thu |
| M8 — Advanced Mass Transit & Economy | V4.7.0 | Unified Public Transportation | PARTIAL trong baseline; bảo toàn, không xác nhận đã nghiệm thu |
| M8 — Advanced Mass Transit & Economy | V4.8.0 | Real Economy & Supply Chain | PARTIAL — bản hiện tại, chưa đủ P0 |
| M9 — Entertainment & Social Life | V4.9.0 | Tourism, Resorts & Hospitality | Chưa triển khai |
| M9 — Entertainment & Social Life | V4.10.0 | Shopping, Food & Lifestyle | Chưa triển khai |
| M9 — Entertainment & Social Life | V4.11.0 | Sports & Entertainment | Chưa triển khai |
| M9 — Entertainment & Social Life | V4.12.0 | Nightlife & Adult Social Relationships | Chưa triển khai |
| M10 — Social Consequences & Health Simulation | V4.13.0 | Social Risks, Crime & Addiction | Chưa triển khai |
| M10 — Social Consequences & Health Simulation | V4.14.0 | Advanced Healthcare & Disease Simulation | Chưa triển khai |
| M10 — Social Consequences & Health Simulation | V4.15.0 | Family, Childhood & Aging | Chưa triển khai |
| M10 — Social Consequences & Health Simulation | V4.16.0 | Career, Business & Financial Life | Chưa triển khai |
| M11 — Living World & Official Release | V4.17.0 | Real Estate & Smart Housing | Chưa triển khai |
| M11 — Living World & Official Release | V4.18.0 | Urban Infrastructure & Public Utilities | Chưa triển khai |
| M11 — Living World & Official Release | V4.19.0 | Dynamic Nature, Weather & World Events | Chưa triển khai |
| M11 — Living World & Official Release | V5.0.0 | Open World Life Simulation | Chưa triển khai |

Hotfix V4.4.1 — Camera & World Rendering Performance giữ riêng, không tăng mẫu số20; chưa nghiệm thu lại đầy đủ thiết bị.

V4.8.0 ở vị trí 8/20, còn 12 mốc sau mốc mục tiêu. **40% chỉ đúng nếu cả tám mốc đã nghiệm thu; chưa có căn cứ ghi tiến độ hoàn thành là40% hoặc M8 hoàn tất4/4.**

V4.9.0 mở đầu M9: cơ sở lưu trú, phòng/đặt phòng/check-in/out, sức chứa, dịch vụ và khách du lịch đi bằng giao thông thật. Cần hoàn tất các blocker kinh tế P0 của V4.8 trước khi coi nền tảng cung ứng/lương/chi tiêu đã đủ để triển khai du lịch. Không lấn scope V4.9 vào source hiện tại.


## 16. Phiên bản kế tiếp

V4.9.0 — Tourism, Resorts & Hospitality mở đầuM9: phòng/đặt phòng/check-in/out, sức chứa, dịch vụ lưu trú, khách đến bằng giao thông thật và chi tiêu qua ledger/stock/labor V4.8.0. Không triển khai resort sâu trong lần bổ sung này. Các P0/thiết bị còn thiếu không được che bằng featureP1 hoặc tự tăng version.
