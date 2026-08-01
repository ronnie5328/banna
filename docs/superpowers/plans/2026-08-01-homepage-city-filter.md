# 首頁縣市快速篩選 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在首頁「類別篩選」區塊新增一個縣市下拉選單，使用者選定縣市後導向 `/search?city=<縣市>`，複用 `/search` 頁既有的完整搜尋與分頁能力。

**Architecture:** 新增獨立元件 `components/CitySelect.tsx`，資料來源直接取用既有的 `TAIWAN_DISTRICTS`（`lib/taiwan-districts.ts`）取縣市清單，不重複定義。選定後用 Next.js 的 `useRouter().push()` 導向 `/search`，不新增任何 API 或資料庫查詢——`/search` 頁與 `lib/queries.ts` 的 `searchStores()` 已支援 `city` 參數。`app/page.tsx` 只需在「類別篩選」section 內加入這個新元件。

**Tech Stack:** Next.js 14 App Router（Client Component）、TypeScript、Tailwind CSS。專案沒有設定任何自動化測試框架（package.json 無 jest/vitest/testing-library，也沒有 test script），驗證方式一律用 `npx tsc --noEmit` + `npm run build` 做靜態檢查，再用手動瀏覽器確認互動行為。

## Global Constraints

- 不合併 `CitySelect` 與既有的 `CityDistrictFilter`（`components/CityDistrictFilter.tsx`）——兩者服務不同頁面、不同互動模型，不勉強共用元件
- 不修改 `/search` 頁、`CityDistrictFilter`、`searchStores()`、資料庫 schema
- 不在首頁做鄉鎮市區篩選，只到縣市層級
- 不改變 `CategoryFilter` 現有的「同頁即時過濾」行為——`CitySelect` 是「跳轉到 /search」的獨立互動，兩者刻意不同調並非缺陷
- 不新增資料庫查詢或 API
- 專案沒有測試框架，一律用 `npx tsc --noEmit` 與 `npm run build` 做靜態檢查 + 手動瀏覽器確認

---

## File Structure

- **Create:** `components/CitySelect.tsx` — 首頁專屬的縣市快速篩選下拉選單，選定後導向 `/search?city=<縣市>`
- **Modify:** `app/page.tsx:45-50`（「類別篩選」section）— 在 `CategoryFilter` 旁加入 `<CitySelect />`

---

### Task 1: 建立 CitySelect 元件

**Files:**
- Create: `components/CitySelect.tsx`

**Interfaces:**
- Consumes: `TAIWAN_DISTRICTS` from `@/lib/taiwan-districts`（`export interface CityDistricts { city: string; districts: string[] }`，`export const TAIWAN_DISTRICTS: CityDistricts[]`，定義於 `lib/taiwan-districts.ts:1-6`）；`useRouter` from `next/navigation`
- Produces: `export default function CitySelect(): JSX.Element`，無 props，供 Task 2 在 `app/page.tsx` 引入使用

- [ ] **Step 1: 建立元件檔案**

```tsx
"use client";

import { useRouter } from "next/navigation";
import { TAIWAN_DISTRICTS } from "@/lib/taiwan-districts";

export default function CitySelect() {
  const router = useRouter();

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const city = e.target.value;
    if (!city) return;
    router.push(`/search?city=${encodeURIComponent(city)}`);
  }

  return (
    <div>
      <label htmlFor="homepage-city-select" className="sr-only">
        依縣市搜尋
      </label>
      <select
        id="homepage-city-select"
        defaultValue=""
        onChange={handleChange}
        className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
      >
        <option value="" disabled>
          選擇縣市
        </option>
        {TAIWAN_DISTRICTS.map((c) => (
          <option key={c.city} value={c.city}>
            {c.city}
          </option>
        ))}
      </select>
    </div>
  );
}
```

- [ ] **Step 2: 型別檢查**

Run: `cd "D:\banna-new" && npx tsc --noEmit`
Expected: 無錯誤輸出（exit code 0）。若報錯，檢查 `@/lib/taiwan-districts` 匯入路徑是否與 `tsconfig.json` 的 path alias 設定一致（應對應到 `lib/taiwan-districts.ts`），以及 `TAIWAN_DISTRICTS` 的 `city` 屬性型別是否為 `string`。

- [ ] **Step 3: Commit**

```bash
git add components/CitySelect.tsx
git commit -m "feat: add CitySelect component for homepage city filter"
```

---

### Task 2: 首頁串接 CitySelect

**Files:**
- Modify: `app/page.tsx:45-50`

**Interfaces:**
- Consumes: `CitySelect` from `@/components/CitySelect`（Task 1 產出，無 props，`<CitySelect />`）
- Produces: 無（頁面層級變更，無下游任務依賴此檔案）

- [ ] **Step 1: 加入 import**

在 `app/page.tsx` 第 8 行（`import EmptyStoreState from "@/components/EmptyStoreState";` 之後）新增：

```tsx
import CitySelect from "@/components/CitySelect";
```

- [ ] **Step 2: 在「類別篩選」區塊加入 CitySelect**

將 `app/page.tsx` 第 45-50 行原本的：

```tsx
      {/* 類別篩選 */}
      <section className="max-w-6xl mx-auto px-4 py-8">
        <Suspense fallback={<div className="h-10 animate-pulse bg-gray-100 rounded-full max-w-md mx-auto" />}>
          <CategoryFilter active={category} basePath="/" />
        </Suspense>
      </section>
```

改為：

```tsx
      {/* 類別篩選 */}
      <section className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Suspense fallback={<div className="h-10 animate-pulse bg-gray-100 rounded-full max-w-md mx-auto" />}>
            <CategoryFilter active={category} basePath="/" />
          </Suspense>
          <CitySelect />
        </div>
      </section>
```

`CitySelect` 不需要 `Suspense` 包裹——它不讀取 `searchParams`／`useSearchParams`，只在使用者操作時才呼叫 `router.push`，沒有會在首次渲染時 suspend 的資料依賴。

- [ ] **Step 3: 型別檢查**

Run: `cd "D:\banna-new" && npx tsc --noEmit`
Expected: 無錯誤輸出。

- [ ] **Step 4: 完整建置驗證**

Run: `cd "D:\banna-new" && npm run build`
Expected: 建置成功完成（`✓ Compiled successfully`），無型別或 lint 錯誤中斷建置。

- [ ] **Step 5: 本機啟動並手動確認畫面與導航行為**

Run: `cd "D:\banna-new" && npm run dev`，瀏覽器開啟 `http://localhost:3000`

Expected:
- 首頁「類別篩選」區塊旁（或下方，視版面換行而定）出現一個縣市下拉選單，預設顯示「選擇縣市」
- 下拉選單列出 22 個縣市選項（台北市、新北市、桃園市...等，與 `lib/taiwan-districts.ts` 中 `TAIWAN_DISTRICTS` 的縣市清單一致）
- 選擇任一縣市（例如「台中市」）後，瀏覽器立即導向 `http://localhost:3000/search?city=%E5%8F%B0%E4%B8%AD%E5%B8%82`（即 URL 編碼後的「台中市」）
- 導向後的 `/search` 頁面正確顯示「新址位於 台中市」的篩選文字（沿用 `app/search/page.tsx` 既有邏輯），且該頁的 `CityDistrictFilter` 元件（縣市/鄉鎮下拉選單）也正確預選了「台中市」
- 切換回首頁，確認 `CategoryFilter` 的類別篩選標籤仍正常運作（同頁即時切換，不受這次變更影響）

- [ ] **Step 6: Commit**

```bash
git add app/page.tsx
git commit -m "feat: wire CitySelect into homepage category filter section"
```

---

## Self-Review Notes

- **Spec coverage**：新元件與其資料來源、放置位置、導航行為（Task 1 + Task 2）、與 `CategoryFilter` 互動差異的刻意設計（Task 2 Step 2 註解 + 手動驗證涵蓋）、不修改 `/search`／`CityDistrictFilter`／`searchStores()`（兩個任務的檔案範圍都未觸及這些檔案）均已對應到任務。
- **Placeholder scan**：兩個任務的程式碼區塊皆為可直接使用的完整內容，無 TBD/TODO。
- **Type consistency**：`CitySelect` 在 Task 1 定義為無 props 的元件，Task 2 呼叫方式 `<CitySelect />` 一致；`TAIWAN_DISTRICTS` 的 `city: string` 欄位用法與既有 `CityDistrictFilter.tsx:20`（`TAIWAN_DISTRICTS.find((c) => c.city === city)`）的用法一致，未引入新的型別假設。
