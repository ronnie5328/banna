-- 若先前已建立 reports 表，執行此 migration 升級至 relocation_reports
-- 在 Supabase SQL Editor 執行

-- 1. 建立新表（若 schema.sql 已執行可跳過）
CREATE TABLE IF NOT EXISTS relocation_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN (
    'restaurant', 'cafe', 'bubble_tea', 'bookstore', 'bakery', 'breakfast', 'bar',
    'convenience_store', 'supermarket', 'clothing', 'beauty', 'pharmacy', 'hardware',
    'pet_store', 'other'
  )),
  old_address TEXT NOT NULL,
  new_address TEXT NOT NULL,
  relocated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reporter_email TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. 從舊 reports 表搬移資料（若存在）
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'reports'
  ) THEN
    INSERT INTO relocation_reports (
      id, store_name, category, old_address, new_address,
      relocated_at, reporter_email, notes, status, created_at
    )
    SELECT
      id, store_name, category, old_address, new_address,
      COALESCE(created_at, NOW()), reporter_email, notes,
      COALESCE(status, 'pending'), created_at
    FROM reports
    ON CONFLICT (id) DO NOTHING;
  END IF;
END $$;

-- 3. RLS 與索引
ALTER TABLE relocation_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "relocation_reports_insert_public" ON relocation_reports;
CREATE POLICY "relocation_reports_insert_public" ON relocation_reports
  FOR INSERT WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_relocation_reports_status ON relocation_reports(status);
CREATE INDEX IF NOT EXISTS idx_relocation_reports_created_at ON relocation_reports(created_at DESC);

-- 4. 待審核 View
CREATE OR REPLACE VIEW pending_relocation_reports AS
SELECT
  id,
  store_name,
  category,
  old_address,
  new_address,
  relocated_at,
  reporter_email,
  notes,
  status,
  created_at
FROM relocation_reports
WHERE status = 'pending'
ORDER BY created_at ASC;
