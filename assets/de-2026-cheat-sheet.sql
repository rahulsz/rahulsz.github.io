-- @rahul.lakehouse | Day 2 Companion: 5 SQL Join Patterns + Real DE Use Cases
-- Run in PostgreSQL / DuckDB / Spark SQL to trace exact rows step-by-step.

CREATE TEMP TABLE users (
  id INT,
  name VARCHAR(50)
);

CREATE TEMP TABLE orders (
  user_id INT,
  amount INT
);

INSERT INTO users VALUES
  (1, 'Ana'),
  (2, 'Ben'),
  (3, 'Cleo');

INSERT INTO orders VALUES
  (1, 20),
  (2, 35),
  (4, 60); -- Orphan order: user_id 4 does not exist in users

-- 1. INNER JOIN: Verified paid orders with active users (2 rows)
SELECT u.id, u.name, o.amount
FROM users u
INNER JOIN orders o ON u.id = o.user_id;

-- 2. LEFT JOIN: Full customer master table + NULL when zero orders (3 rows)
SELECT u.id, u.name, o.amount
FROM users u
LEFT JOIN orders o ON u.id = o.user_id;

-- 3. LEFT ANTI JOIN pattern: Find churned users / missing delta keys (1 row: Cleo)
SELECT u.id, u.name
FROM users u
LEFT JOIN orders o ON u.id = o.user_id
WHERE o.user_id IS NULL;

-- 4. RIGHT JOIN: Audit orphan orders with missing user keys (3 rows, NULL <- $60)
SELECT u.id, u.name, o.amount
FROM users u
RIGHT JOIN orders o ON u.id = o.user_id;

-- 5. FULL OUTER JOIN: Bronze-to-Silver full reconciliation (4 rows, zero lost)
SELECT u.id, u.name, o.user_id AS order_uid, o.amount
FROM users u
FULL OUTER JOIN orders o ON u.id = o.user_id;

-- PySpark equivalent for #3 LEFT ANTI JOIN:
-- missing_users_df = users_df.join(orders_df, users_df.id == orders_df.user_id, "left_anti")

-- ============================================================================
-- @rahul.lakehouse | Day 3 Companion: DELETE vs TRUNCATE vs DROP
-- ============================================================================

CREATE TEMP TABLE orders_stage (
  id INT,
  name VARCHAR(50),
  amount INT
);

INSERT INTO orders_stage VALUES
  (1, 'Ana', 20),
  (2, 'Ben', 35),
  (3, 'Cleo', 60),
  (4, 'Dan', 90);

-- 1. DELETE (DML): removes filtered rows one by one + keeps undo log
BEGIN;
DELETE FROM orders_stage WHERE id = 2;
-- ROLLBACK; -- restores Ben cleanly!
COMMIT;

-- 2. TRUNCATE (DDL): wipes ALL rows instantly, keeps empty table schema intact
TRUNCATE TABLE orders_stage;

-- 3. DROP (DDL): destroys both data AND table schema definition
-- DROP TABLE orders_stage;

-- ============================================================================
-- @rahul.lakehouse | Day 4 Companion: WHERE vs HAVING Execution Order
-- ============================================================================

CREATE TEMP TABLE orders_geo (
  id INT,
  country VARCHAR(10),
  amount INT
);

INSERT INTO orders_geo VALUES
  (1, 'IN', 20),
  (2, 'UK', 35),
  (3, 'IN', 45),
  (4, 'CA', 60),
  (5, 'IN', 50),
  (6, 'IN', 30);

-- Fast Production Pattern: filter row-level country in WHERE BEFORE GROUP BY,
-- then apply HAVING strictly on aggregate totals!
SELECT
  country,
  COUNT(*) AS total_orders,
  SUM(amount) AS revenue
FROM orders_geo
WHERE country IN ('IN', 'CA')
GROUP BY country
HAVING COUNT(*) > 2;
