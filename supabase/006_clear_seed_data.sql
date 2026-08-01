-- ============================================================
-- 清空開發階段種子資料（schema.sql 內建的 8 筆示範搬遷紀錄）
-- ============================================================
-- 背景：這 8 筆資料（阿嬤古早味牛肉麵、Blue Bottle Coffee、五十嵐、
-- 誠品書店敦南店、鼎泰豐信義店、星巴克台大店、迷客夏、茉莉二手書店）
-- 是 schema.sql 建表時寫入的示範資料，非真實搬遷紀錄。正式上線前
-- 需清空，避免使用者誤以為是真實資訊。
--
-- 安全機制：同時比對店名與「早於本次清理時間」的 created_at，
-- 避免誤刪日後透過 /report 審核流程、剛好同名的真實店家資料。
-- 執行前請先確認下面的 SELECT 預覽結果只包含預期的 8 筆種子資料。
-- ============================================================

-- 1. 預覽：執行 DELETE 前，先確認即將刪除的資料範圍
-- 注意：下方名單使用「阿嬷」（簡體風格的嬷字，非「嬤」），需與 schema.sql
-- 原始種子資料的字元完全一致才能比對成功。若這個 SELECT 沒有剛好回傳 8 筆，
-- 請勿繼續執行 DELETE —— 先排查是否有「嬤」與「嬷」等異體字不一致的問題。
SELECT id, name, old_address, new_address, created_at
FROM stores
WHERE name IN (
  '阿嬷古早味牛肉麵', 'Blue Bottle Coffee', '五十嵐', '誠品書店 敦南店',
  '鼎泰豐 信義店', '星巴克 台大店', '迷客夏', '茉莉二手書店'
)
AND created_at < '2026-08-01T01:41:40Z'
ORDER BY created_at;

-- 2. 正式刪除（請先確認上面 SELECT 結果無誤後再執行這段）
-- 使用交易保護：DELETE 執行後請先確認下方顯示的 affected rows 數量為 8，
-- 再手動執行 COMMIT；如數量不對或有疑慮，執行 ROLLBACK 取消操作。
BEGIN;

DELETE FROM stores
WHERE name IN (
  '阿嬷古早味牛肉麵', 'Blue Bottle Coffee', '五十嵐', '誠品書店 敦南店',
  '鼎泰豐 信義店', '星巴克 台大店', '迷客夏', '茉莉二手書店'
)
AND created_at < '2026-08-01T01:41:40Z';

-- 檢查上方訊息顯示「DELETE 8」，確認無誤後手動執行下一行
-- COMMIT;

-- 3a. 驗證：確認種子資料已刪除（應回傳 0）
SELECT COUNT(*) AS remaining_seed_rows
FROM stores
WHERE name IN (
  '阿嬷古早味牛肉麵', 'Blue Bottle Coffee', '五十嵐', '誠品書店 敦南店',
  '鼎泰豐 信義店', '星巴克 台大店', '迷客夏', '茉莉二手書店'
)
AND created_at < '2026-08-01T01:41:40Z';

-- 3b. 參考：目前 stores 表總筆數（不預期為特定值，僅供參考）
SELECT COUNT(*) AS total_rows FROM stores;
