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

### 修復二：移除有缺陷的 anon SELECT policy

**根因**：PostgREST 的 INSERT 預設會做隱含的 `RETURNING *`，這需要呼叫者同時擁有對應的 SELECT 權限才能成功。`005_fix_returning_rls.sql` 為了讓 `anon` 角色的 INSERT 能通過這個限制，加了一條 SELECT policy，但條件設計錯誤（只用時間窗、沒綁定寫入者），導致任何人都能讀到時間窗內所有人的資料。

**已驗證行不通的方案**：原本設計想用 PostgREST 的 `Prefer: return=minimal` header 取消隱含的 `RETURNING`，這樣就不需要任何 SELECT policy。但實際檢查專案使用的 `@supabase/supabase-js@^2.110.8`（`postgrest-js`）原始碼後確認，這個版本的 `.insert()` 第二參數選項物件只支援 `count`、`defaultToNull`，**沒有暴露 `returning` 這個選項**，所以這個方案技術上做不到，不採用。

**修復的核心**：資料外洩的根因只在於那條 SELECT policy 本身，跟寫入路徑是瀏覽器端還是伺服器端無關——直接 `DROP` 掉這條政策即可解決外洩問題。`anon` 的 INSERT policy（`relocation_reports_insert_public`、`subscriptions_insert_public`）維持不變、不動——這個專案沒有 `service_role` key（`lib/supabase/server.ts` 與 `lib/supabase/client.ts` 用的是同一組 `NEXT_PUBLIC_SUPABASE_ANON_KEY`），所以無論寫入邏輯放在瀏覽器端還是 Server Action，實際呼叫 Supabase 時走的都是 `anon` 角色，INSERT 權限本來就得保留才能讓表單繼續運作。

**資料庫端**：新增 `supabase/008_remove_anon_time_window_select.sql`：

```sql
DROP POLICY IF EXISTS "relocation_reports_select_own_insert" ON relocation_reports;
DROP POLICY IF EXISTS "subscriptions_select_own_insert" ON subscriptions;
```

只移除這兩條有缺陷的 SELECT policy，不動 INSERT policy。移除後 `anon` 對這兩張表只剩 INSERT 權限、沒有 SELECT 權限——這正是這兩張表原本該有的權限模型。

**這次不動的部分**：`components/ReportForm.tsx`、`components/EmailSubscribe.tsx` 的寫入邏輯（瀏覽器端直接呼叫 `createClient()` + `.insert()`）維持不變，不改成 Server Action。honeypot／最短填寫時間的防機器人判斷（`lib/anti-spam.ts`）目前仍只在瀏覽器端執行，這個「可被繞過瀏覽器直接呼叫 API」的加固項目留到下一輪處理，不在這次範圍內——這次只解決「任何人都能讀到他人資料」這個外洩問題本身。

### 部署順序

這次修復是純資料庫遷移（`008_remove_anon_time_window_select.sql`），沒有對應的前端程式碼變更——移除那兩條有缺陷的 SELECT policy 就是完整的解方。跟先前的 RLS 修復一樣，這是需要人工到 Supabase SQL Editor 執行的步驟，不在自動化部署範圍內，執行完即可立即解除外洩。

### 不做的事

- 不處理 Next.js 版本升級、安全標頭（CSP 等）、輸入長度限制、rate limiting——留到後續輪次
- 不建立 `admins` 資料表或把 RLS 政策綁定到特定管理員 UID——目前 `auth.role() = 'authenticated'` 的模型維持不動
- 不修改 `lib/anti-spam.ts` 的 honeypot 機制
- 不新增自動化測試（專案沒有測試框架，一律用 `npx tsc --noEmit` + `npm run build` + 手動驗證）
