-- ============================================================
-- 補上 subscriptions 表的管理員 SELECT 權限
-- ============================================================
-- 背景：後台儀表板（app/admin/(dashboard)/page.tsx）需要統計
-- subscriptions 表的總筆數（累計 Email 訂閱人數），但這張表
-- 原本只有 anon 角色可讀取「10 秒內剛寫入」的資料（見
-- 005_fix_returning_rls.sql），完全沒有 authenticated 角色的
-- SELECT policy。RLS 對沒有匹配 policy 的查詢不會報錯，而是
-- 靜默回傳空結果（count: 0, error: null），導致儀表板卡片顯示
-- 錯誤但看似正常的「0」，管理員無法察覺這是權限問題而非真實資料。
--
-- 修法：比照 002_admin_policies.sql 已有的 relocation_reports_select_admin
-- 政策模式，補上 subscriptions 的管理員 SELECT 權限。
--
-- 執行方式：Supabase Dashboard → SQL Editor → 貼上整份執行。
-- ============================================================

DROP POLICY IF EXISTS "subscriptions_select_admin" ON subscriptions;
CREATE POLICY "subscriptions_select_admin" ON subscriptions
  FOR SELECT USING (auth.role() = 'authenticated');

-- ============================================================
-- 驗證：執行完上面後，用下面查詢確認 policy 已存在
-- ============================================================
SELECT tablename, policyname, cmd, roles, qual
FROM pg_policies
WHERE tablename = 'subscriptions'
ORDER BY cmd, policyname;

-- 預期應看到 subscriptions_select_admin 這條 SELECT policy，
-- qual 包含 auth.role() = 'authenticated'::text
