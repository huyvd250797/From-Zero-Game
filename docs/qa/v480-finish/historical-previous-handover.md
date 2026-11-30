# From Zero V4.8.0 — Real Economy & Supply Chain

Báo cáo tiếp tục xây dựng ngày30/11/2026. **Source đã bổ sung thực tế; production PASS. Toàn bộ đặc tả vẫn PARTIAL, chưa đủ nghiệm thu stable.** Không nâng version để che thiếu scope, không tự nghiệm thu thay Boss. ZIP mới là full source, không phải diff. Không tự push/deploy.

## 1. Tổng quan và KPI

Nền nâng cấp là ZIP V4.8.0 người dùng vừa gửi, không rollback về V4.7.0. Lần này bổ sung fisheries/nhà hàng/sea-air handoff,432ví cư dân hiện hữu, workforce/payroll, accounting/CPI/banking, partial logistics và3căn hộ có thuê–nội thất. 11module source mới, 18module sửa, 223file src giữ nguyên so với ZIP nhận. Danh sách chính xác:source-changes.json.

| Hạng mục | Trạng thái | Bằng chứng |
|---|---|---|
| Core ledger/lots/BOM/checkout/partial shipment | Hoàn thành phần lõi đã kiểm thử | economy/accounting/recovery suites |
| Cá cập bến, container/air-cargo intake | Hoàn thành luồng intake; outbound còn thiếu | fisheries + freight-handoff tests |
| NPC retail/payroll/workforce | Hoàn thành một phần |432core IDs; canonical/vùng và physical recovery chưa thống nhất hết |
| Ngân hàng/P&L/CPI | Đã bổ sung và kiểm thử phần mô tả | paired custody, loan reserve, cost basis, full periods |
| Bờ Đông | Đã bổ sung |12bãi mới,6công trình dịch vụ,3rental properties |
| Long-run | Invariants qua; cân bằng chưa đạt |365ngày vẫn có313employment holds |
| Render / device | Browser scenes qua; thiết bị thật chưa thử | SwiftShader/PC và mobile viewport |

## 2. Baseline và audit

ZIP đầu vào SHA-256:e0645ab4649eba5b89e135cbf65a9ad3d74540048741571c8d865f42fe592ca8. Chính bản này đã ghi PARTIAL. Không lấy các tài liệu roadmap làm bằng chứng baseline đầy đủ. Giữ Three.js0.180.0, schema1, PWA/Vercel, camera top-down và layout9. Master Data canonical không sửa; Properties export vẫn11bản ghi canonical,3căn hộ nằm extension allHomes.

| Nhóm | Có khi nhận | Xử lý lần này / còn thiếu |
|---|---|---|
| Ledger/lots/BOM/truck/retail | Có lõi partial | Thêm cost basis, partial/return, registry bridges |
| Fisheries/sea-air cargo | Logic riêng | Bridge intake giữ ID; outbound mới chưa đầy đủ |
| NPC shopping/workforce | Chưa nối432core | Nối tiền/tồn/ca theo itinerary; recovery near còn chênh logical |
| Bank/company player | Thay tiền trực tiếp ở vài đường | Paired/proxy custody/repay/bankruptcy; company stock còn legacy |
| Hạ tầng logistics | Một truck cảng | Tái sử dụng cùng ID; thiếu full traffic/rescue fleet |
| Apartment extension | Chỉ sảnh | Thuê tháng/interior/home storage/family anchor |

## 3. Kiến trúc và source

Dùng authority s.realEconomy cho hàng/đơn/tài khoản mới; player cash/account và company cash cũ qua adapter/proxy. Một game clock; tick economy theo phút, không từ render callback. Renderer chỉ đọc snapshot.

Module mới: economy-owned-business.js, district-homes.js, economy-fisheries.js, economy-events.js, economy-freight-handoff.js, economy-restaurants.js, economy-banking.js, economic-indicators.js, three-economy.js, economy-citizens.js, economic-accounting.js. Các module cũ sửa được liệt kê trong source-changes.json; không tạo NPC/ledger/clock thứ hai cho các actor đã nối. Tài liệu cấu hình sâu:docs/ECONOMY-480.md.

## 4. Tiền, chủ thể và ngân hàng

VND nguyên; payer/payee, category, simulation timestamp, idempotency stream/sequence. Đối soát tổng hệ thống đang nằm trong scope ledger, không giả vờ đã bao mọi ví legacy. PLAYER_ACCOUNT và BANK custody không đếm principal hai lần. Loan không dùng reserve deposits làm free lending cash. Tiền gửi/lãi/cho vay/trả nợ/thanh lý giữ paired entry trên draft. Provider interest từ EXTERNAL, nguồn ngoài khai báo khi cần; không gọi là ngân hàng thương mại thực tế.

Mở đầu test city:9,015,180,000₫, opening source ghi một lần:862,820,000₫, sink:0₫, cuối:9,878,000,000₫. Nguồn862.820.000₫ là seed ví432core/doanh nghiệp mới, không phải doanh thu. Không bù deficit âm thầm để ép đối soát. Lịch sử256dòng + checkpoint tổng; chưa archive toàn journal365ngày.

## 5. Hàng hóa và sản xuất

54SKU,5công thức lõi; định lượng gameplay tách canonical ID. FEFO, expiry, owner/location/reservation, vật lý–khả dụng tách biệt. BOM tiêu hao input lúc bắt đầu; output sau đủ thời gian và chỗ. Có input provenance, batchId, COGS và hao hụt. Factory cần4worker, farm2worker; thực tế ít người giảm tiến độ, fire giữ, storm giảm farm rate. Không nhân sản lượng khi camera thay đổi.

Cá vẫn trên tàu tới khi dỡ được; old unsold map một lần. Nhà hàng nhận tiền ứng trước, tiêu hao đúng input, chế biến, nhận món/hoàn tiền hết hạn đúng một lần. Chưa hoàn tất NPC restaurant meal orders sâu hoặc cold chain nâng cao.

## 6. Đơn hàng, vận tải và ngoại thương

TRUCK_AL_01 dùng chung cảng, pickup→loading3phút→in_transit→unloading3phút→settled→return. Partial2/5rồi3/5 chỉ trả phần đã nhận. Hủy loaded có return-cargo thật, reload giữ lô. Preflight nhiên liệu dựa route; fuel từ tồn và tiền thật. Export road chỉ ghi khi nhận tại gateway, có goods sink/event.

Sea container và air ULD có economyLotId, EC_CASE20kg/unit, mua24k/unit từEXTERNAL. Cart sân bay tới gate(208,704) mới nhập; sau đó rỗng về. Không claim sea/air outbound đã hoàn tất. Xe còn nhường player đơn giản, chưa tránh toàn bộ bus/NPC/tín hiệu; hỏng/hết sạch fuel chưa có rescue/chuyển tải. Đây là blocker chức năng cần tiếp tục, không phải đã PASS.

## 7. NPC và Metro

432coreID BG_ cũ có wallet, budget, purchase/lunch receipt/inventory. Mua khi đúng shop/door trong itinerary, đủ tiền/tồn; không spawn khách. Lương dựa minutes làm, cap480/ngày, employer chi, không trả học sinh/sinh viên. Thiếu tiền giữ arrears, trả phần có khả năng; nợ>=7ngày lương thì suspend mới lao động, phục hồi khi có tiền thật. Chưa full job search/hiring.

| Yêu cầu Metro | Kết quả | Code / bằng chứng |
|---|---|---|
| Tốc độ hợp lý, timebase đúng | Hồi quy logic PASS | metro/train motion470; unit24/30/45/60FPS,timeScale; render M2 thật |
| strict>60% hoặc>=20phút | PASS guard và fixture | metro-dispatch.js, dispatch470tests, trace+safety-trace.json |
| NPC đi tàu thật | Hoàn thành ở các commuter baseline; chưa toàn network | ID RES_REG_1252 trace11stages; M2 RES_REG_1153 render cabinY=-10.96 |

Fixture100ghế:60NPC/19phút khôngeligible;61/19 LOAD_GT_60;35/20 và0/20 WAIT_20. Fixture gắn TEST_FIXTURE để không nhầm khách runtime. Safety fixture chờ25phút vẫn dwelling khi incident; bỏ hold phát departure đúng1lần. Runtime có M1:8ga, M2:6ga, mỗi tuyến4đoàn×3toa×72ghế,8commuter phục vụ thử theo registry baseline; không tăng dân số để làm đầy tàu.

Trace thật: from-home→entering→waiting→boarding→aboard→alighting→exiting→at-destination→working→to-station→home, ID/vé/tiền/save validity giữ qua các bước. Chuyển M1–M2/bus/phà/taxi toàn bộ baseline vẫn PARTIAL, không tự claim unified transport hoàn tất. WalkerRecovery có thể chậm so với schedule logic khi gần camera; chưa full physical arrival acceptance cho core shopping/work.

## 8. Đô thị, nhà ở, đỗ xe và đồ họa

12bãi mới/15bãi đánh dấu theo hệ thống mới,3shop/chợ/café và3tòa căn hộ tương tác. Giữ footprint/ID, không phá nhà tương tác cũ. Tháp Sen Đông36worldunit là hình học procedural hư cấu, không asset Landmark81/Vinhomes.

Căn hộ:Vườn Sông3,5triệu/2người;Sen Đông7triệu/4người;Bến Xanh5triệu/4người mỗi30ngày. Thuê tại cửa→LANDLORD nhận tiền→vào interior2/4khu→ngủ/tắm/kho thực phẩm→save/reload/trả/gia hạn. Chưa bán các căn hộ extension. Điểm nghỉ/vệ sinh sảnh vẫn hoạt động.

Xe inactive không phát lamp points ban đêm; xe đang chờ tín hiệu giữ đèn. Player không đỗ carriageway, xe mới tìm parking off-road; không snap xe vào bãi. Chưa hoàn tất mọi xe ambient legacy tìm slot vật lý.

Đồ họa mới:warehouse mass→crate aggregate, batch→crop height;48crate+64crop tối đa,2InstancedMesh chia sẻ geometry/material, near90unit/zoom>=0.65/surface, overview/ngầm ẩn. Không sửa simulation và không thêm WebGL context cho component này. Asset game còn procedural, professional car assets0/9 theo baseline; không claim photorealistic. Nội thất dùng renderer hiện có của baseline, chưa tái kiến trúc toàn bộ context lifecycle.

## 9. UI/UX và bản đồ

Kinh tế8tab:Tổng quan,Kho&giá,Sản xuất,Logistics,Giao dịch,Doanh nghiệp,Lao động,Ngân sách. CPI thiếu kỳ hiện chưa đủ dữ liệu; order đã giao/paid/state đúng registry; P&L khác cash. World Map giữ layer hàng hóa/location/truck và route dự kiến có lọc. Thiếu một số chart/filter/follow và chi tiết mọi cơ sở theo spec. Browser UI1100×760 và390×844 không overflow; không thay cho iPhone thật.

## 10. Hiệu năng và cách đo

Giữ profile24/30/45Mobile,60Desktop là target chưa nghiệm thu. Common render fixture:ChromiumSwiftShader,1100×760,quality2,0NPC,8trains,không initialize economy;45frames/zoom,15warm+30samples. `render+gl.finish` CPU wall time, không GPU timer/FPS thiết bị. Before là source ZIP4.8 nhận; after là snapshot này. Một lượt mỗi bên, điều kiện CPU chưa hoàn toàn kiểm soát; **không kết luận tăng FPS hay không giật khi chơi đông NPC**.

| Lượt | Before p50/p95ms | After p50/p95ms | After drawcalls/triangles | Geometry/texture |
|---|---|---|---|---|
| 1 · zoom3 | 21.9/57.6 | 23.9/37.6 | 337 / 80223 | 35 / 23 |
| 2 · zoom0.15 | 1.4/8.5 | 1.3/6.5 | 0 / 0 | 35 / 23 |
| 3 · zoom3 | 231.9/497.9 | 248.8/547.1 | 111 / 37428 | 35 / 23 |
| 4 · zoom0.15 | 0.8/4.4 | 0.7/2.1 | 0 / 0 | 35 / 23 |
| 5 · zoom3 | 242.0/503.3 | 250.4/548.2 | 337 / 80223 | 35 / 23 |

Far dùng atlas0detailedGLdraws; geometry35/texture23 không tăng ở các vòng thử. Near có p95cao trên software; không che số hoặc suy thành targetPASS. p99/input latency/nhiệt/pin=N/A. Populated economics render60phút, iPhone/Android, đầy đủ GPU benchmark chưa chạy. Memory/crowd/near-lag acceptance vẫn PARTIAL.

## 11. Save/recovery

Schema1 extension tùy chọn, không cần chạy migration mới. Không cóSQL/TXT migration. Old opening mapping chạy một lần; thêm bank custody, companyproxy, fisheries unsold; các phần cũ không reset. Tests có shipment/return,postpayment,meals,payroll,bankrupt,leasedhome và Metro wait/onboard. Source snapshot418file không đổi sau build. Chưa có save thực nhiều ngày của Boss để thử toàn bộ mode; không gọi unit fixtures là nghiệm thu mọi save gameplay.

## 12. QA snapshot cuối

| Stage | PASS/FAIL/SKIP | Thời gian / exit |
|---|---|---|
| Full Unit trong production | 1115/0/0 | 178.847s,exit0 |
| Three.js runtime thật | 29/0/0 | 6.837s,exit0 |
| npm run build production | PASS | exit0,275assets,17vendorfiles |
| verify:release / HTTP | PASS | exit0,exactSHA275resources |
| Native preview + integrity | PASS bổ sung | exit0,258assets |
| npm ci thường | PASS | exit0; offline thử trước ENOTCACHED exit1, giữ log |
| Browser UI/world/M1/M2/zoom | PASS trong scope scenes | exit0,noGL/shader exception theo harness |
| Physical PC GPU/iPhone/Android/audio nghe thật | NOT RUN | Không có nghiệm thu thiết bị/âm nghe |

Các gate và raw log trong docs/qa/v480-continuation. `regression.log`1112pass là lần trước freeze, không dùng làm số cuối; `production.log`1115pass mới là final. Thêm38unit so với bản nhận1077. 72AC/34IT/32P0/6P1 được ghi riêng, không đổi assertion/skip để ép xanh.

Long-run cuối chạy432core+economy+truck bằng clock, không toàn Living City/render:

| Ngày | Đơn xong | Lots | Orders/active | Employment hold | Arrears₫ | Invariant issues | Save valid |
|---|---|---|---|---|---|---|---|
| 1 | 3 | 455 | 4 / 1 | 0 | 0 | [] | True |
| 7 | 22 | 207 | 26 / 4 | 0 | 53,776,919 | [] | True |
| 30 | 61 | 336 | 64 / 1 | 228 | 507,456,942 | [] | True |
| 365 | 74 | 381 | 54 / 1 | 313 | 708,044,565 | [] | True |

365day checkpoint cuối dùng316.920sCPUwall cho đoạn30→365ngày (không FPS). Invariants/queues PASS trong scope; cân bằng thu nhập/công suất **chưa đạt**, nhiều doanh nghiệp thiếu tiền thật. Không tăng seed hay bù doanh thu giả để che vấn đề.

## 13. Lỗi xử lý lần tiếp tục

- Cá/air/container từng ở registry riêng: bridge có custody/preflight/dedup, không nhận sớm.
- Restaurant không input/output lifecycle: thêm prepayment/material/cook/collect/expiryrefund.
- Bank draft có thể bỏ ledger và direct principal làm lệch tổng: mang ledger qua commit, map custody, repay/loan/liquidation paired.
- Company cash ngoài phạm vi: proxy authority, capital/withdraw/liquidation/legacy settlement có đối ứng.
- Không có COGS/CPI: material cost theo lô và kỳ so sánh đầy đủ.
- Thiếu partial/cancel-after-load: exact tranche payment và return-cargo thật.
- NPC không đủ funds vẫn làm việc/nợ tăng: partial payroll + hold7ngày, giữ công nợ, không tạo tiền.
- Căn hộ chỉ sảnh: thêm rental/interior/storage vào housing cũ.

## 14. Hạng mục còn thiếu/blocker nghiệm thu

Còn việc triển khai:tránh traffic/signal/rescue logistics đầy đủ; sea/air outbound lot chain; toàn bộ canonical/regional/family finance+consumption; physical recovery parity; player company lot/procurement/NPC customer thay macro sales; job search/hiring; city budget/all fleets costs; full UI/mapfilters/charts và balancing dài hạn. P1coldchain,advancedcompetition/longcontracts/macroeconomics/crowd chưa làm. Thiết bị thật/mobile thermal/audio là NOT RUN do môi trường; không đánh đồng với các feature còn chưa code.

Không chốt stable hoặc hoàn thành100%P0. Các giới hạn này được đưa vào source docs, không để người dùng nhầm bản build được với bản đã nghiệm thu.

## 15. Package/tính toàn vẹn

Full source tên FromZero-V4.8.0-Real-Economy-and-Supply-Chain.zip, một root From-Zero, không node_modules/dist/dist-native-preview/cache/secrets. Runtime assets/license/configdeploy giữ. CRC/unzip/filecount/size/SHA ghi package-manifest.json bên ngoài ZIP để tránh self-referentialhash. Raw QA logs, screenshots và report có trong source; QA ZIP riêng để xem nhanh. Không dùng ảnhAI hoặc ảnh tham chiếu làm bằng chứng.

## 16. Triển khai, roadmap và bước sau

Giải nén→vào From-Zero→Node22khuyến nghị (package>=20)→npm ci→npm run dev. Chạy npm run build→npm run verify:release→npm run smoke:http. Vercel giữ npm run build/outputdist/cấu hình hiện có; không cần backend mới/credentials mới. Backup/export save trước thay source; nếu có vấn đề dùng bản source/save đã backup, không xóa dữ liệu. Chưa push/deploy trong lượt này.

Giữ toàn roadmap; không bắt đầu V4.9 khi nền kinh tế còn P0 chưa xong. V4.9 — Tourism, Resorts & Hospitality gồm cơ sở lưu trú/phòng/đặt phòng/check-in/out/sức chứa, dịch vụ và khách từ transit thật; dùng ledger/labor/supply chain đã được nghiệm thu, không dựng fake khách.

# Roadmap chính thức đến V5.0.0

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

V4.8.0 ở vị trí 8/20, còn 12 mốc sau mốc mục tiêu. **40% chỉ đúng nếu cả tám mốc đã nghiệm thu; chưa có căn cứ ghi tiến độ hoàn thành là40% hoặc M8 hoàn tất4/4.**

V4.9.0 mở đầu M9: cơ sở lưu trú, phòng/đặt phòng/check-in/out, sức chứa, dịch vụ và khách du lịch đi bằng giao thông thật. Cần hoàn tất các blocker kinh tế P0 của V4.8 trước khi coi nền tảng cung ứng/lương/chi tiêu đã đủ để triển khai du lịch. Không lấn scope V4.9 vào source hiện tại.

