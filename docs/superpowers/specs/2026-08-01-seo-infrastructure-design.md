# SEO 基礎設施設計

## 背景

網站健檢時發現 `robots.txt`、`sitemap.xml` 皆回傳 404，店家頁也沒有結構化資料（JSON-LD），這對一個依賴自然搜尋流量的在地生活服務網站是明顯缺口。目標是補齊這三項 SEO 基礎設施。

## 範圍

新增 `robots.txt`、動態 `sitemap.xml`、店家詳情頁的 `LocalBusiness` JSON-LD，並在根 layout 補上 `metadataBase`。不做圖片/多語系 sitemap，不改動既有 OG/Twitter meta 邏輯，不涉及 Google Search Console 等外部平台操作（那是使用者自行在 Search Console 完成的步驟，不是程式碼變更）。

## 設計

### `metadataBase`

`app/layout.tsx` 的 `export const metadata: Metadata` 新增 `metadataBase: new URL("https://www.banna.tw")`。這是三項子功能共用的網域基底，讓 Next.js 自動把相對 URL（例如 OG image、canonical）轉成絕對路徑，也是 sitemap/JSON-LD 生成絕對 URL 時的參考依據。

### `robots.txt`

新增 `app/robots.ts`，用 Next.js App Router 內建的 `MetadataRoute.Robots` 型別：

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

允許全站爬取，但排除 `/admin`（後臺管理介面不該被索引，也沒有對外瀏覽價值）。

### `sitemap.xml`

新增 `app/sitemap.ts`，用 `MetadataRoute.Sitemap` 型別。固定路徑（`/`、`/search`、`/report`）與動態查詢的店家頁（`/store/[id]`）合併回傳：

- 新增 `lib/queries.ts` 的 `getAllStoreIds()`：查詢 `stores` 表的 `id` 與 `updated_at` 欄位（sitemap 的 `lastModified` 用得到），使用既有的 `createClient()` 慣例，回傳型別為 `{ id: string; updated_at: string }[]`，查詢失敗時回傳空陣列（sitemap 生成不該因為資料庫暫時不可用而整個 404，退化成只有固定路徑仍優於完全失敗）。
- 目前 `stores` 表為空，sitemap 只會包含三個固定路徑；之後透過 `/report` 審核流程上架真實店家後，sitemap 會自動反映新增的店家頁，不需要額外部署動作（Next.js 的 sitemap 是請求時動態生成，非建置時靜態產生）。

### JSON-LD 結構化資料

`app/store/[id]/page.tsx` 的 `StoreDetailPage` 元件內，在既有 JSX 回傳的最外層新增一個 `<script type="application/ld+json">` 標籤，內容為 `LocalBusiness` schema：

```json
{
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "name": "<store.name>",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "<store.new_address>",
    "addressCountry": "TW"
  },
  "telephone": "<store.phone，若為 null 則省略此欄位>"
}
```

不新增獨立元件檔案——這段 JSON 序列化邏輯只在這一個頁面使用，直接寫在 `page.tsx` 裡符合「小而專一」的檔案原則，抽成元件反而增加不必要的間接層。

### 不做的事

- 不做圖片 sitemap 或多語系（hreflang）sitemap——目前網站只有單一繁中版本
- 不修改既有 `generateMetadata` 的 OG/Twitter 邏輯，只新增 JSON-LD 作為額外的結構化資料層
- 不處理 Google Search Console 驗證檔案或外部平台提交——這些是使用者部署後自行在 Search Console 操作的步驟，不屬於程式碼變更範圍
- 不為 `/admin` 下的頁面新增 metadata 或結構化資料——這些頁面已被 `robots.txt` 排除索引
