# 首頁縣市快速篩選設計

## 背景

`/search` 頁已有完整的縣市/鄉鎮市區篩選器（`components/CityDistrictFilter.tsx`），`searchStores()`（`lib/queries.ts`）也已支援 `city`/`district` 參數（比對 `new_address` 欄位）。但首頁（`app/page.tsx`）目前只有類別篩選標籤（`CategoryFilter`），沒有任何依地區篩選的入口。目標是讓使用者在首頁就能依所在縣市快速找到對應地區的搬遷資訊，不需要先進 `/search` 頁才能篩地區。

## 範圍

僅新增首頁的縣市下拉選單與其導航行為。不修改 `/search` 頁既有的 `CityDistrictFilter`、`searchStores()` 查詢邏輯、或資料庫 schema。只到縣市層級，不含鄉鎮市區（鄉鎮篩選留在 `/search` 頁進行）。

## 設計

### 元件：`CitySelect`

新增 `components/CitySelect.tsx`，獨立於既有的 `CityDistrictFilter`：

- **職責**：僅提供「選一個縣市 → 導向 `/search`」的單一動作，不維護鄉鎮市區狀態，不做就地資料過濾。
- **資料來源**：`lib/taiwan-districts.ts` 匯出的 `TAIWAN_DISTRICTS`，取其 `city` 欄位列出 22 縣市選項，不重複定義縣市清單。
- **互動**：`<select>` 下拉選單，預設選項為「選擇縣市」（無 value 或空字串，不代表任何篩選狀態，僅為提示文字）。使用者選定某縣市時，立即以 Next.js `useRouter().push()` 導向 `/search?city=<選定縣市，經 encodeURIComponent 編碼>`。
- **與 `CategoryFilter` 的互動差異是刻意設計，不是不一致**：`CategoryFilter` 在首頁做「即時瀏覽」（同頁換 query 重新渲染最近 8 筆結果），`CitySelect` 做「完整搜尋」的入口（跳轉到有分頁、可疊加其他篩選條件的 `/search` 頁）。兩者服務不同的使用情境，不需要統一互動模式。

### 放置位置

`app/page.tsx` 的「類別篩選」區塊（現有 `<CategoryFilter />` 所在的 `<section>`）新增 `<CitySelect />`，視覺上與 `CategoryFilter` 並排或緊接下方，同屬一個篩選區域。不新增獨立 section，不改動 Hero、「最近搬遷」列表區塊、Footer。

### 不做的事

- 不合併 `CitySelect` 與 `CityDistrictFilter` 成同一元件——兩者服務不同頁面、不同互動模型（單層跳轉 vs. 雙層即地查詢），勉強合併會讓 props 介面變複雜且難以各自測試。
- 不在首頁做鄉鎮市區篩選。
- 不新增資料庫查詢或 API：`/search` 頁與 `searchStores()` 的 `city` 參數處理邏輯已存在且足夠。
- 不改變 `CategoryFilter` 現有的「同頁即時過濾」行為。
