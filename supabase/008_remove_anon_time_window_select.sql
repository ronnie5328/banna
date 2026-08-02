-- ============================================================
-- 移除有缺陷的 anon 時間窗 SELECT policy（資料外洩修復）
-- ============================================================
-- 背景：005_fix_returning_rls.sql 為了讓 PostgREST 的隱含 RETURNING
-- 能通過，給 anon 角色加了一條 SELECT policy：
--   USING (created_at > NOW() - INTERVAL '10 seconds')
-- 這個條件只用時間窗，沒有綁定「是誰寫的」，導致任何人每隔
-- 5-10 秒輪詢一次公開 API，就能讀到這段時間內「所有人」提交的
-- 回報內容（含 reporter_email、notes）與訂閱 email，而不只是自己
-- 剛送出的那一筆。這是正在進行中的資料外洩。
--
-- 修法：直接移除這兩條政策。移除後 anon 對這兩張表完全沒有
-- SELECT 權限——這正是這兩張表原本該有的權限模型（只能 INSERT，
-- 不能讀取）。anon 的 INSERT policy 不受影響，表單送出功能維持
-- 正常運作。
--
-- 已知副作用：移除這條 SELECT policy 後，PostgREST 對 INSERT 的
-- 隱含 RETURNING 會因為缺少 SELECT 權限而失敗，導致前端的
-- supabase.from(...).insert() 呼叫收到 401 RLS violation 錯誤，
-- 即使實際上資料已寫入成功。這個問題留待下一輪修復處理（改走
-- Server Action 或升級 supabase-js 版本以支援 returning: minimal），
-- 這次修復刻意接受這個已知的權衡，因為外洩是正在進行中的資料
-- 洩漏，優先程度高於「提交成功但顯示失敗訊息」這個使用者體驗問題。
--
-- 執行方式：Supabase Dashboard → SQL Editor → 貼上整份執行。
-- ============================================================

DROP POLICY IF EXISTS "relocation_reports_select_own_insert" ON relocation_reports;
DROP POLICY IF EXISTS "subscriptions_select_own_insert" ON subscriptions;

-- ============================================================
-- 驗證：執行完上面兩段後，用下面查詢確認這兩條 policy 已消失
-- ============================================================
SELECT tablename, policyname, cmd, roles, qual
FROM pg_policies
WHERE tablename IN ('relocation_reports', 'subscriptions')
ORDER BY tablename, cmd, policyname;

-- 預期結果：
-- relocation_reports 應只剩 INSERT（anon,authenticated）、
--   SELECT（authenticated，admin 用）、UPDATE（authenticated，admin 用）
-- subscriptions 應只剩 INSERT（anon,authenticated）
-- 兩張表都不應再出現 roles={anon} 的 SELECT policy
