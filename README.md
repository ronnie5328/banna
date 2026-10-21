# 搬哪 Banna

**一句話：查「某家店搬去哪了」的網站。**

網址：https://www.banna.tw

常去的早餐店、咖啡廳突然搬家，原地只剩空店面，不知道新地址在哪？到搬哪搜尋店名，就能看到舊地址、新地址和地圖。

---

## 網站有哪些功能

| 頁面 | 給誰用 | 做什麼 |
|---|---|---|
| 首頁 `/` | 一般訪客 | 搜尋店名、依類別（餐廳、手搖飲、書店⋯ 共 15 類）和縣市篩選、看最近搬遷的店 |
| 搜尋頁 `/search` | 一般訪客 | 完整搜尋結果，可分頁 |
| 店家頁 `/store/[id]` | 一般訪客 | 新舊地址對照、Google 地圖、電話、說明；可留 Email 訂閱這家店的後續消息 |
| 回報頁 `/report` | 一般訪客 | 「我知道某家店搬家了」→ 填表回報，有防灌水機制 |
| 後台 `/admin` | 只有我 | 登入後審核回報（通過／退回）、新增或修改店家資料、看統計數字 |

運作流程：

```
訪客回報搬遷 → 進入「待審核」 → 我在後台按通過 → 變成正式店家資料，出現在網站上
```

---

## 用了哪些服務

| 角色 | 服務 | 比喻 |
|---|---|---|
| 網站本體 | Next.js 14 + Tailwind CSS | 店面裝潢和動線 |
| 資料庫＋登入 | Supabase | 倉庫和門禁，存店家、回報、訂閱 Email |
| 網站主機 | Vercel | 房東，網域 banna.tw 指到這裡 |

### 資料庫三張表

- `stores`：正式上架的店家（名稱、類別、新舊地址、經緯度、電話）
- `relocation_reports`：訪客的回報，狀態分成 `pending` 待審、`approved` 通過、`rejected` 退回
- `subscriptions`：訂閱某家店消息的 Email

資料庫結構在 `supabase/schema.sql`，之後的修改依序放在 `supabase/` 底下編號 `004`～`008` 的 SQL 檔。

---

## 在自己電腦跑起來

1. 建立 `.env.local`，填入 Supabase 的兩個值（在 Supabase 專案 → Settings → API 可以找到）：

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=xxxx
   ```

2. 安裝並啟動：

   ```bash
   npm install
   npm run dev
   ```

3. 打開 http://localhost:3000

後台帳號是在 Supabase → Authentication 建立的，**沒有開放註冊**，要加管理員得去 Supabase 後台手動新增。

---

## 開發紀錄

每次加功能前寫的設計稿和計畫都在 `docs/superpowers/`：

- 2026-08-01：後台管理介面、首頁空狀態、首頁縣市篩選、SEO（sitemap、robots）
- 2026-08-02：安全性修正（後台操作一律要登入、修掉回報者 Email 可能外洩的漏洞）

Logo 原始檔在 `design/logo/banna-logo.svg`。
