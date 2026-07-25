-- Banna 店家搬遷查詢平台 — 資料庫 Schema
-- 請在 Supabase SQL Editor 執行此檔案

-- 店家搬遷資料
CREATE TABLE IF NOT EXISTS stores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('restaurant', 'cafe', 'bubble_tea', 'bookstore')),
  old_address TEXT NOT NULL,
  new_address TEXT NOT NULL,
  old_lat DOUBLE PRECISION,
  old_lng DOUBLE PRECISION,
  new_lat DOUBLE PRECISION,
  new_lng DOUBLE PRECISION,
  description TEXT,
  phone TEXT,
  relocated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 使用者回報搬遷
CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('restaurant', 'cafe', 'bubble_tea', 'bookstore')),
  old_address TEXT NOT NULL,
  new_address TEXT NOT NULL,
  reporter_email TEXT,
  notes TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Email 訂閱
CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  store_id UUID REFERENCES stores(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (email, store_id)
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_stores_category ON stores(category);
CREATE INDEX IF NOT EXISTS idx_stores_relocated_at ON stores(relocated_at DESC);
CREATE INDEX IF NOT EXISTS idx_stores_name ON stores(name);

-- 全文搜尋索引（名稱 + 地址）
CREATE INDEX IF NOT EXISTS idx_stores_search ON stores
  USING gin(to_tsvector('simple', name || ' ' || old_address || ' ' || new_address));

-- Row Level Security
ALTER TABLE stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- 公開讀取店家資料
CREATE POLICY "stores_select_public" ON stores FOR SELECT USING (true);

-- 任何人可提交回報
CREATE POLICY "reports_insert_public" ON reports FOR INSERT WITH CHECK (true);

-- 任何人可訂閱
CREATE POLICY "subscriptions_insert_public" ON subscriptions FOR INSERT WITH CHECK (true);

-- 範例資料
INSERT INTO stores (name, category, old_address, new_address, description, phone, relocated_at) VALUES
  ('阿嬷古早味牛肉麵', 'restaurant', '台北市大安區復興南路一段390號', '台北市大安區忠孝東路四段216號', '搬遷後座位更多，還新增了滷味小菜！', '02-2700-1234', NOW() - INTERVAL '2 days'),
  ('Blue Bottle Coffee', 'cafe', '台北市信義區松仁路100號', '台北市信義區市府路45號', '全新裝潢，戶外座位區超讚', '02-8789-5678', NOW() - INTERVAL '5 days'),
  ('五十嵐', 'bubble_tea', '台北市中正區羅斯福路三段286號', '台北市中正區羅斯福路四段24號', '同一条街搬更靠近捷運站', '02-2367-8901', NOW() - INTERVAL '1 week'),
  ('誠品書店 敦南店', 'bookstore', '台北市大安區敦化南路二段216號', '台北市南港區市民大道七段268號', '經典書店搬遷至南港新據點', '02-2775-5977', NOW() - INTERVAL '3 days'),
  ('鼎泰豐 信義店', 'restaurant', '台北市信義區市府路45號B1', '台北市信義區松高路12號2F', '搬至更寬敞的購物中心', '02-8101-7799', NOW() - INTERVAL '10 days'),
  ('星巴克 台大店', 'cafe', '台北市中正區羅斯福路四段1號', '台北市中正區羅斯福路四段85號', '搬至校園新商場', '02-2362-3456', NOW() - INTERVAL '4 days'),
  ('迷客夏', 'bubble_tea', '台北市中山區南京東路二段45號', '台北市中山區南京東路二段97號', '全新店面，多了外帶等候區', '02-2511-7890', NOW() - INTERVAL '6 days'),
  ('茉莉二手書店', 'bookstore', '台北市大安區師大路59號', '台北市大安區師大路117號', '書量更多，環境更舒適', '02-2363-4567', NOW() - INTERVAL '8 days')
;
