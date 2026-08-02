# 安全修復：後臺缺伺服器端驗證 + Email/回報外洩 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 修復兩個安全審計發現的緊急問題：(1) 後臺五個 Server Action 沒有伺服器端身分驗證，只靠資料庫 RLS 政策防護；(2) `anon` 角色能讀到所有人 10 秒內提交的回報與訂閱 email，造成資料外洩。

**Architecture:** 修復一新增 `lib/require-admin.ts` 的 `requireAdmin()` 輔助函式，五個既有 Server Action 在函式開頭改用它取代原本的 `createClient()` 呼叫，形成應用層防線疊加在既有的資料庫層 RLS 防線之上。修復二是純資料庫遷移——新增一支 SQL 檔案移除兩條有缺陷的 SELECT policy，不涉及任何前端程式碼變更。

**Tech Stack:** Next.js 14 App Router（Server Actions）、TypeScript、Supabase（`@supabase/ssr`）。專案沒有設定任何自動化測試框架，驗證方式一律用 `npx tsc --noEmit` + `npm run build`，再用手動瀏覽器確認（含登入態與未登入態的行為差異）。

## Global Constraints

- 用 `getUser()` 而非 `getSession()`——`getUser()` 向 Supabase Auth 伺服器重新驗證 JWT，`getSession()` 只信任 cookie 內容，可被偽造
- 未登入呼叫受保護的 Server Action 時拋出 `Error("請先登入")`，交由既有的 Next.js 錯誤處理機制（`app/error.tsx`）接住，不修改任何呼叫端的 UI 邏輯
- 修復二只移除 `relocation_reports_select_own_insert`、`subscriptions_select_own_insert` 這兩條 SELECT policy，`anon` 的 INSERT policy（`relocation_reports_insert_public`、`subscriptions_insert_public`）維持不變
- 不修改 `components/ReportForm.tsx`、`components/EmailSubscribe.tsx` 的寫入邏輯，不改成 Server Action——這次範圍只解決外洩問題本身
- 不處理 Next.js 版本升級、安全標頭、輸入長度限制、rate limiting、admins 資料表——留到後續輪次
- 專案沒有測試框架，一律用 `npx tsc --noEmit` 與 `npm run build` 做靜態檢查 + 手動瀏覽器確認

---

## File Structure

- **Create:** `lib/require-admin.ts` — 匯出 `requireAdmin()`，供五個後臺 Server Action 呼叫
- **Modify:** `app/admin/(dashboard)/stores/actions.ts` — `createStore`、`updateStore`、`deleteStore` 加上身分驗證
- **Modify:** `app/admin/(dashboard)/reports/actions.ts` — `approveReport`、`rejectReport` 加上身分驗證
- **Create:** `supabase/008_remove_anon_time_window_select.sql` — 移除有缺陷的 SELECT policy

---

### Task 1: requireAdmin 輔助函式

**Files:**
- Create: `lib/require-admin.ts`

**Interfaces:**
- Consumes: `createClient` from `@/lib/supabase/server`（既有函式，`async function createClient()`，回傳 Supabase server client，見 `lib/supabase/server.ts:4`）
- Produces: `export async function requireAdmin(): Promise<{ supabase: Awaited<ReturnType<typeof createClient>>; user: NonNullable<Awaited<ReturnType<Awaited<ReturnType<typeof createClient>>["auth"]["getUser"]>>["data"]["user"]> }>`，供 Task 2、Task 3 的五個 Server Action 呼叫，呼叫方式為 `const { supabase } = await requireAdmin();`

- [ ] **Step 1: 建立輔助函式檔案**

```ts
import { createClient } from "@/lib/supabase/server";

export async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("請先登入");
  }

  return { supabase, user };
}
```

- [ ] **Step 2: 型別檢查**

Run: `cd "D:\banna-new" && npx tsc --noEmit`
Expected: 無錯誤輸出（exit code 0）。

- [ ] **Step 3: Commit**

```bash
git add lib/require-admin.ts
git commit -m "feat: add requireAdmin helper for server-side auth checks"
```

---

### Task 2: 店家管理 Server Action 加上身分驗證

**Files:**
- Modify: `app/admin/(dashboard)/stores/actions.ts`

**Interfaces:**
- Consumes: `requireAdmin` from `@/lib/require-admin`（Task 1 產出，`async function requireAdmin(): Promise<{ supabase: ...; user: ... }>`）
- Produces: 無下游任務依賴

- [ ] **Step 1: 加入 import 並替換三處 client 建立方式**

在 `app/admin/(dashboard)/stores/actions.ts` 第 5 行（`import { createClient } from "@/lib/supabase/server";`）改為：

```ts
import { requireAdmin } from "@/lib/require-admin";
```

將第 20-22 行（`createStore` 函式開頭）：

```ts
export async function createStore(formData: FormData) {
  const input = parseStoreForm(formData);
  const supabase = await createClient();
```

改為：

```ts
export async function createStore(formData: FormData) {
  const input = parseStoreForm(formData);
  const { supabase } = await requireAdmin();
```

將第 44-46 行（`updateStore` 函式開頭）：

```ts
export async function updateStore(storeId: string, formData: FormData) {
  const input = parseStoreForm(formData);
  const supabase = await createClient();
```

改為：

```ts
export async function updateStore(storeId: string, formData: FormData) {
  const input = parseStoreForm(formData);
  const { supabase } = await requireAdmin();
```

將第 72-73 行（`deleteStore` 函式開頭）：

```ts
export async function deleteStore(storeId: string) {
  const supabase = await createClient();
```

改為：

```ts
export async function deleteStore(storeId: string) {
  const { supabase } = await requireAdmin();
```

`parseStoreForm` 這個純函式（第 8-18 行）不受影響，維持不動。

- [ ] **Step 2: 型別檢查**

Run: `cd "D:\banna-new" && npx tsc --noEmit`
Expected: 無錯誤輸出。若報錯提及 `createClient` 未使用或未定義，確認第 5 行的 import 已正確替換、且檔案中沒有殘留其他直接呼叫 `createClient()` 的地方。

- [ ] **Step 3: 完整建置驗證**

Run: `cd "D:\banna-new" && npm run build`
Expected: 建置成功完成（`✓ Compiled successfully`）。

- [ ] **Step 4: Commit**

```bash
git add "app/admin/(dashboard)/stores/actions.ts"
git commit -m "fix: require admin auth in store management server actions"
```

---

### Task 3: 回報審核 Server Action 加上身分驗證

**Files:**
- Modify: `app/admin/(dashboard)/reports/actions.ts`

**Interfaces:**
- Consumes: `requireAdmin` from `@/lib/require-admin`（Task 1 產出）
- Produces: 無下游任務依賴

- [ ] **Step 1: 加入 import 並替換兩處 client 建立方式**

在 `app/admin/(dashboard)/reports/actions.ts` 第 4 行（`import { createClient } from "@/lib/supabase/server";`）改為：

```ts
import { requireAdmin } from "@/lib/require-admin";
```

將第 6-7 行（`approveReport` 函式開頭）：

```ts
export async function approveReport(reportId: string) {
  const supabase = await createClient();
```

改為：

```ts
export async function approveReport(reportId: string) {
  const { supabase } = await requireAdmin();
```

將第 47-48 行（`rejectReport` 函式開頭）：

```ts
export async function rejectReport(reportId: string) {
  const supabase = await createClient();
```

改為：

```ts
export async function rejectReport(reportId: string) {
  const { supabase } = await requireAdmin();
```

- [ ] **Step 2: 型別檢查**

Run: `cd "D:\banna-new" && npx tsc --noEmit`
Expected: 無錯誤輸出。

- [ ] **Step 3: 完整建置驗證**

Run: `cd "D:\banna-new" && npm run build`
Expected: 建置成功完成。

- [ ] **Step 4: 手動驗證未登入與已登入行為**

若手邊有管理員帳號，Run: `cd "D:\banna-new" && npm run dev`，用瀏覽器兩種狀態測試：

1. **未登入**：直接開啟無痕視窗造訪 `http://localhost:3000/admin/reports`，應被導向 `/admin/login`（既有的 `layout.tsx` 導覽保護，這次改動不影響這一層）
2. **已登入**：登入管理員帳號後，在 `/admin/reports` 對一筆待審核回報點擊「核准上架」或「拒絕」，操作應正常完成、頁面正確更新（沒有出現「請先登入」錯誤）；同樣在 `/admin/stores` 測試新增/編輯/刪除店家，操作應正常完成

若沒有管理員帳號可供測試，至少完成 Step 2、Step 3 的靜態驗證，並在報告中明確註記這一步驟未能執行、需要人工確認。

- [ ] **Step 5: Commit**

```bash
git add "app/admin/(dashboard)/reports/actions.ts"
git commit -m "fix: require admin auth in report review server actions"
```

---

### Task 4: 移除有缺陷的 anon SELECT policy

**Files:**
- Create: `supabase/008_remove_anon_time_window_select.sql`

**Interfaces:**
- Consumes: 無外部依賴（純 SQL，操作既有的 `relocation_reports`、`subscriptions` 表）
- Produces: 無程式介面。副作用是移除 Supabase 正式資料庫中兩條有缺陷的 RLS SELECT policy。

- [ ] **Step 1: 撰寫遷移檔案**

```sql
-- ============================================================
-- 移除有缺陷的 anon 時間窗 SELECT policy（資料外洩修復）
-- ============================================================
-- 背景：005_fix_returning_rls.sql 為了讓 PostgREST 的隱含 RETURNING
-- 能通過，給 anon 角色加了一條 SELECT policy：
--   USING (created_at > NOW() - INTERVAL '10 seconds')
-- 這個條件只用時間窗，沒有綁定「是誰寫的」，導致任何人每隔
-- 5-10 秒輪詢一次公開 API，就能讀到這段時間內「所有人」提交的
-- 回報內容（含 reporter_email、notes）與訂閱 email，而不只是自己
-- 剛送出的那一筆。這是正在進行中的資料外洩。
--
-- 修法：直接移除這兩條政策。移除後 anon 對這兩張表完全沒有
-- SELECT 權限——這正是這兩張表原本該有的權限模型（只能 INSERT，
-- 不能讀取）。anon 的 INSERT policy 不受影響，表單送出功能維持
-- 正常運作。
--
-- 已知副作用：移除這條 SELECT policy 後，PostgREST 對 INSERT 的
-- 隱含 RETURNING 會因為缺少 SELECT 權限而失敗，導致前端的
-- supabase.from(...).insert() 呼叫收到 401 RLS violation 錯誤，
-- 即使實際上資料已寫入成功。這個問題留待下一輪修復處理（改走
-- Server Action 或升級 supabase-js 版本以支援 returning: minimal），
-- 這次修復刻意接受這個已知的權衡，因為外洩是正在進行中的資料
-- 洩漏，優先程度高於「提交成功但顯示失敗訊息」這個使用者體驗問題。
--
-- 執行方式：Supabase Dashboard → SQL Editor → 貼上整份執行。
-- ============================================================

DROP POLICY IF EXISTS "relocation_reports_select_own_insert" ON relocation_reports;
DROP POLICY IF EXISTS "subscriptions_select_own_insert" ON subscriptions;

-- ============================================================
-- 驗證：執行完上面兩段後，用下面查詢確認這兩條 policy 已消失
-- ============================================================
SELECT tablename, policyname, cmd, roles, qual
FROM pg_policies
WHERE tablename IN ('relocation_reports', 'subscriptions')
ORDER BY tablename, cmd, policyname;

-- 預期結果：
-- relocation_reports 應只剩 INSERT（anon,authenticated）、
--   SELECT（authenticated，admin 用）、UPDATE（authenticated，admin 用）
-- subscriptions 應只剩 INSERT（anon,authenticated）
-- 兩張表都不應再出現 roles={anon} 的 SELECT policy
```

- [ ] **Step 2: Commit**

```bash
git add supabase/008_remove_anon_time_window_select.sql
git commit -m "fix: remove flawed anon time-window SELECT policy (data leak)"
```

---

## Self-Review Notes

- **Spec coverage**：修復一（`requireAdmin` + 五個 Server Action，Task 1-3）、修復二（移除 SELECT policy，Task 4）均已對應到任務。spec 中「不做的事」列出的項目（Server Action 改寫表單、Next.js 升級、安全標頭等）皆未出現在任何任務的檔案範圍中。
- **Placeholder scan**：四個任務的程式碼區塊皆為可直接使用的完整內容，無 TBD/TODO。Task 4 的 SQL 註解明確記錄了「移除 SELECT policy 後 INSERT 的隱含 RETURNING 會失敗」這個已知副作用及其權衡理由，不是模糊的待辦事項。
- **Type consistency**：`requireAdmin()` 在 Task 1 定義回傳 `{ supabase, user }`，Task 2、Task 3 皆用 `const { supabase } = await requireAdmin();` 解構，型別一致；`supabase` 變數在後續程式碼中的用法（`.from("stores").insert(...)` 等）與原本 `createClient()` 回傳值的用法完全相同，因為 `requireAdmin()` 內部就是呼叫同一個 `createClient()`，型別不變。
- **已知風險留待人工判斷**：Task 4 的 SQL 註解裡明確指出「移除 SELECT policy 後，表單前端會收到 RLS 錯誤訊息，即使資料寫入成功」——這是這次修法的已知副作用，不是計畫疏漏。若使用者對此權衡有疑慮，應在執行 SQL 前提出討論，而非在實作階段才發現。
