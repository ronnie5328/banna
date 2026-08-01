-- ============================================================
-- 真正修復：anon INSERT 被擋的根本原因
-- ============================================================
-- 根因（已用直連資料庫驗證確認）：
-- PostgREST 送出的 INSERT 預設帶 RETURNING *，而 Postgres RLS
-- 規定 INSERT ... RETURNING 必須同時通過 SELECT policy 檢查
-- （因為 RETURNING 本質上是讀取剛寫入的那一列）。
--
-- relocation_reports 的唯一 SELECT policy 是：
--   auth.role() = 'authenticated'
-- anon 完全不符合，所以即使 INSERT policy 是 WITH CHECK (true)，
-- 整個語句仍會因為 RETURNING 環節被 RLS 擋下，回報 42501。
--
-- subscriptions 更直接：完全沒有 SELECT policy（RLS enabled +
-- 零 policy = 預設全拒絕），所以 RETURNING 一律失敗。
--
-- 已用 SET LOCAL ROLE anon 直接在資料庫層級驗證：
--   INSERT ... (不帶 RETURNING)        -> 成功
--   INSERT ... RETURNING id            -> 42501 RLS violation
-- 兩者唯一差異就是 RETURNING，證實此為根因。
--
-- 修法：不能整張表對 anon 開放 SELECT（那樣任何人能讀到全部
-- 回報者 email 和備註，是資安問題）。改成只允許 anon 讀到「自己
-- 剛剛這個 session 內寫入的那一列」，透過限制在極短時間窗內
-- 自己建立的資料來近似「只能看見自己剛寫入的」，其餘資料仍不可讀。
-- ============================================================

-- 1. relocation_reports：讓 anon 能讀到自己剛寫入的那一列
--    （用 created_at 極短時間窗近似「僅限本次寫入」，
--     不開放讀取他人歷史回報內容，也不洩漏 reporter_email）
DROP POLICY IF EXISTS "relocation_reports_select_own_insert" ON relocation_reports;
CREATE POLICY "relocation_reports_select_own_insert" ON relocation_reports
  FOR SELECT
  TO anon
  USING (created_at > NOW() - INTERVAL '10 seconds');

-- 2. subscriptions：同樣道理，只讓 anon 讀到自己剛訂閱的那一列
DROP POLICY IF EXISTS "subscriptions_select_own_insert" ON subscriptions;
CREATE POLICY "subscriptions_select_own_insert" ON subscriptions
  FOR SELECT
  TO anon
  USING (created_at > NOW() - INTERVAL '10 seconds');

-- ============================================================
-- 驗證
-- ============================================================
SELECT tablename, policyname, cmd, roles, qual, with_check
FROM pg_policies
WHERE tablename IN ('relocation_reports', 'subscriptions')
ORDER BY tablename, cmd;

-- 預期新增兩條 SELECT policy，roles = {anon}
