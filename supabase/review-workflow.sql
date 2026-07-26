-- ============================================================
-- Banna 後台審核操作指南（在 Supabase SQL Editor 手動執行）
-- ============================================================

-- 【查看待審核】
-- 方式 A：Table Editor → 左側選 pending_relocation_reports (view)
-- 方式 B：執行以下查詢
SELECT * FROM pending_relocation_reports;


-- 【核准並上架到 stores】
-- 將 <REPORT_ID> 替換為待審核回報的 UUID
BEGIN;

INSERT INTO stores (name, category, old_address, new_address, description, relocated_at)
SELECT
  store_name,
  category,
  old_address,
  new_address,
  notes,
  relocated_at
FROM relocation_reports
WHERE id = '<REPORT_ID>' AND status = 'pending';

UPDATE relocation_reports
SET status = 'approved'
WHERE id = '<REPORT_ID>';

COMMIT;


-- 【拒絕回報】
-- 將 <REPORT_ID> 替換為待審核回報的 UUID
UPDATE relocation_reports
SET status = 'rejected'
WHERE id = '<REPORT_ID>' AND status = 'pending';


-- 【驗證上架結果】
-- 確認 stores 表已有新資料
SELECT id, name, category, old_address, new_address, relocated_at
FROM stores
ORDER BY created_at DESC
LIMIT 5;
