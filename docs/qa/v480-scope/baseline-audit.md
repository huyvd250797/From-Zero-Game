# Audit baseline — chín nhóm đã chốt

Baseline ZIP SHA-25611074ab0f88c044450b3e3c1c9b0c46392bd462a881410490427fa133feb38d0. Nguồn so sánh là source và QA của chính snapshot, không dùng đặc tả làm bằng chứng đã triển khai. Full unit1136/runtime30/build282asset từngPASS, nhưng annual balanceFAIL. Các số này là lịch sử.

| Nhóm | Có / thiếu / hỏng trước sửa | File/cầu nối hiện hành và bằng chứng |
|---|---|---|
| Cân bằng | Có ledger/BOM/retail/labor; hỏng fuel berth và cung ứng, nợ lương48.302.939₫/195core thất nghiệp ở365ngày | continuity/real-economy/labor-market, bounded supplier và escrow; raw long-run hiện hành phân biệt invariant/liveness/balance |
| Logistics | Có3compact thuê cùng maritime registry; legacy truck chưa cùng authority safety/fuel/rescue/transload | economy-road-safety/road-assistance + maritime.driveTruck; actual road-rescue quay về depot; topology4 sửa circular locks |
| Xuất nhập | Có inbound fisheries/sea/air/road; thiếu vòng outbound native theo lot/order/manifest | economy-exports + maritime/aviation; export-lifecycle-480 chạy native phase và reload payment |
| Cư dân/hộ | Có432core và tiền regional; named/family monetary updates còn riêng | economy-residents/regional-labor/family-work, population/family-life; proxy/membership và800wallet tests |
| Điểm đến | Có itinerary, doors, navigation recovery; inside flag có thể snap actor khi đến theo lịch | economy-presence + WalkerRecovery + main; pending arrival test; visual toàn bộ đường đi thật chưa nghiệm thu |
| Doanh nghiệp | Có business cash bridge; stock/macro random sales còn legacy | enterprise-stock/business;6SKU mới adapter, procurement/lot/real visitor, tests trước giao chưa có stock |
| Chi phí | Có Metro ledger và một số old expenses; chưa common operating/fare/refund | transport-costs/ledger, observed visit/distance/active minute; shared staff clearing và private EV còn abstraction |
| UI/đồ họa | Có basic tabs/map/stock/crops; thiếu filters/charts và hoạt động handling | dashboard + three-economy;9tab/bounded charts/25rowpages/3instance meshes; không phải art riêng từng ngành |
| Thiết bị | Có headless/viewport, chưa physical GPU/phone/audio hearing/thermal/60min | runtime-soak và DEVICE-QA; field thiếu N/A, không biến mục tiêuFPS thành kết quả |

Tồn tại hệ thống tương đương được mở rộng trực tiếp; không dựng clock/wallet/fleet/render engine song song. Không sửa canonical Master Data, dependency hoặc save schema. Bài chạy năm chỉ800economic residents+roadfreight; production có thể đợi nguyên liệu/nhân lực/tài chính theo logic. Chưa đánh giá công suất/lợi nhuận nội địa trong một bài365ngày đồng thời tick toàn rail/sea/air/city/render.
