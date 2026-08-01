-- ============================================================
-- 修復：anon 角色的 INSERT 權限在生產環境未生效
-- ============================================================
-- 背景：schema.sql 原本定義了 relocation_reports 與 subscriptions
-- 的 anon INSERT policy，但實測發現目前 Supabase 專案內這兩條
-- policy 並未生效（可能在先前收斂 RLS 權限、修正 Bolt 警告時被
-- 誤刪或覆蓋），導致 /report 表單與 Email 訂閱功能在正式站
-- 一律回傳 401 RLS violation，使用者送出時看到「提交失敗」。
--
-- 本檔案只重建 INSERT policy，不影響既有的 SELECT/UPDATE/DELETE
-- policy（stores 的公開讀取、後台 authenticated 寫入權限不變）。
--
-- 執行方式：Supabase Dashboard → SQL Editor → 貼上整份執行。
-- ============================================================

-- 1. relocation_reports：任何人（含未登入訪客）可以提交回報
DROP POLICY IF EXISTS "relocation_reports_insert_public" ON relocation_reports;
CREATE POLICY "relocation_reports_insert_public" ON relocation_reports
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- 2. subscriptions：任何人可以訂閱 Email 通知
DROP POLICY IF EXISTS "subscriptions_insert_public" ON subscriptions;
CREATE POLICY "subscriptions_insert_public" ON subscriptions
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- ============================================================
-- 驗證：執行完上面兩段後，用下面查詢確認 policy 已存在且條件正確
-- ============================================================
SELECT
  schemaname,
  tablename,
  policyname,
  cmd,
  roles,
  with_check
FROM pg_policies
WHERE tablename IN ('relocation_reports', 'subscriptions')
ORDER BY tablename, cmd;

-- 預期應看到：
-- relocation_reports | relocation_reports_insert_public | INSERT | {anon,authenticated} | true
-- subscriptions      | subscriptions_insert_public      | INSERT | {anon,authenticated} | true
--
-- 若要在 SQL Editor 內直接模擬 anon 角色測試寫入（可選，測試後記得刪除測試列）：
--
-- SET LOCAL ROLE anon;
-- INSERT INTO relocation_reports (store_name, category, old_address, new_address, relocated_at)
-- VALUES ('SQL-EDITOR-TEST', 'other', 'test old', 'test new', NOW());
-- RESET ROLE;
--
-- DELETE FROM relocation_reports WHERE store_name = 'SQL-EDITOR-TEST';
