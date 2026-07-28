-- 擴充店家類別，讓 stores 與 relocation_reports 的 category 欄位
-- 接受更多類型（原本只有餐廳／咖啡廳／手搖飲／書店）。
-- 在 Supabase SQL Editor 執行此檔案。

ALTER TABLE stores DROP CONSTRAINT IF EXISTS stores_category_check;
ALTER TABLE stores ADD CONSTRAINT stores_category_check CHECK (category IN (
  'restaurant', 'cafe', 'bubble_tea', 'bookstore', 'bakery', 'breakfast', 'bar',
  'convenience_store', 'supermarket', 'clothing', 'beauty', 'pharmacy', 'hardware',
  'pet_store', 'other'
));

ALTER TABLE relocation_reports DROP CONSTRAINT IF EXISTS relocation_reports_category_check;
ALTER TABLE relocation_reports ADD CONSTRAINT relocation_reports_category_check CHECK (category IN (
  'restaurant', 'cafe', 'bubble_tea', 'bookstore', 'bakery', 'breakfast', 'bar',
  'convenience_store', 'supermarket', 'clothing', 'beauty', 'pharmacy', 'hardware',
  'pet_store', 'other'
));
