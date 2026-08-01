# 後臺儀表板總覽 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把 `/admin` 首頁從單純 redirect 到 `/admin/reports`，改成顯示四張統計卡片（店家總數、待審核回報數、累計 Email 訂閱人數、本週新增回報數）的儀表板頁面，並在後臺導覽列加入對應入口。

**Architecture:** 新增純展示元件 `components/admin/StatCard.tsx`，`app/admin/(dashboard)/page.tsx` 用四個獨立的 Supabase `count: "exact", head: true` 查詢（沿用 `lib/queries.ts:55` 既有模式）取得統計數字，各自獨立查詢、各自獨立處理錯誤，用四個 `<StatCard />` 排版呈現。`app/admin/(dashboard)/layout.tsx` 的導覽列加入「總覽」連結。

**Tech Stack:** Next.js 14 App Router（Server Component）、TypeScript、Tailwind CSS、Supabase（`@/lib/supabase/server` 的 `createClient()`）。專案沒有設定任何自動化測試框架（package.json 無 jest/vitest/testing-library，也沒有 test script），驗證方式一律用 `npx tsc --noEmit` + `npm run build` 做靜態檢查，再用手動瀏覽器確認（含登入態）。

## Global Constraints

- 不做圖表、趨勢線或視覺化——純數字卡片
- 不修改 `/admin/reports`、`/admin/stores` 既有頁面邏輯或其 Server Actions
- 不新增資料庫欄位、資料表或 API route——四項統計都是對既有三張表（`stores`、`relocation_reports`、`subscriptions`）的 `COUNT` 查詢
- 不做即時更新（無 WebSocket/輪詢）——頁面載入時查詢一次，符合 Next.js Server Component 的既有渲染模式
- 任一統計查詢失敗時，該張卡片顯示「載入失敗」而非讓整頁噴錯——四個查詢互相獨立
- 「本週新增回報數」用過去 7 天（`created_at >= NOW() - 7 days`），不篩選 `status`，涵蓋所有新提交的回報
- 專案沒有測試框架，一律用 `npx tsc --noEmit` 與 `npm run build` 做靜態檢查 + 手動瀏覽器確認

---

## File Structure

- **Create:** `components/admin/StatCard.tsx` — 純展示用統計卡片元件，接收數字/標籤/錯誤狀態
- **Modify:** `app/admin/(dashboard)/page.tsx` — 從 `redirect("/admin/reports")` 改為渲染儀表板頁面，內含四項獨立的 count 查詢
- **Modify:** `app/admin/(dashboard)/layout.tsx:22-30`（導覽列）— 新增「總覽」連結，指向 `/admin`，排在「回報審核」之前

---

### Task 1: 建立 StatCard 元件

**Files:**
- Create: `components/admin/StatCard.tsx`

**Interfaces:**
- Consumes: 無外部依賴，純 props 元件
- Produces: `export default function StatCard(props: StatCardProps): JSX.Element`，其中：
  ```ts
  interface StatCardProps {
    label: string;
    value: number | string;
    error?: boolean;
  }
  ```
  供 Task 2 在 `app/admin/(dashboard)/page.tsx` 引入使用，呼叫方式為 `<StatCard label="店家總數" value={storeCount} error={storeCountError} />`

- [ ] **Step 1: 建立元件檔案**

```tsx
interface StatCardProps {
  label: string;
  value: number | string;
  error?: boolean;
}

export default function StatCard({ label, value, error = false }: StatCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
      <p className="text-sm text-gray-500 mb-1">{label}</p>
      {error ? (
        <p className="text-red-500 text-sm">載入失敗</p>
      ) : (
        <p className="text-3xl font-bold text-gray-900">{value}</p>
      )}
    </div>
  );
}
```

- [ ] **Step 2: 型別檢查**

Run: `cd "D:\banna-new" && npx tsc --noEmit`
Expected: 無錯誤輸出（exit code 0）。

- [ ] **Step 3: Commit**

```bash
git add components/admin/StatCard.tsx
git commit -m "feat: add StatCard component for admin dashboard"
```

---

### Task 2: 儀表板頁面串接四項統計查詢

**Files:**
- Modify: `app/admin/(dashboard)/page.tsx`（目前僅 5 行，整份改寫）

**Interfaces:**
- Consumes: `StatCard` from `@/components/admin/StatCard`（Task 1 產出，`{ label: string; value: number | string; error?: boolean }`）；`createClient` from `@/lib/supabase/server`（既有函式，`async function createClient()`，回傳 Supabase client，`app/admin/(dashboard)/stores/page.tsx:2,12` 已有使用範例）
- Produces: 無下游任務依賴此檔案內容，但 Task 3 的手動驗證會實際載入這個頁面

- [ ] **Step 1: 改寫頁面檔案**

將 `app/admin/(dashboard)/page.tsx` 目前的內容：

```tsx
import { redirect } from "next/navigation";

export default function AdminIndexPage() {
  redirect("/admin/reports");
}
```

整份替換為：

```tsx
import { createClient } from "@/lib/supabase/server";
import StatCard from "@/components/admin/StatCard";

export const metadata = {
  title: "總覽 — Banna 後台",
};

export default async function AdminIndexPage() {
  const supabase = await createClient();

  const [storeResult, pendingResult, subscriptionResult, weeklyResult] = await Promise.all([
    supabase.from("stores").select("*", { count: "exact", head: true }),
    supabase
      .from("relocation_reports")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase.from("subscriptions").select("*", { count: "exact", head: true }),
    supabase
      .from("relocation_reports")
      .select("*", { count: "exact", head: true })
      .gte("created_at", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()),
  ]);

  return (
    <div>
      <h1 className="text-xl font-bold text-gray-900 mb-6">總覽</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="店家總數"
          value={storeResult.count ?? 0}
          error={!!storeResult.error}
        />
        <StatCard
          label="待審核回報數"
          value={pendingResult.count ?? 0}
          error={!!pendingResult.error}
        />
        <StatCard
          label="累計 Email 訂閱人數"
          value={subscriptionResult.count ?? 0}
          error={!!subscriptionResult.error}
        />
        <StatCard
          label="本週新增回報數"
          value={weeklyResult.count ?? 0}
          error={!!weeklyResult.error}
        />
      </div>
    </div>
  );
}
```

四項查詢用 `Promise.all` 平行送出（互不依賴，符合「各自獨立查詢」的約束），任一查詢的 `error` 不為 null 時對應卡片顯示「載入失敗」，其餘卡片正常顯示各自的 `count`。

- [ ] **Step 2: 型別檢查**

Run: `cd "D:\banna-new" && npx tsc --noEmit`
Expected: 無錯誤輸出。若報錯，檢查 `supabase.from(...).select("*", { count: "exact", head: true })` 的回傳型別是否含 `count: number | null` 與 `error: PostgrestError | null`（與 `lib/queries.ts:55,73-77` 的既有用法一致）。

- [ ] **Step 3: 完整建置驗證**

Run: `cd "D:\banna-new" && npm run build`
Expected: 建置成功完成（`✓ Compiled successfully`），無型別或 lint 錯誤中斷建置。

- [ ] **Step 4: Commit**

```bash
git add "app/admin/(dashboard)/page.tsx"
git commit -m "feat: replace admin index redirect with dashboard stats page"
```

---

### Task 3: 導覽列加入總覽入口並手動驗證整體流程

**Files:**
- Modify: `app/admin/(dashboard)/layout.tsx:22-30`

**Interfaces:**
- Consumes: 無新介面，純 JSX 修改
- Produces: 無下游任務依賴

- [ ] **Step 1: 在導覽列加入「總覽」連結**

將 `app/admin/(dashboard)/layout.tsx` 第 22-30 行原本的：

```tsx
          <nav aria-label="後台導覽" className="flex items-center gap-4">
            <span className="font-bold text-primary">Banna 後台</span>
            <Link href="/admin/reports" className="text-sm text-gray-600 hover:text-primary transition-colors">
              回報審核
            </Link>
            <Link href="/admin/stores" className="text-sm text-gray-600 hover:text-primary transition-colors">
              店家管理
            </Link>
          </nav>
```

改為（在「回報審核」之前插入「總覽」連結）：

```tsx
          <nav aria-label="後台導覽" className="flex items-center gap-4">
            <span className="font-bold text-primary">Banna 後台</span>
            <Link href="/admin" className="text-sm text-gray-600 hover:text-primary transition-colors">
              總覽
            </Link>
            <Link href="/admin/reports" className="text-sm text-gray-600 hover:text-primary transition-colors">
              回報審核
            </Link>
            <Link href="/admin/stores" className="text-sm text-gray-600 hover:text-primary transition-colors">
              店家管理
            </Link>
          </nav>
```

- [ ] **Step 2: 型別檢查與完整建置驗證**

Run: `cd "D:\banna-new" && npx tsc --noEmit && npm run build`
Expected: 兩者皆無錯誤，建置成功完成。

- [ ] **Step 3: 本機啟動並手動確認整體流程**

Run: `cd "D:\banna-new" && npm run dev`，瀏覽器開啟 `http://localhost:3000/admin`

Expected（需要先用既有的管理員帳號登入 `/admin/login`，若尚未登入會被導向登入頁）：
- 登入後開啟 `http://localhost:3000/admin`，不再被 redirect 到 `/admin/reports`，而是直接顯示「總覽」頁面
- 頁面顯示四張統計卡片：店家總數、待審核回報數、累計 Email 訂閱人數、本週新增回報數，數字為非負整數（`0` 也是合理值，不代表錯誤）
- 導覽列最左側（Logo 右邊）出現「總覽」連結，點擊後留在 `/admin` 頁面
- 點擊「回報審核」「店家管理」連結，兩個既有頁面功能正常，未受此次變更影響
- 手動在瀏覽器切到無痕模式（未登入狀態）造訪 `http://localhost:3000/admin`，應被導向 `/admin/login`（驗證 `layout.tsx` 既有的登入保護邏輯未被破壞）

- [ ] **Step 4: Commit**

```bash
git add "app/admin/(dashboard)/layout.tsx"
git commit -m "feat: add overview link to admin nav"
```

---

## Self-Review Notes

- **Spec coverage**：四項統計數字（Task 2）、`StatCard` 錯誤處理介面（Task 1 + Task 2 各自獨立查詢與 `error` 判斷）、導覽入口（Task 3）、不影響既有頁面（三個任務的檔案範圍皆未觸及 `/admin/reports`、`/admin/stores` 的邏輯檔案）均已對應到任務。
- **Placeholder scan**：三個任務的程式碼區塊皆為可直接使用的完整內容，無 TBD/TODO。
- **Type consistency**：`StatCard` 在 Task 1 定義 `value: number | string`（容許 `count` 可能為 `number` 或查詢失敗時的預設值），Task 2 呼叫時一律傳入 `number`（`storeResult.count ?? 0` 等），型別相容；`error` 皆為 `boolean`，Task 2 用 `!!result.error` 明確轉型，避免 `PostgrestError | null` 直接傳入非 boolean 型別的 prop。
