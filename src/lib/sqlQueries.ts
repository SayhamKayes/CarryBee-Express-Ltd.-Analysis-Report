export interface SqlQuestionSpec {
  id: 'q1' | 'q2' | 'q3' | 'q4' | 'q5' | 'q6';
  number: number;
  title: string;
  objective: string;
  assumption: string;
  sql: string;
}

export const SQL_QUESTIONS: SqlQuestionSpec[] = [
  {
    id: 'q1',
    number: 1,
    title: 'Delivery Performance Analysis',
    objective:
      'Calculate overall delivery success rate, average daily return ratio across delivery dates, and total SLA-breached orders (24h same-city, 48h inter-city).',
    assumption:
      'Evaluated across all 700 orders with valid pickup-to-delivery timestamps. Daily return ratio is calculated per distinct delivery date (51 active dates) and then averaged.',
    sql: `WITH order_metrics AS (
    SELECT
        order_id,
        order_status,
        DATE(order_delivery_date) AS delivery_date,
        TIMESTAMPDIFF(SECOND, order_pickup_date, order_delivery_date) / 3600.0 AS aging_hours,
        CASE WHEN pickup_city = delivery_city THEN 24 ELSE 48 END AS sla_hours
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
    ROUND(SUM(CASE WHEN order_status = 'Delivery' THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 2) AS overall_delivery_success_rate_pct,
    (SELECT ROUND(AVG(daily_return_ratio_pct), 2) FROM daily_return) AS avg_daily_return_ratio_pct,
    SUM(CASE WHEN aging_hours > sla_hours THEN 1 ELSE 0 END) AS sla_breached_orders
FROM order_metrics;`,
  },
  {
    id: 'q2',
    number: 2,
    title: 'Repeat Customer Analysis',
    objective:
      'Find distinct customers who placed more than one order during the latest seven-day period using the maximum order_delivery_date as reference.',
    assumption:
      'Uses the inclusive 7-day calendar window ending on MAX(DATE(order_delivery_date)) = 2026-04-21 (i.e., 2026-04-15 to 2026-04-21). Note: an exact 7x24h timestamp cut yields 34 customers.',
    sql: `WITH ref AS (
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
ORDER BY ro.order_count DESC, ro.customer_id ASC;`,
  },
  {
    id: 'q3',
    number: 3,
    title: 'Customer Location Mismatch',
    objective:
      'Identify customers whose delivery city differs from their registered city (extracted from Area, Zone, City), counting each customer only once.',
    assumption:
      'Registered city is parsed via TRIM(SUBSTRING_INDEX(address, \',\', -1)). When a customer ordered to multiple mismatched cities (39 customers), ROW_NUMBER() selects their latest mismatched delivery city so each customer is counted once.',
    sql: `WITH customer_cities AS (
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
ORDER BY customer_id ASC;`,
  },
  {
    id: 'q4',
    number: 4,
    title: 'Top Delivery Men by City',
    objective:
      'Rank the top 3 delivery men in each delivery city by successfully delivered orders, including all ties at the third position.',
    assumption:
      'Uses standard competition RANK() <= 3 partitioned by delivery_city. Bogura and Gazipur each include 4 drivers due to a 2-way tie at 3rd place; Feni and Narayanganj have 2-way ties at 2nd place (3 drivers each). Total: 38 ranked rows across 12 cities.',
    sql: `WITH city_driver_deliveries AS (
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
ORDER BY delivery_city ASC, city_rank ASC, delivered_orders DESC, delivery_man_id ASC;`,
  },
  {
    id: 'q5',
    number: 5,
    title: 'Delivery Man Performance Analysis',
    objective:
      'Identify delivery personnel with working tenure > 30 days (relative to max delivery date) AND return ratio > 20%.',
    assumption:
      'Tenure is calculated via DATEDIFF(MAX(order_delivery_date), joining_date). Three recent hires (tenures 18–22 days) exceed 20% returns but are properly excluded by the >30 day tenure rule.',
    sql: `WITH ref AS (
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
ORDER BY return_ratio_pct DESC, total_assigned_orders DESC;`,
  },
  {
    id: 'q6',
    number: 6,
    title: 'City Change and SLA Analysis',
    objective:
      'Identify orders with a City Change event in order_logs, display reason, final status, aging in hours, SLA breach flag, and total returned count.',
    assumption:
      'Matched on order_logs.description LIKE \'%City Change%\' (111 distinct orders, 1 event per order). Aging is pickup-to-final-delivery time; SLA applies the final route rule (24h same-city, 48h inter-city).',
    sql: `WITH city_change_events AS (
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
        ROUND(TIMESTAMPDIFF(SECOND, o.order_pickup_date, o.order_delivery_date) / 3600.0, 2) AS order_aging_hours,
        CASE
            WHEN (TIMESTAMPDIFF(SECOND, o.order_pickup_date, o.order_delivery_date) / 3600.0)
                 > (CASE WHEN o.pickup_city = o.delivery_city THEN 24 ELSE 48 END)
            THEN 'Yes' ELSE 'No'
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
ORDER BY order_aging_hours DESC, order_id ASC;`,
  },
];

export const FULL_SQL_SCRIPT = `-- ============================================================================
-- CarryBee Express Ltd. — Data Analyst Technical Assessment (Task 1: SQL)
-- Generated & Verified Against Provided Excel Datasets (700 Orders, 4,052 Logs)
-- ============================================================================

${SQL_QUESTIONS.map(
  (q) => `-- ----------------------------------------------------------------------------
-- Question ${q.number}: ${q.title}
-- ${q.objective}
-- ----------------------------------------------------------------------------
${q.sql}`
).join('\n\n')}
`;

