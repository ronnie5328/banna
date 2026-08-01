# SEO 基礎設施 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 補齊 `robots.txt`、動態 `sitemap.xml`、店家詳情頁的 `LocalBusiness` JSON-LD 結構化資料，並在根 layout 加入 `metadataBase`，讓搜尋引擎能正確爬取、索引網站並理解店家頁的結構化內容。

**Architecture:** 用 Next.js 14 App Router 的內建特殊檔案（`app/robots.ts`、`app/sitemap.ts`）產生 `robots.txt` 與 `sitemap.xml`，不需要額外路由或 API。sitemap 的店家頁清單透過新增到 `lib/queries.ts` 的 `getAllStoreIds()` 動態查詢 Supabase，沿用既有的 `createClient()` + 錯誤降級（查詢失敗回傳空陣列，不讓 sitemap 整個掛掉）慣例。JSON-LD 直接寫在 `app/store/[id]/page.tsx` 的 JSX 裡，不新增元件檔案。

**Tech Stack:** Next.js 14 App Router（`MetadataRoute.Robots`、`MetadataRoute.Sitemap` 型別）、TypeScript、Supabase。專案沒有設定任何自動化測試框架，驗證方式一律用 `npx tsc --noEmit` + `npm run build`，再用手動瀏覽器確認實際輸出內容（`/robots.txt`、`/sitemap.xml` 頁面原始內容、店家頁的 `<script type="application/ld+json">` 標籤）。

## Global Constraints

- 正式網域固定為 `https://www.banna.tw`，`metadataBase`、sitemap、JSON-LD 皆以此為準
- `robots.txt` 排除 `/admin`（後臺不應被索引）
- sitemap 動態查詢 `stores` 表；查詢失敗時降級為只回傳固定路徑（`/`、`/search`、`/report`），不讓整個 sitemap 生成失敗
- 不做圖片 sitemap 或多語系（hreflang）sitemap
- 不修改既有 `generateMetadata` 的 OG/Twitter 邏輯，只新增 JSON-LD 作為額外的結構化資料層
- 不處理 Google Search Console 或其他外部平台的驗證/提交步驟——那些是使用者自行操作的部署後步驟
- 專案沒有測試框架，一律用 `npx tsc --noEmit` 與 `npm run build` 做靜態檢查 + 手動瀏覽器確認

---

## File Structure

- **Modify:** `app/layout.tsx` — `metadata` 物件新增 `metadataBase`
- **Create:** `app/robots.ts` — 回傳 `MetadataRoute.Robots`，允許全站爬取、排除 `/admin`
- **Modify:** `lib/queries.ts` — 新增 `getAllStoreIds()` 供 sitemap 使用
- **Create:** `app/sitemap.ts` — 回傳 `MetadataRoute.Sitemap`，固定路徑 + 動態店家頁
- **Modify:** `app/store/[id]/page.tsx` — 新增 JSON-LD `<script>` 標籤

---

### Task 1: metadataBase 與 robots.txt

**Files:**
- Modify: `app/layout.tsx:13-16`
- Create: `app/robots.ts`

**Interfaces:**
- Consumes: 無外部依賴
- Produces: 無下游任務依賴（`app/sitemap.ts` 在 Task 3 會引用同樣的網域字串 `https://www.banna.tw`，但不直接 import 這個檔案的任何 export）

- [ ] **Step 1: 在根 layout 加入 metadataBase**

將 `app/layout.tsx` 第 13-16 行原本的：

```tsx
export const metadata: Metadata = {
  title: "Banna — 搬哪？一查就知道！",
  description: "Banna 店家搬遷查詢平台，快速查找餐廳、咖啡廳、手搖飲、書店的最新搬遷資訊。",
};
```

改為：

```tsx
export const metadata: Metadata = {
  metadataBase: new URL("https://www.banna.tw"),
  title: "Banna — 搬哪？一查就知道！",
  description: "Banna 店家搬遷查詢平台，快速查找餐廳、咖啡廳、手搖飲、書店的最新搬遷資訊。",
};
```

- [ ] **Step 2: 建立 robots.ts**

```ts
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: "/admin",
    },
    sitemap: "https://www.banna.tw/sitemap.xml",
  };
}
```

- [ ] **Step 3: 型別檢查**

Run: `cd "D:\banna-new" && npx tsc --noEmit`
Expected: 無錯誤輸出（exit code 0）。

- [ ] **Step 4: 完整建置驗證**

Run: `cd "D:\banna-new" && npm run build`
Expected: 建置成功完成，輸出的路由列表中應出現 `/robots.txt`（Next.js 會將 `app/robots.ts` 編譯成這個靜態端點）。

- [ ] **Step 5: 本機啟動並手動確認輸出內容**

Run: `cd "D:\banna-new" && npm run dev`，瀏覽器開啟 `http://localhost:3000/robots.txt`

Expected: 回傳純文字內容，包含：
```
User-Agent: *
Allow: /
Disallow: /admin

Sitemap: https://www.banna.tw/sitemap.xml
```
（實際格式由 Next.js 自動產生，欄位順序或大小寫可能略有差異，但語意應包含上述三個規則。）

- [ ] **Step 6: Commit**

```bash
git add app/layout.tsx app/robots.ts
git commit -m "feat: add metadataBase and robots.txt"
```

---

### Task 2: getAllStoreIds 查詢函式

**Files:**
- Modify: `lib/queries.ts`（在既有的 `getStoreById` 函式後方新增，檔案結尾）

**Interfaces:**
- Consumes: `createClient` from `./supabase/server`（既有匯入，檔案第 2 行已有）
- Produces: `export async function getAllStoreIds(): Promise<{ id: string; updated_at: string }[]>`，供 Task 3 的 `app/sitemap.ts` 呼叫

- [ ] **Step 1: 新增查詢函式**

在 `lib/queries.ts` 檔案結尾（`getStoreById` 函式之後）新增：

```ts
export async function getAllStoreIds(): Promise<{ id: string; updated_at: string }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("stores").select("id, updated_at");

  if (error) {
    console.error("getAllStoreIds error:", error.message);
    return [];
  }
  return data ?? [];
}
```

這個函式刻意不回傳 `QueryResult<T>` 包裝型別（不同於檔案內其他查詢函式）——呼叫端（sitemap 生成）只需要「有資料就用，沒資料/出錯就當作空陣列」，不需要區分「查詢失敗」與「資料庫本來就沒有店家」兩種情況給使用者看，降級成單純陣列型別更符合 sitemap 生成邏輯的實際需求。

- [ ] **Step 2: 型別檢查**

Run: `cd "D:\banna-new" && npx tsc --noEmit`
Expected: 無錯誤輸出。

- [ ] **Step 3: Commit**

```bash
git add lib/queries.ts
git commit -m "feat: add getAllStoreIds query for sitemap generation"
```

---

### Task 3: sitemap.xml

**Files:**
- Create: `app/sitemap.ts`

**Interfaces:**
- Consumes: `getAllStoreIds` from `@/lib/queries`（Task 2 產出，`async function getAllStoreIds(): Promise<{ id: string; updated_at: string }[]>`）
- Produces: 無下游任務依賴

- [ ] **Step 1: 建立 sitemap.ts**

```ts
import type { MetadataRoute } from "next";
import { getAllStoreIds } from "@/lib/queries";

const BASE_URL = "https://www.banna.tw";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: BASE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${BASE_URL}/search`, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE_URL}/report`, changeFrequency: "monthly", priority: 0.5 },
  ];

  const stores = await getAllStoreIds();
  const storeRoutes: MetadataRoute.Sitemap = stores.map((store) => ({
    url: `${BASE_URL}/store/${store.id}`,
    lastModified: store.updated_at,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  return [...staticRoutes, ...storeRoutes];
}
```

- [ ] **Step 2: 型別檢查**

Run: `cd "D:\banna-new" && npx tsc --noEmit`
Expected: 無錯誤輸出。若報錯，檢查 `MetadataRoute.Sitemap` 的元素型別是否要求 `changeFrequency` 為特定字面量聯合型別（`"daily" | "weekly" | "monthly" | ...`），確認上面用的字串都在合法範圍內。

- [ ] **Step 3: 完整建置驗證**

Run: `cd "D:\banna-new" && npm run build`
Expected: 建置成功完成，輸出的路由列表中應出現 `/sitemap.xml`。

- [ ] **Step 4: 本機啟動並手動確認輸出內容**

Run: `cd "D:\banna-new" && npm run dev`（若前一個任務的 dev server 還在跑，先停掉再重啟以套用新路由），瀏覽器開啟 `http://localhost:3000/sitemap.xml`

Expected: 回傳 XML 格式的 sitemap，至少包含 `https://www.banna.tw`、`https://www.banna.tw/search`、`https://www.banna.tw/report` 三個 `<url>` 條目。由於目前 `stores` 表為空（種子資料已於先前清空），不應出現任何 `/store/[id]` 條目——這是預期行為，不是錯誤。

- [ ] **Step 5: Commit**

```bash
git add app/sitemap.ts
git commit -m "feat: add dynamic sitemap.xml"
```

---

### Task 4: 店家詳情頁 JSON-LD 結構化資料

**Files:**
- Modify: `app/store/[id]/page.tsx:59-112`

**Interfaces:**
- Consumes: 既有的 `store` 變數（`Store` 型別，定義於 `lib/types.ts`，`getStoreById(id)` 已在檔案第 49 行取得，欄位包含 `name: string`、`new_address: string`、`phone: string | null`）
- Produces: 無下游任務依賴

- [ ] **Step 1: 在回傳的 JSX 最外層新增 JSON-LD script 標籤**

將 `app/store/[id]/page.tsx` 第 59-60 行原本的：

```tsx
  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
```

改為：

```tsx
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: store.name,
    address: {
      "@type": "PostalAddress",
      streetAddress: store.new_address,
      addressCountry: "TW",
    },
    ...(store.phone ? { telephone: store.phone } : {}),
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
```

`telephone` 欄位用展開運算子（spread）條件式加入——`store.phone` 為 `null` 時該欄位完全不存在於物件中，而不是寫入 `telephone: null`（schema.org 的 `LocalBusiness.telephone` 若要留空應該省略欄位，而非傳入 `null`）。

- [ ] **Step 2: 型別檢查**

Run: `cd "D:\banna-new" && npx tsc --noEmit`
Expected: 無錯誤輸出。

- [ ] **Step 3: 完整建置驗證**

Run: `cd "D:\banna-new" && npm run build`
Expected: 建置成功完成，無型別或 lint 錯誤。

- [ ] **Step 4: 手動確認 JSON-LD 輸出**

若此時資料庫沒有任何店家資料（種子資料已清空、尚無真實資料），此步驟需要先手動在 Supabase 插入一筆測試店家資料才能實際造訪一個有效的 `/store/[id]` 頁面；若你手邊已有測試資料的 id，直接用該 id 造訪即可。

Run: `cd "D:\banna-new" && npm run dev`，瀏覽器開啟 `http://localhost:3000/store/<任一有效的 store id>`

Expected: 開啟瀏覽器開發者工具的「檢視原始碼」（View Page Source，非 Elements 面板，因為 JSON-LD 是伺服器端渲染的靜態內容），應能找到 `<script type="application/ld+json">`，內容為合法 JSON，`name` 對應該店家名稱、`address.streetAddress` 對應新地址、若該店家有電話則 `telephone` 欄位存在，否則整個物件不含 `telephone` 鍵。

- [ ] **Step 5: Commit**

```bash
git add "app/store/[id]/page.tsx"
git commit -m "feat: add LocalBusiness JSON-LD to store detail page"
```

---

## Self-Review Notes

- **Spec coverage**：`metadataBase`（Task 1）、`robots.txt`（Task 1）、動態 `sitemap.xml`（Task 2 + Task 3，含查詢失敗降級）、店家頁 JSON-LD（Task 4，含 `phone` 為 null 時的欄位省略處理）均已對應到任務。spec 中「不做的事」列出的項目（圖片/多語系 sitemap、修改既有 OG/Twitter 邏輯、Search Console 步驟、`/admin` 頁面 metadata）皆未出現在任何任務的檔案範圍中，確認未誤觸。
- **Placeholder scan**：四個任務的程式碼區塊皆為可直接使用的完整內容，無 TBD/TODO。
- **Type consistency**：`getAllStoreIds()` 在 Task 2 定義回傳型別 `{ id: string; updated_at: string }[]`，Task 3 的 `sitemap.ts` 用 `stores.map((store) => ...)` 存取 `store.id`、`store.updated_at`，型別一致；JSON-LD 的 `store.phone` 條件式展開與 `lib/types.ts` 的 `Store.phone: string | null` 型別相容。
