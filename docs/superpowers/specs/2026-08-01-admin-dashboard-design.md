# 後臺儀表板總覽設計

## 背景

`/admin`（`app/admin/(dashboard)/page.tsx`）目前只是一個 redirect 到 `/admin/reports`，管理員登入後看不到任何整體數據，得逐一點進「回報審核」「店家管理」才能知道現況。目標是新增一個獨立的儀表板首頁，一進後臺就能看到關鍵統計數字。

## 範圍

僅新增 `/admin` 首頁本身與其導覽入口。不修改 `/admin/reports`、`/admin/stores` 既有頁面邏輯，不新增資料庫欄位、資料表或 API route，不做圖表視覺化（純數字卡片）。

## 設計

### 頁面：`/admin` 儀表板

`app/admin/(dashboard)/page.tsx` 從單純 `redirect("/admin/reports")` 改為實際渲染頁面內容，顯示四張統計卡片：

1. **店家總數** — `stores` 表總行數
2. **待審核回報數** — `relocation_reports` 表中 `status = 'pending'` 的行數
3. **累計 Email 訂閱人數** — `subscriptions` 表總行數
4. **本週新增回報數** — `relocation_reports` 表中 `created_at >= NOW() - 7 days` 的行數（不論 status，涵蓋所有新提交的回報，讓管理員看到近期活躍度而非只看待處理量）

四項查詢皆用 Supabase 的 `count: "exact", head: true` 模式（`lib/queries.ts` 的 `searchStores()` 已有先例），每項各自獨立查詢，不合併成一次複雜查詢，保持每個統計項目可獨立失敗、獨立除錯。

### 元件：`StatCard`

新增 `components/admin/StatCard.tsx`，純展示用元件：

- **職責**：接收一個數字與一個標籤文字，渲染成卡片樣式（大數字 + 說明文字），不做任何資料抓取或狀態管理。
- **介面**：`{ label: string; value: number | string; error?: boolean }`——`error` 為 true 時顯示錯誤提示而非數字，讓單一統計項目查詢失敗不會拖垮整個頁面渲染。
- 四個 `<StatCard />` 在 `page.tsx` 中排成響應式格線（手機單欄、桌面四欄）。

### 導覽

`app/admin/(dashboard)/layout.tsx` 現有導覽列（「回報審核」「店家管理」）新增「總覽」連結，指向 `/admin`，排在最前面。

### 錯誤處理

任一統計查詢失敗時，該張卡片顯示「載入失敗」而非讓整頁噴錯——四個查詢互相獨立，一個失敗不影響其他三個正常顯示。這與現有 `/admin/stores`、`/admin/reports` 頁面「查詢失敗顯示錯誤訊息」的既有模式一致。

### 不做的事

- 不做圖表、趨勢線或視覺化——純數字卡片
- 不修改 `/admin/reports`、`/admin/stores` 既有頁面邏輯或其 Server Actions
- 不新增資料庫欄位、資料表或 API route——四項統計都是對既有三張表的 `COUNT` 查詢
- 不做即時更新（無 WebSocket/輪詢）——頁面載入時查詢一次，符合 Next.js Server Component 的既有渲染模式
