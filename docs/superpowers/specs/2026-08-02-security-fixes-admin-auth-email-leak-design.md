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

### 修復二：移除有缺陷的 anon SELECT policy，並把寫入改走 Server Action 加固防機器人

**根因**：PostgREST 的 INSERT 預設會做隱含的 `RETURNING *`，這需要呼叫者同時擁有對應的 SELECT 權限才能成功。`005_fix_returning_rls.sql` 為了讓 `anon` 角色的 INSERT 能通過這個限制，加了一條 SELECT policy，但條件設計錯誤（只用時間窗、沒綁定寫入者），導致任何人都能讀到時間窗內所有人的資料。

**已驗證行不通的方案**：原本設計想用 PostgREST 的 `Prefer: return=minimal` header 取消隱含的 `RETURNING`，這樣就不需要任何 SELECT policy。但實際檢查專案使用的 `@supabase/supabase-js@^2.110.8`（`postgrest-js`）原始碼後確認，這個版本的 `.insert()` 第二參數選項物件只支援 `count`、`defaultToNull`，**沒有暴露 `returning` 這個選項**，所以這個方案技術上做不到，不採用。

**修復的核心**：資料外洩的根因只在於那條 SELECT policy 本身，跟寫入路徑是瀏覽器端還是伺服器端無關——直接 `DROP` 掉這條政策即可解決外洩問題。`anon` 的 INSERT policy（`relocation_reports_insert_public`、`subscriptions_insert_public`）維持不變、不動——這個專案沒有 `service_role` key（`lib/supabase/server.ts` 與 `lib/supabase/client.ts` 用的是同一組 `NEXT_PUBLIC_SUPABASE_ANON_KEY`），所以無論寫入邏輯放在瀏覽器端還是 Server Action，實際呼叫 Supabase 時走的都是 `anon` 角色，INSERT 權限本來就得保留才能讓表單繼續運作。

**資料庫端**：新增 `supabase/008_remove_anon_time_window_select.sql`：

```sql
DROP POLICY IF EXISTS "relocation_reports_select_own_insert" ON relocation_reports;
DROP POLICY IF EXISTS "subscriptions_select_own_insert" ON subscriptions;
```

只移除這兩條有缺陷的 SELECT policy，不動 INSERT policy。移除後 `anon` 對這兩張表只剩 INSERT 權限、沒有 SELECT 權限——這正是這兩張表原本該有的權限模型。

**額外加固（同一批修復順便處理，屬於這次範圍而非留待下一輪）**：目前 `lib/anti-spam.ts` 的 honeypot／最短填寫時間判斷只在瀏覽器端的 `handleSubmit` 執行，繞過瀏覽器直接呼叫 PostgREST API 就能跳過這層防護。既然要動這兩個表單的寫入邏輯，順手把寫入改成呼叫 Server Action、並把 `isLikelySpam` 判斷移到伺服器端執行，讓這層防護對繞過瀏覽器的請求也有效：

**新增檔案**：
- `app/report/actions.ts`：新增 `submitReport(formData: FormData)` Server Action。內部依序執行：(1) honeypot／時間檢查（`isLikelySpam`，疑似機器人時直接回傳 `{ success: true }`、不寫入資料庫，維持現有「假裝成功」的行為）、(2) 欄位驗證（重用 `lib/validate-report.ts` 的 `validateReportForm`）、(3) 用伺服器端 `createClient()`（`lib/supabase/server.ts`）寫入 `relocation_reports`。回傳 `{ success: boolean; errors?: ReportFormErrors; message?: string }`
- `app/store/[id]/actions.ts`：新增 `subscribeEmail(formData: FormData)` Server Action，供店家詳情頁與首頁共用的 `EmailSubscribe` 元件呼叫（全站訂閱時 `storeId` 傳空字串或不傳）。內部依序執行防機器人檢查 → email 格式驗證（重用 `lib/validate-email.ts`）→ 寫入 `subscriptions`。回傳 `{ success: boolean; message: string }`

**修改既有檔案**：
- `components/ReportForm.tsx`：`handleSubmit` 改為呼叫 `submitReport(formData)` 並依回傳值更新 UI 狀態，移除原本瀏覽器端 `createClient()`（`lib/supabase/client.ts`）與 `supabase.from(...).insert()` 的程式碼，移除本地對 `isLikelySpam` 的呼叫（改由 Server Action 內部判斷）。honeypot 的 `<input>` 欄位本身保留在表單上，值透過 `FormData` 一併送給 Server Action
- `components/EmailSubscribe.tsx`：`handleSubmit` 改為呼叫 `subscribeEmail(formData)`，同樣移除瀏覽器端直接 insert 的程式碼與本地的 `isLikelySpam` 呼叫，honeypot 欄位保留

**既有行為保留確認**：
- 重複訂閱偵測（原本判斷 `error.code === "23505"`）在 Server Action 內同樣捕捉這個 Postgres 錯誤代碼，並透過回傳值告知前端顯示「您已訂閱過了！」，UI 端使用者體驗不變
- 「疑似機器人時假裝成功」的行為在 Server Action 內部同樣實作，維持不變

### 部署順序

這次修復包含程式碼變更（Server Action、表單元件）與資料庫遷移（`008_remove_anon_time_window_select.sql`）。兩者互不依賴——即使資料庫遷移還沒執行，改走 Server Action 的表單一樣能正常寫入（INSERT policy 沒有變動）；即使程式碼還沒部署，執行資料庫遷移本身就能立即解除外洩（移除 SELECT policy 是外洩問題的完整解方，不需要等程式碼一起上線）。因此資料庫遷移可以、也應該儘快單獨執行——跟先前的 RLS 修復一樣，這是需要人工到 Supabase SQL Editor 執行的步驟，不在自動化部署範圍內。

### 不做的事

- 不處理 Next.js 版本升級、安全標頭（CSP 等）、輸入長度限制、rate limiting——留到後續輪次
- 不建立 `admins` 資料表或把 RLS 政策綁定到特定管理員 UID——目前 `auth.role() = 'authenticated'` 的模型維持不動
- 不修改 `lib/anti-spam.ts` 的 honeypot 機制
- 不新增自動化測試（專案沒有測試框架，一律用 `npx tsc --noEmit` + `npm run build` + 手動驗證）
