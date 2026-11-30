UPDATE products SET category = 'jewelry' WHERE category = 'collectibles';
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_category_check;
ALTER TABLE products ADD CONSTRAINT products_category_check CHECK (category IN ('amulets', 'coins', 'jewelry', 'gold', 'watches'));
