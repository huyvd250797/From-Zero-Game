# QA hiện hành — V4.8.0 chín nhóm

results.json/production.log là snapshot cuối. v480/v480-continuation/v480-finish là lịch sử. Diagnostic có tên trước-fix không phải PASS final; giữ để truy lỗi.

Long-run:800economic resident IDs+real road freight. Daily money/goods/save/bounds/liveness checks; native rail/sea/air thử riêng. Không giả full-world camera/audio hoặc60phút gameplay. long-run-state.json là bản lưu QA fresh synthetic của game, không phải save cá nhân Boss.

Native preview không thay production. Chromium SwiftShader là software renderer; mobileviewport không phải iPhone/Android. Browser benchmark có concurrent CPU tests và async asset budget, không dùng để suy phần trăm FPS tăng hoặc pin/nhiệt.

Asset verifier ghi0/9professional vehicles installed: fallback procedural baseline được giữ, không có asset thương mại mới được claim. Exact294assets và17vendor modules đã kiểm SHA. npm ci offline ENOTCACHED; cần mạng registry để cài sạch.

Tái chạy: npm run build; npm run verify:release; npm run smoke:http; npm run build:native-preview; node docs/qa/v480-scope/long-economy.mjs; node docs/qa/v480-scope/road-rescue.mjs. Browser scripts nhận baseURL,production,CDPport, cần Chromium có WebGL2; môi trường helper QA không là dependency game. XemDEVICE-QA.md cho máy thật.
