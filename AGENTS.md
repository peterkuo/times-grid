# times-grid 專案規則

此為獨立的 GitHub Pages Web App。先讀相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文（台灣）溝通。

- 每次施工先依共用開工流程檢查規範更新，再按固定順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（必先完整讀完第一層與第二層，絕不擅改真人原話與憲法）、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。
- 討論定案、出現隱性技術取捨、解坑或換題時依共用庫 `docs/KNOWLEDGE.md` 自動記錄重點並定期壓縮；使用者說「`收尾`」時依共用庫標準收尾 SOP 執行。
- App 交付內容修改後先核對 `origin/main`，第一次預覽前執行 `node tools/prepare-preview.mjs` 編下一版並建置單檔，再跑 `node --test tools/verify.mjs` 確認離線檔與來源同步。用 `node tools/preview.mjs` 預覽。
- 未獲授權不得執行 git commit / push / gh 發布。已獲授權後於乾淨的 `main` 使用 `node tools/publish.mjs`（或從共用庫走 `--publish --queue` 投遞箱同步公開目錄）。

## 新舊 App 交付重點

- 版號用小寫 `v` 加至少三位十進位整數（`version.js` 維持 `'v001'`）；Beta 期間於頁首顯示 `v001 · Beta by TaiOne`（純文字不可點擊、`dir="ltr"`），待通過 5 角色黑盒假人驗貨（Persona QA）並拍板轉正後再移除 `· Beta`。
- 嚴格遵守 `webapp-kit/docs/TASTE.md`：極簡無印／實體教具質感、零廉價 emoji 與卡通插畫、80/20 主頁克制、大按鈕 ≥ 44px、數字等寬不抖動、WebAudio 清脆即時回饋（禁止無聲音訊防休眠）、0 外部執行期 CDN。
- 瀏覽器與公開清單入口自動查版，主畫面安裝版手動於「？」按「檢查更新並安裝」更新，離線單檔 `offline.html` 版本固定。
- 保留「？」歷史版本與意見許願箱連結（`id="feedback"`）及 `TaiOne` 公開目錄連結（`id="moreApps"`），兩者於 `tools/history.mjs` 與 `tools/verify.mjs` 均以精確前綴／網址白名單放行。

## 本專案特有需求

- 定位為**無壓力視覺理解版九九乘法教具**（有別於競速心算），核心為：點陣矩形呈現面積與交換律、`Swap` 翻轉虛線殘影、五聲音階溫和木琴逐排數、指定家族（`2`–`9` 多選）、反推缺數（`? × 8 = 56`）、底部 9×9 無壓力熟練度熱度圖。
- `app.js` 持久化鍵為 `times-grid.state.v1`（`schemaVersion: 1`）與 `times-grid.language`，且 `app.js`／`locales.js` 只直接呼叫 `localStorage.getItem/setItem/removeItem` 以相容 `tools/history.mjs` 歷史版儲存隔離。
- 分享按鈕依 R053 歸類為「成果／互動／帶參數設定型」，置於主畫面頁首（支援 `#a=&b=&mode=&f=&slot=` hash 深連結，不含個資）。
