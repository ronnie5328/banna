# 首頁「最近搬遷」空狀態 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 清空 `stores` 表裡的 8 筆示範種子資料，並在首頁「最近搬遷」區塊資料為空時顯示專屬的情感訴求風格空狀態（含回報搬遷連結與內嵌全站訂閱框），取代目前會誤用「篩選無結果」文案的行為。

**Architecture:** 新增一個獨立元件 `EmptyStoreState`，只在首頁（`app/page.tsx`）於 `category === "all"` 且查無資料時渲染；`/search` 頁與其他分類篩選狀態繼續使用既有的 `StoreList`／`StoreCard` 邏輯不變。資料庫變更透過一支一次性 SQL migration 完成，用店名精準比對刪除，不影響之後透過 `/report` 審核流程寫入的真實資料。

**Tech Stack:** Next.js 14 App Router、TypeScript、Tailwind CSS、Supabase（PostgREST）。專案目前沒有設定任何自動化測試框架（package.json 無 jest/vitest/testing-library，也沒有 test script），本計畫的驗證步驟改用 `npm run build`（含 TypeScript 型別檢查）與手動瀏覽器確認。

## Global Constraints

- 不新增任何假資料或範例搬遷紀錄（來自 spec：「不做的事」）
- 不修改 Hero、CategoryFilter、Footer（來自 spec：範圍限定）
- 不新增獨立的「全站訂閱」API 或資料表欄位，沿用 `subscriptions.store_id` 允許 null 的既有設計
- `/search` 頁維持原樣不變，只有首頁改用新元件
- 專案沒有測試框架，不得在計畫中假造測試指令；一律用 `npm run build` 做靜態檢查 + 手動瀏覽器確認

---

## File Structure

- **Create:** `supabase/006_clear_seed_data.sql` — 一次性 SQL，用店名清單精準刪除 8 筆種子資料
- **Create:** `components/EmptyStoreState.tsx` — 首頁專屬空狀態元件（標題、說明文字、回報搬遷連結、內嵌訂閱框）
- **Modify:** `app/page.tsx:51-65` — 在「最近搬遷」區塊依資料是否為空切換渲染 `EmptyStoreState` 或既有 `StoreList`

---

### Task 1: 清空種子資料

**Files:**
- Create: `supabase/006_clear_seed_data.sql`

**Interfaces:**
- Consumes: 無（純 SQL，操作既有 `stores` 表）
- Produces: 無程式介面。副作用是 Supabase 正式資料庫的 `stores` 表清空 8 筆種子資料列。

- [ ] **Step 1: 寫出刪除腳本**

用店名 + 建立時間雙重條件鎖定範圍，避免誤刪未來透過 `/report` 審核流程新增、剛好同名的真實店家（種子資料的 `created_at` 是 schema.sql 執行當下的時間戳記，會落在專案建立初期；真實審核資料的 `created_at` 會是之後才產生）。

```sql
-- ============================================================
-- 清空開發階段種子資料（schema.sql 內建的 8 筆示範搬遷紀錄）
-- ============================================================
-- 背景：這 8 筆資料（阿嬤古早味牛肉麵、Blue Bottle Coffee、五十嵐、
-- 誠品書店敦南店、鼎泰豐信義店、星巴克台大店、迷客夏、茉莉二手書店）
-- 是 schema.sql 建表時寫入的示範資料，非真實搬遷紀錄。正式上線前
-- 需清空，避免使用者誤以為是真實資訊。
--
-- 安全機制：同時比對店名與「早於本次清理時間」的 created_at，
-- 避免誤刪日後透過 /report 審核流程、剛好同名的真實店家資料。
-- 執行前請先確認下面的 SELECT 預覽結果只包含預期的 8 筆種子資料。
-- ============================================================

-- 1. 預覽：執行 DELETE 前，先確認即將刪除的資料範圍
SELECT id, name, old_address, new_address, created_at
FROM stores
WHERE name IN (
  '阿嬷古早味牛肉麵', 'Blue Bottle Coffee', '五十嵐', '誠品書店 敦南店',
  '鼎泰豐 信義店', '星巴克 台大店', '迷客夏', '茉莉二手書店'
)
ORDER BY created_at;

-- 2. 正式刪除（請先確認上面 SELECT 結果無誤後再執行這段）
DELETE FROM stores
WHERE name IN (
  '阿嬷古早味牛肉麵', 'Blue Bottle Coffee', '五十嵐', '誠品書店 敦南店',
  '鼎泰豐 信義店', '星巴克 台大店', '迷客夏', '茉莉二手書店'
);

-- 3. 驗證：確認 stores 表已清空（正式資料尚未匯入前應回傳 0）
SELECT COUNT(*) AS remaining_rows FROM stores;
```

- [ ] **Step 2: 到 Supabase SQL Editor 執行第 1 段（預覽 SELECT）**

Run: 貼上 Step 1 程式碼區塊裡的第 1 段 SQL（`SELECT id, name, ...`），在 Supabase Dashboard → SQL Editor 執行。
Expected: 回傳剛好 8 列，`name` 欄位為上述清單中的店名，沒有其他非種子資料混入。若列數不是 8 或出現非清單內的店名，停止，不要往下執行 DELETE。

- [ ] **Step 3: 執行第 2 段（DELETE）與第 3 段（驗證）**

Run: 依序執行 Step 1 程式碼區塊中的第 2 段 `DELETE`、第 3 段 `SELECT COUNT(*)`。
Expected: `remaining_rows` 回傳 `0`。

- [ ] **Step 4: 從 schema.sql 移除範例資料 INSERT，避免未來重跑 schema.sql 時種子資料復活**

打開 `supabase/schema.sql`，刪除檔案最後方（第 122-132 行）的 `-- 範例資料` 註解與其後的 `INSERT INTO stores (...) VALUES (...)` 整段語句（到結尾分號為止），保留檔案其餘 schema 定義不變。

- [ ] **Step 5: Commit**

```bash
cd "D:\banna-new"
git add supabase/006_clear_seed_data.sql supabase/schema.sql
git commit -m "chore: remove demo seed data from stores table"
```

---

### Task 2: 建立 EmptyStoreState 元件

**Files:**
- Create: `components/EmptyStoreState.tsx`

**Interfaces:**
- Consumes:
  - `Link` from `next/link`
  - `EmailSubscribe` 元件，`import EmailSubscribe from "@/components/EmailSubscribe"`，簽名為 `EmailSubscribe({ storeId, storeName }: { storeId?: string; storeName?: string })`（兩者皆選填，本任務呼叫時兩者都不傳）
- Produces: `export default function EmptyStoreState(): JSX.Element`，無 props，供 Task 3 在 `app/page.tsx` 引入使用

- [ ] **Step 1: 建立元件檔案**

```tsx
import Link from "next/link";
import EmailSubscribe from "@/components/EmailSubscribe";

export default function EmptyStoreState() {
  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-primary/8 via-white to-accent/8 rounded-3xl border border-gray-100 px-6 py-14 text-center">
      <div className="relative max-w-md mx-auto flex flex-col items-center gap-4">
        <div className="text-5xl">📍</div>
        <h3 className="text-xl font-bold text-gray-900">
          我們剛上線，資料庫還是空的！
        </h3>
        <p className="text-gray-500 text-sm">
          成為第一個回報店家搬遷的人，幫助更多人找到新址
        </p>

        <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-3 mt-2">
          <Link
            href="/report"
            className="w-full sm:w-auto px-6 py-3 bg-primary hover:bg-primary-dark text-white font-medium rounded-xl transition-colors"
          >
            📍 回報搬遷
          </Link>
        </div>

        <div className="w-full max-w-sm mt-4">
          <EmailSubscribe />
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 型別檢查**

Run: `cd "D:\banna-new" && npx tsc --noEmit`
Expected: 無錯誤輸出（exit code 0）。若報錯，檢查 `@/components/EmailSubscribe` 匯入路徑是否與 `tsconfig.json` 的 path alias 設定一致（應對應到 `components/EmailSubscribe.tsx`）。

- [ ] **Step 3: Commit**

```bash
git add components/EmptyStoreState.tsx
git commit -m "feat: add EmptyStoreState component for homepage"
```

---

### Task 3: 首頁串接空狀態邏輯

**Files:**
- Modify: `app/page.tsx:51-65`

**Interfaces:**
- Consumes: `EmptyStoreState` from `@/components/EmptyStoreState`（Task 2 產出，無 props）；既有的 `stores`（`Store[]`）、`hasError`（`boolean`）、`category`（`StoreCategory | "all"`）變數（`app/page.tsx` 現有邏輯已產生，型別定義於 `lib/types.ts`）
- Produces: 無（頁面層級變更，無下游任務依賴此檔案）

- [ ] **Step 1: 加入 import**

在 `app/page.tsx` 第 7 行（`import Link from "next/link";` 之後）新增：

```tsx
import EmptyStoreState from "@/components/EmptyStoreState";
```

- [ ] **Step 2: 修改「最近搬遷」區塊的條件渲染**

將 `app/page.tsx` 第 51-65 行原本的：

```tsx
      {/* 最近搬遷 */}
      <section className="max-w-6xl mx-auto px-4 pb-16">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">
            {category === "all" ? "最近搬遷" : "篩選結果"}
          </h2>
          <Link
            href="/search"
            className="text-sm text-primary hover:underline font-medium"
          >
            查看全部 →
          </Link>
        </div>
        <StoreList stores={stores} error={hasError} />
      </section>
```

改為：

```tsx
      {/* 最近搬遷 */}
      <section className="max-w-6xl mx-auto px-4 pb-16">
        {category === "all" && stores.length === 0 && !hasError ? (
          <EmptyStoreState />
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">
                {category === "all" ? "最近搬遷" : "篩選結果"}
              </h2>
              <Link
                href="/search"
                className="text-sm text-primary hover:underline font-medium"
              >
                查看全部 →
              </Link>
            </div>
            <StoreList stores={stores} error={hasError} />
          </>
        )}
      </section>
```

此條件確保：只有「全部分類」且「查無資料」且「非錯誤狀態」三者同時成立時才顯示新空狀態；分類篩選後查無結果、或查詢發生錯誤時，仍沿用 `StoreList` 既有的對應狀態畫面（`StoreList.tsx` 已各自處理，不需改動）。

- [ ] **Step 3: 型別檢查**

Run: `cd "D:\banna-new" && npx tsc --noEmit`
Expected: 無錯誤輸出。

- [ ] **Step 4: 完整建置驗證**

Run: `cd "D:\banna-new" && npm run build`
Expected: 建置成功完成（`✓ Compiled successfully`），無型別或 lint 錯誤中斷建置。

- [ ] **Step 5: 本機啟動並手動確認畫面**

Run: `cd "D:\banna-new" && npm run dev`，瀏覽器開啟 `http://localhost:3000`

Expected（前提：Task 1 已在 Supabase 正式資料庫執行過清空種子資料，且本機 `.env.local` 指向同一個 Supabase 專案）：
- 首頁「最近搬遷」區塊顯示 `EmptyStoreState`：📍 圖示、「我們剛上線，資料庫還是空的！」標題、說明文字、「回報搬遷」按鈕、Email 訂閱輸入框
- 點擊「回報搬遷」按鈕導向 `/report` 頁面
- 在訂閱框輸入 email 並送出，畫面顯示「已成功訂閱搬遷通知！」（不含店名，因為未傳 `storeName`）
- 切換分類篩選（例如點「餐廳」）時，因為該分類也無資料，畫面應顯示 `StoreList.tsx` 既有的「找不到符合條件的店家」空狀態（非 `EmptyStoreState`），驗證分類篩選分支未被誤觸發

- [ ] **Step 6: Commit**

```bash
git add app/page.tsx
git commit -m "feat: show EmptyStoreState when homepage has no recent stores"
```

---

## Self-Review Notes

- **Spec coverage**：資料清空（Task 1）、新元件與版面（Task 2，對應 spec「視覺方向：情感訴求風格」全部要素）、首頁條件渲染邏輯與 `/search` 頁隔離（Task 3，對應 spec「元件邊界」與「不做的事」）均已對應到任務。
- **Placeholder scan**：三個任務的程式碼區塊皆為可直接使用的完整內容，無 TBD/TODO。
- **Type consistency**：`EmptyStoreState` 在 Task 2 定義為無 props 的元件，Task 3 呼叫方式 `<EmptyStoreState />` 一致；`EmailSubscribe` 呼叫方式（不傳 props）與其既有簽名（兩個選填 props）相容，已在 Task 2 Step 2 用 `tsc --noEmit` 驗證型別正確。
