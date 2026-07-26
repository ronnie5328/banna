-- 後台管理權限：讓已登入（authenticated）的管理員可以讀取／審核回報、
-- 新增／編輯／刪除店家資料。
-- 本專案只有管理員會擁有 Supabase Auth 帳號（沒有公開註冊功能），
-- 所以用 authenticated 角色判斷即可，不需要額外的 admins 表。
-- 在 Supabase SQL Editor 執行此檔案。

DROP POLICY IF EXISTS "relocation_reports_select_admin" ON relocation_reports;
CREATE POLICY "relocation_reports_select_admin" ON relocation_reports
  FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "relocation_reports_update_admin" ON relocation_reports;
CREATE POLICY "relocation_reports_update_admin" ON relocation_reports
  FOR UPDATE USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "stores_insert_admin" ON stores;
CREATE POLICY "stores_insert_admin" ON stores
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "stores_update_admin" ON stores;
CREATE POLICY "stores_update_admin" ON stores
  FOR UPDATE USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "stores_delete_admin" ON stores;
CREATE POLICY "stores_delete_admin" ON stores
  FOR DELETE USING (auth.role() = 'authenticated');
