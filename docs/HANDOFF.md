# times-grid 專案交接

## 目標與使用情境
- 中文名稱：**九九乘法點陣盤**（英文：`Times Grid`），位於 `C:\projects\webApp\times-grid`，對應公開儲存庫 `peterkuo/times-grid` 與 GitHub Pages `https://peterkuo.github.io/times-grid/`。
- 對象：台灣小學生（一～六年級）、陪讀家長／老師與全球學習者（完整 18 語系介面）。
- 核心差異：有別於競速心算，主打無壓力視覺理解——點選任一算式立即排開乾淨幾何圓點呈現面積與交換律，搭配交換虛線殘影、五聲音階溫和木琴逐排數、指定家族（`2`–`9` 多選）、反推缺數（`? × 8 = 56`）與底部 9×9 無壓力熟練度色塊熱度圖。

## 使用者已確認的偏好、專案例外及原因
- 使用者於總控對話授權 `times-grid` `v001 · Beta` 全自動設計、實作、驗收、本機提交、建公開倉與 Pages 發布、投遞箱排入公開目錄及標準收尾。
- 遵守 `webapp-kit/docs/TASTE.md`：溫潤紙張＋深杉綠／陶土色實體教具質感、零廉價 emoji 與卡通插畫、80/20 主頁克制、主操作 ≥ 44px、數字 `tabular-nums` 等寬不抖動、WebAudio 清脆即時回饋、0 外部 CDN。
- R053 分享歸類：屬於帶參數互動教具（`#a=&b=&mode=&f=&slot=`），分享鍵置於主畫面頁首。
- `tools/history.mjs` 與 `tools/verify.mjs` 額外放行精確的 `id="moreApps"`（`https://peterkuo.github.io/webApps/`）以同時滿足 R042（離線單檔保留公開目錄連結）與嚴格離線白名單。
- 9×9 底部熱度圖為連續緊湊矩陣（類似棋盤／月曆），在 390px 手機上單格約 31–34px；所有主操作按鈕（頁首、模式、加減、交換、逐排數、家族籌碼、選項、提示、下一題、說明內控件）均維持 ≥ 44px。

## 檔案分工、資料保存、版本與快取機制
- 核心檔案：`index.html`、`style.css`、`app.js`（含純邏輯 `TIMES_GRID_CORE` 供測試匯入）、`locales.js`（18 語系）、`version.js`（`v002`）、`sw.js`、`site.js`、`download.js`、`versions.js`、`manifest.webmanifest`、`icons/app-{180,192,512}.png`、`offline.html`、`history/index.json`。
- 資料保存：僅留本機 `times-grid.state.v1`（`schemaVersion: 1`，含 `heat`、`families`、`sound`）與 `times-grid.language`；損毀 JSON 自動安全降級，並附全域錯誤逃生橫幅。
- 快取隔離：瀏覽器／公開清單入口採 `browser` 快取自動查版；主畫面獨立安裝版採 `manual` 快取並由「？」內手動更新；`offline.html` 固定版本無更新碼。

## 單檔離線版產生與驗收、授權和素材來源
- 以 `node tools/offline.mjs` 產生 `offline.html`，內嵌 CSS、`version.js`、`locales.js`、`app.js` 與 MIT 授權全文，排除 `site.js`、`download.js`、`versions.js`。
- 詳見 [docs/RIGHTS.md](RIGHTS.md)：100% 自製程式、程式生成幾何圓點 PNG 圖示、系統字型、WebAudio 合成木琴音，無第三方套件或外部素材。

## 本次更新的通用偏好與範本同步狀態
- 開工時已完整閱讀 `webapp-kit/AGENTS.md`、`START.md`、`docs/TASTE.md`、`design.md`、`languages.md`、`legal.md`、`publishing.md` 與 `docs/KNOWLEDGE.md`，基準紀錄於 `.webapp-kit`。
- 2026-12-25 以 `v001 · Beta` 首版建立；轉正（移除 `Beta` 標記）前須依規定通過 5 角色黑盒假人驗貨（Persona QA）。
- 2026-12-26 依 `docs/REVIEW.md` 完成 `v002` 修繕：
  1. **反推模式逐排數防暴雷與狀態同步**：反推未解題時按 `#playBtn` 改以節奏點（`● · ●`）播放並隱藏缺排軸高亮、同步鎖定 `#hintBtn`；答對後點擊 `#dotGrid` 自動切回探索模式，杜絕左右面板脫鉤。
  2. **熟練熱度分層與復原防覆蓋**：探索點擊／交換最高升至 `lv1`（看過），反推答對才升 `lv2–lv4`；新進度寫入時自動失效舊 `undoBackup` 與 `#undoHeatBtn`。
  3. **手機直向首屏與單一主焦點**：收斂 `max-width: 900px` 點陣盤與垂直間距，讓反推四選一與 `Hint`/`Next` 完整落入 `390×844` 首屏；`.fam-chip[aria-pressed="true"]` 改為柔和淺綠框線，反推模式 `#playBtn` 降為次要淺底；`#toast` 升級 `popover="manual"`（R098）。
  4. **教學護城河與鍵盤流**：點陣盤加入 `5+n` 虛線基準線與象限色階、交換殘影延長至 `2200ms`（`a===b` 略過）、`buildChoices` 僅選真實 9×9 鄰近積、`pickNextPair` 依熱度反向加權優先出弱項、分享 `#hash` 補上 `&m=` 鎖定缺格、9×9 格改 roving `tabindex` 並補上 `Space`/`1–4`/`H`/`Enter` 快捷鍵。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- 本機 Local 測試清單：`catalog.local` 已登記 `"times-grid": "九九乘法點陣盤"`；執行 `catalog.mjs --refresh` 時因本機連線 `peterkuo.github.io:443` 逾時未完成刷新（待網路恢復後重跑刷新）。
- GitHub 公開目錄（`webApps`）：已透過投遞箱排隊（`publish-app.mjs times-grid --publish --queue`），queue **id `43`**（`v001` / `65c3670643f37ab01aa80599951bba7e929ae067` / `status: pending`），待 `webApps` 窗口批次 `flush`。

## 本機預覽、測試、建置及發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`https://github.com/peterkuo/times-grid`（公開、`main` 分支根目錄 Pages）
- 正式網址：`https://peterkuo.github.io/times-grid/`
- 首次發布提交：`65c3670643f37ab01aa80599951bba7e929ae067`（Pages build `1503233253` `built`、deployment `8842312184` `state: success`，2026-12-25T11:21:54Z）
- 線上 HTTP 實測註記：本機對 `peterkuo.github.io:443` 連線逾時（`curl (28)`），尚未能從本機直接 HTTP GET 核對線上 `index.html`/`version.js`/`offline.html`/`history/index.json`（GitHub API 端已確認部署 `success`）。

## 統計、搜尋驗證及索引狀態
- 僅於正式站 `https://peterkuo.github.io/times-grid/`（及 `index.html`）連線可見時送出一次 GoatCounter 匿名瀏覽計數（`taione.goatcounter.com`）；排除本機、網址參數與離線檔。Google Search Console 未設定。

## 已測項目與結果、實機待測項目
- `node --test tools/verify.mjs`：20 / 20 PASS（含 18 語系完整度、`offline.html` 一致性與白名單、SW 快取隔離、歷史版隔離、GoatCounter 隱私隔離、零孤兒控件、`TIMES_GRID_CORE` 9×9 真實積誘答／弱項加權／`&m=` hash 單元測試）。
- `webapp-kit/tools/stability-lint.mjs times-grid`：PASS（0 error, 0 warn；含 R098 Top Layer Toast）。
- `webapp-kit/tools/stability-smoke.mjs times-grid`：PASS（5 / 5 gates）。
- 無頭 Edge CDP 深度互動驗證：PASS（桌面 1280×800 零捲軸 `scrollHeight=800`、手機直向 390×844 `scrollWidth=390`、手機橫向 844×390 零溢位；`zh-TW`/`en`/`de`/`ar` RTL 零溢位；主按鈕均 ≥ 44×44px；點陣點擊、交換殘影、逐排數播放／停止、家族 7/8/9 篩選、反推模式提示／作答、清除＋復原、`#hash` 深連結與損毀儲存復原、`file://` 開啟 `offline.html` 皆 0 `console.error` / 0 `pageerror` / 0 失敗請求）。
- 實機待測：iPhone Safari / 主畫面頂端安全區清晰度、實際觸控握持、iOS/Android 實體靜音鍵與 WebAudio 行為、主畫面圖示名稱與系統分享選單。

## 已知限制與下一步
- 目前 GitHub CLI 憑證權限僅含 `gist`、`read:org`、`repo`（無 `workflow` scope），首次推送已移除 `.github/workflows/verify.yml`；待授權 `workflow` scope 後可補回 CI 工作流程。
- 本版為 `v001 · Beta` 試作版，待實際親子試用回饋後微調木琴音色／節奏速度、視覺細節與完成 5 角色 Persona QA 再評估轉正。

- 2026-12-27 (v003): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
