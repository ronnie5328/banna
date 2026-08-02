# 安全修復：後臺缺伺服器端驗證 + Email/回報外洩設計

## 背景

一次全站安全審計（`security-review` 技能，2026-08-02）發現兩個緊急問題：

1. **後臺 Server Action 沒有伺服器端身分驗證**——`deleteStore`、`createStore`、`updateStore`、`approveReport`、`rejectReport` 五個函式都直接用 `createClient()` 呼叫 Supabase，唯一的防線是資料庫層級的 RLS 政策。RLS 目前設定正確（`auth.role() = 'authenticated'`），所以現況沒有被實際利用，但這是單點故障——任何一次 RLS 政策失誤（這個專案已發生過兩次）就會變成完全開放的資料庫寫入權限。應用層必須有自己的防線，不能只靠資料庫層。

2. **Email/回報內容正在外洩**——`supabase/005_fix_returning_rls.sql` 給 `anon` 角色的 SELECT policy 條件只用時間窗（`created_at > NOW() - INTERVAL '10 seconds'`），沒有綁定寫入者身分。任何人每隔 5-10 秒輪詢一次公開 API，就能讀到這段時間內*所有人*提交的回報（含 `reporter_email`、`notes`）與訂閱 email，不只是自己剛送出的那一筆。這是正在進行中的資料外洩。

## 範圍

僅修復這兩個問題。不處理審計報告中其餘的中低風險項目（Next.js 版本升級、安全標頭、輸入長度限制、rate limiting、admins 資料表）——這些留到後續輪次。

## 設計

### 修復一：後臺 Server Action 加上伺服器端身分驗證

新增 `lib/require-admin.ts`：

```ts
import { createClient } from "@/lib/supabase/server";

export async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("請先登入");
  return { supabase, user };
}
```

用 `getUser()` 而非 `getSession()`——`getUser()` 會向 Supabase Auth 伺服器重新驗證 JWT 的有效性，`getSession()` 只讀取 cookie 內容、不驗證真偽，容易被偽造的 cookie 繞過。

五個 Server Action 的第一行從 `const supabase = await createClient();` 改為 `const { supabase } = await requireAdmin();`：
- `app/admin/(dashboard)/stores/actions.ts`：`createStore`、`updateStore`、`deleteStore`
- `app/admin/(dashboard)/reports/actions.ts`：`approveReport`、`rejectReport`

未登入時呼叫這些函式會拋出 `Error("請先登入")`。這些函式都是透過 `<form action={...}>` 綁定呼叫（`reports/page.tsx`、`stores/page.tsx` 既有寫法），Next.js 的錯誤處理機制（`app/error.tsx` 或最近的 error boundary）會接住這個拋出的錯誤，不需要額外修改呼叫端的 UI 邏輯。

這個改動是**應用層防線**，跟現有的 RLS 政策（資料庫層防線）疊加，不是取代——兩層防線都要保留，這正是修復的目的：消除「只靠 RLS 單點防禦」的風險。

### 修復二：移除有缺陷的 anon SELECT policy，改用 returning: minimal

**根因**：PostgREST 的 INSERT 預設會做隱含的 `RETURNING *`，這需要呼叫者同時擁有對應的 SELECT 權限才能成功。`005_fix_returning_rls.sql` 為了讓 `anon` 角色的 INSERT 能通過這個限制，加了一條 SELECT policy，但條件設計錯誤（只用時間窗、沒綁定寫入者），導致任何人都能讀到時間窗內所有人的資料。

**修法**：不修補這條有缺陷的政策，而是從根本上取消對它的需求——PostgREST 支援 `Prefer: return=minimal` header，告訴伺服器「不需要回傳寫入的資料列」，此時就不會觸發隱含的 `RETURNING`，因此也不需要任何 SELECT policy。

1. 新增 `supabase/008_remove_anon_time_window_select.sql`：

```sql
DROP POLICY IF EXISTS "relocation_reports_select_own_insert" ON relocation_reports;
DROP POLICY IF EXISTS "subscriptions_select_own_insert" ON subscriptions;
```

這使得 `anon` 角色對 `relocation_reports`、`subscriptions` 完全沒有 SELECT 權限——回到這兩張表原本應有的權限模型（只能 INSERT，不能 SELECT）。

2. 修改前端 insert 呼叫，加上 `returning: "minimal"` 選項：
   - `components/ReportForm.tsx`：`supabase.from("relocation_reports").insert({...}, { returning: "minimal" })`
   - `components/EmailSubscribe.tsx`：`supabase.from("subscriptions").insert({...}, { returning: "minimal" })`

**既有行為保留確認**：兩個元件都用 `error.code === "23505"`（Postgres 的唯一鍵衝突代碼）判斷「重複訂閱/重複提交」，這個判斷邏輯讀的是錯誤物件本身，跟是否有 `RETURNING` 資料列無關，`returning: "minimal"` 不影響這個既有的重複偵測行為。

### 部署順序

這次修復包含程式碼變更（Server Action、前端 insert 呼叫）與資料庫遷移（`008_remove_anon_time_window_select.sql`）。程式碼合併上線後，若資料庫遷移還沒執行，前端的 `returning: "minimal"` 呼叫仍會正常運作（不依賴新政策的存在），只是舊的 SELECT policy 還沒被移除、外洩問題還沒真正解除——所以資料庫遷移必須盡快手動執行（跟先前的 RLS 修復一樣，這是需要人工到 Supabase SQL Editor 執行的步驟，不在自動化部署範圍內）。

### 不做的事

- 不處理 Next.js 版本升級、安全標頭（CSP 等）、輸入長度限制、rate limiting——留到後續輪次
- 不建立 `admins` 資料表或把 RLS 政策綁定到特定管理員 UID——目前 `auth.role() = 'authenticated'` 的模型維持不動
- 不修改 `lib/anti-spam.ts` 的 honeypot 機制
- 不新增自動化測試（專案沒有測試框架，一律用 `npx tsc --noEmit` + `npm run build` + 手動驗證）
