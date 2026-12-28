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
