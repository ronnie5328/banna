# 首頁「最近搬遷」空狀態設計

## 背景

首頁「最近搬遷」區塊目前用 `stores` 表的種子資料（8 筆，含重複測試店名）鋪成 3 欄格線。這批資料是開發階段的示範資料，不是真實搬遷紀錄，繼續留著會讓平台顯得不可信。目標是清空種子資料，並重新設計資料為空時的呈現方式，讓首頁不顯得空虛，同時不呈現任何假資料。

## 範圍

僅限首頁「最近搬遷」區塊（`app/page.tsx` 第 51-65 行對應的 section）的空狀態。Hero、分類篩選、頁尾、`/search` 頁的空狀態（`StoreList.tsx` 已有自己的「找不到符合條件」空狀態，不在本次範圍內）皆不變動。

## 設計

### 資料處理

刪除 `supabase/schema.sql` 中的範例資料 INSERT 語句對應的 8 筆種子資料（阿嬤古早味牛肉麵、Blue Bottle Coffee、五十嵐、誠品書店敦南店、鼎泰豐信義店、星巴克台大店、迷客夏、茉莉二手書店）。透過一次性 SQL 執行 `DELETE FROM stores WHERE ...`（用建立時間或這批已知名稱鎖定範圍，避免誤刪後續使用者透過 `/report` 審核上架的真實資料）。

### 視覺方向：情感訴求風格

當 `app/page.tsx` 取得的 `stores` 陣列為空（`stores.length === 0`）且非 error 狀態時，`StoreList` 不再走目前 `/search` 頁共用的「找不到符合條件的店家」空狀態文案（那是給「篩選後查無結果」設計的，語意不合），而是在首頁層級渲染一個新的專屬空狀態元件。

版面：置中、大留白卡片，漸層背景（primary/accent 淡色調，與 Hero 區呼應）。

- 📍 圖示（48px 級別）
- 標題：「我們剛上線，資料庫還是空的！」（坦白、邀請語氣，不遮掩）
- 說明文字：「成為第一個回報店家搬遷的人，幫助更多人找到新址」
- 兩個並列 CTA（不分主副）：
  - 「📍 回報搬遷」實心按鈕（primary 色）→ 連結 `/report`
  - 「✉️ 訂閱新搬遷通知」→ 不是連結，而是直接嵌入簡化版 `EmailSubscribe` 元件（`storeId` 不傳，等同 `store_id: null` 的全站訂閱）

行動裝置（單欄）時兩個 CTA 垂直堆疊；桌面（sm 以上）水平並排。

### 元件邊界

新增 `components/EmptyStoreState.tsx`：
- 職責：僅負責首頁「無資料」時的空狀態展示與兩個 CTA
- 依賴：`Link`（回報搬遷導向）、既有的 `EmailSubscribe` 元件（訂閱框，不傳 `storeId`/`storeName`）
- 不依賴 `StoreList` 或 `StoreCard`，避免與 `/search` 頁的「篩選無結果」語意混用

`app/page.tsx` 的判斷邏輯：
```
category === "all" && stores.length === 0 && !hasError
  → 渲染 EmptyStoreState
否則
  → 沿用現有 StoreList（含現有的 error 狀態與「篩選無結果」狀態）
```
`/search` 頁维持原樣不變，只有首頁改用新元件。

### 不做的事

- 不新增任何假資料或範例搬遷紀錄
- 不修改 Hero、CategoryFilter、Footer
- 不新增「全站訂閱通知」的獨立 API 或資料表欄位——`subscriptions.store_id` 允許 null，直接沿用現有 schema
