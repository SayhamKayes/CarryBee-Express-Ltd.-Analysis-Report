-- ============================================================================
-- CarryBee Express Ltd. — Data Analyst Technical Assessment (Task 1: SQL)
-- ============================================================================
-- Compatible with MySQL 8.0+ (notes provided for PostgreSQL where syntax varies)
-- Tables imported from provided Excel datasets:
--   1. orders        (order_id, order_status, customer_id, delivery_man_id,
--                     pickup_city, delivery_city, order_pickup_date, order_delivery_date)
--   2. order_logs    (id, order_id, current_status, description, city,
--                     log_creation_time, log_update_time)
--   3. delivery_men  (id, name, working_area, joining_date)
--   4. customers     (id, name, address) -- format: 'Area, Zone, City'
--
-- Data Quality Audit & Assumptions:
--   - Zero duplicate primary keys across all 4 tables (700 orders, 4,052 logs,
--     48 delivery men, 180 customers) and zero NULL values in key columns.
--   - Order aging is measured in exact fractional hours between
--     order_pickup_date and order_delivery_date (all 700 orders have valid
--     non-negative durations).
--   - SLA Threshold: 24 hours when pickup_city = delivery_city; 48 hours
--     when pickup_city <> delivery_city.
--   - Reference Date: MAX(order_delivery_date) = '2026-04-21 05:16:38'.
-- ============================================================================


-- ============================================================================
-- QUESTION 1: Delivery Performance Analysis
-- ============================================================================
-- Metrics:
--   1. Overall delivery success rate (delivered orders / total orders)
--   2. Average daily return ratio (return ratio per delivery date, then averaged)
--   3. Number of orders exceeding allowed delivery SLA (24h same-city, 48h diff-city)
-- ============================================================================
WITH order_metrics AS (
    SELECT
        order_id,
        order_status,
        DATE(order_delivery_date) AS delivery_date,
        TIMESTAMPDIFF(SECOND, order_pickup_date, order_delivery_date) / 3600.0 AS aging_hours,
        CASE
            WHEN pickup_city = delivery_city THEN 24
            ELSE 48
        END AS sla_hours
    FROM orders
),
daily_return AS (
    SELECT
        delivery_date,
        SUM(CASE WHEN order_status = 'Return' THEN 1 ELSE 0 END) * 100.0 / COUNT(*) AS daily_return_ratio_pct
    FROM order_metrics
    GROUP BY delivery_date
)
SELECT
    COUNT(*) AS total_orders,
    SUM(CASE WHEN order_status = 'Delivery' THEN 1 ELSE 0 END) AS delivered_orders,
    ROUND(
        SUM(CASE WHEN order_status = 'Delivery' THEN 1 ELSE 0 END) * 100.0 / COUNT(*),
        2
    ) AS overall_delivery_success_rate_pct,
    (SELECT ROUND(AVG(daily_return_ratio_pct), 2) FROM daily_return) AS avg_daily_return_ratio_pct,
    SUM(CASE WHEN aging_hours > sla_hours THEN 1 ELSE 0 END) AS sla_breached_orders
FROM order_metrics;


-- ============================================================================
-- QUESTION 2: Repeat Customer Analysis (Latest 7-Day Period)
-- ============================================================================
-- Assumption:
--   Latest 7-day calendar window inclusive of MAX(DATE(order_delivery_date)):
--   2026-04-15 through 2026-04-21 (7 calendar days).
--   (Using DATE_SUB(MAX(DATE(order_delivery_date)), INTERVAL 6 DAY)).
-- ============================================================================
WITH ref AS (
    SELECT DATE(MAX(order_delivery_date)) AS max_delivery_date
    FROM orders
),
recent_orders AS (
    SELECT
        o.customer_id,
        COUNT(*) AS order_count
    FROM orders o
    CROSS JOIN ref r
    WHERE DATE(o.order_delivery_date) BETWEEN DATE_SUB(r.max_delivery_date, INTERVAL 6 DAY)
                                          AND r.max_delivery_date
    GROUP BY o.customer_id
    HAVING COUNT(*) > 1
)
SELECT
    ro.customer_id,
    c.name AS customer_name,
    ro.order_count,
    COUNT(*) OVER () AS total_distinct_repeat_customers
FROM recent_orders ro
JOIN customers c ON c.id = ro.customer_id
ORDER BY ro.order_count DESC, ro.customer_id ASC;


-- ============================================================================
-- QUESTION 3: Customer Location Mismatch
-- ============================================================================
-- Extract registered city from address ('Area, Zone, City'), identify orders
-- where delivery_city <> registered_city, and count each customer only once.
-- ============================================================================
WITH customer_cities AS (
    SELECT
        id AS customer_id,
        TRIM(SUBSTRING_INDEX(address, ',', -1)) AS registered_city
    FROM customers
),
mismatched_orders AS (
    SELECT
        o.customer_id,
        cc.registered_city,
        o.delivery_city,
        ROW_NUMBER() OVER (
            PARTITION BY o.customer_id
            ORDER BY o.order_delivery_date DESC, o.order_id DESC
        ) AS rn
    FROM orders o
    JOIN customer_cities cc ON cc.customer_id = o.customer_id
    WHERE o.delivery_city <> cc.registered_city
)
SELECT
    customer_id,
    registered_city,
    delivery_city
FROM mismatched_orders
WHERE rn = 1
ORDER BY customer_id ASC;


-- ============================================================================
-- QUESTION 4: Top Delivery Men by City
-- ============================================================================
-- Top 3 delivery men per delivery city by successfully delivered orders.
-- RANK() <= 3 includes all ties at the third position without adding a 4th rank
-- when two delivery men tie for 2nd place (exact 3-position podium semantics).
-- ============================================================================
WITH city_driver_deliveries AS (
    SELECT
        o.delivery_city,
        d.id AS delivery_man_id,
        d.name AS delivery_man_name,
        COUNT(*) AS delivered_orders
    FROM orders o
    JOIN delivery_men d ON d.id = o.delivery_man_id
    WHERE o.order_status = 'Delivery'
    GROUP BY o.delivery_city, d.id, d.name
),
ranked_drivers AS (
    SELECT
        delivery_city,
        delivery_man_id,
        delivery_man_name,
        delivered_orders,
        RANK() OVER (
            PARTITION BY delivery_city
            ORDER BY delivered_orders DESC
        ) AS city_rank
    FROM city_driver_deliveries
)
SELECT
    delivery_city,
    delivery_man_id,
    delivery_man_name,
    delivered_orders,
    city_rank
FROM ranked_drivers
WHERE city_rank <= 3
ORDER BY delivery_city ASC, city_rank ASC, delivered_orders DESC, delivery_man_id ASC;


-- ============================================================================
-- QUESTION 5: Delivery Man Performance Analysis
-- ============================================================================
-- Filter delivery men with:
--   1. Working tenure > 30 days (reference = MAX(order_delivery_date))
--   2. Return Ratio = (ReturnedOrders / TotalOrders) * 100 > 20%
-- ============================================================================
WITH ref AS (
    SELECT DATE(MAX(order_delivery_date)) AS max_delivery_date
    FROM orders
),
driver_stats AS (
    SELECT
        d.id AS delivery_man_id,
        d.name AS delivery_man_name,
        d.working_area,
        DATEDIFF(r.max_delivery_date, DATE(d.joining_date)) AS tenure_days,
        COUNT(o.order_id) AS total_assigned_orders,
        SUM(CASE WHEN o.order_status = 'Return' THEN 1 ELSE 0 END) AS returned_orders
    FROM delivery_men d
    CROSS JOIN ref r
    LEFT JOIN orders o ON o.delivery_man_id = d.id
    GROUP BY d.id, d.name, d.working_area, d.joining_date, r.max_delivery_date
)
SELECT
    delivery_man_id,
    delivery_man_name,
    working_area,
    tenure_days,
    total_assigned_orders,
    returned_orders,
    ROUND(returned_orders * 100.0 / NULLIF(total_assigned_orders, 0), 2) AS return_ratio_pct
FROM driver_stats
WHERE tenure_days > 30
  AND (returned_orders * 100.0 / NULLIF(total_assigned_orders, 0)) > 20
ORDER BY return_ratio_pct DESC, total_assigned_orders DESC;


-- ============================================================================
-- QUESTION 6: City Change and SLA Analysis
-- ============================================================================
-- Identify orders with a 'City Change' event in order_logs, extract the reason,
-- compute order aging (pickup -> final delivery), evaluate SLA breach, and
-- report total returned City Change orders.
-- ============================================================================
WITH city_change_events AS (
    SELECT DISTINCT
        order_id,
        TRIM(SUBSTRING_INDEX(description, 'Reason:', -1)) AS city_change_reason
    FROM order_logs
    WHERE description LIKE '%City Change%'
),
city_change_analysis AS (
    SELECT
        o.order_id,
        cc.city_change_reason,
        o.order_status AS final_order_status,
        ROUND(
            TIMESTAMPDIFF(SECOND, o.order_pickup_date, o.order_delivery_date) / 3600.0,
            2
        ) AS order_aging_hours,
        CASE
            WHEN (TIMESTAMPDIFF(SECOND, o.order_pickup_date, o.order_delivery_date) / 3600.0)
                 > (CASE WHEN o.pickup_city = o.delivery_city THEN 24 ELSE 48 END)
            THEN 'Yes'
            ELSE 'No'
        END AS sla_breached
    FROM city_change_events cc
    JOIN orders o ON o.order_id = cc.order_id
)
SELECT
    order_id,
    city_change_reason,
    final_order_status,
    order_aging_hours,
    sla_breached,
    SUM(CASE WHEN final_order_status = 'Return' THEN 1 ELSE 0 END) OVER () AS total_returned_city_change_orders
FROM city_change_analysis
ORDER BY order_aging_hours DESC, order_id ASC;

