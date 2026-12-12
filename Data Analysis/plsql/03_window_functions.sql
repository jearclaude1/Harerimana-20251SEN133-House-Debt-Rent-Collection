
-- 1. ROW_NUMBER: Number payments from newest to oldest
SELECT payment_id, tenancy_id, amount, payment_date,
       ROW_NUMBER() OVER (
           PARTITION BY tenancy_id
           ORDER BY payment_date DESC
       ) AS payment_number
FROM rent_payments;

-- 2. RANK: Rank tenancies by total rent paid
SELECT tenancy_id, total_paid,
       RANK() OVER (ORDER BY total_paid DESC) AS rent_rank
FROM (
    SELECT tenancy_id, SUM(amount) AS total_paid
    FROM rent_payments
    GROUP BY tenancy_id
);

-- 3. LAG: Compare each payment with the previous payment
SELECT payment_id, tenancy_id, amount, payment_date,
       LAG(amount) OVER (
           PARTITION BY tenancy_id
           ORDER BY payment_date
       ) AS previous_payment
FROM rent_payments;

-- 4. SUM: Calculate running total of rent payments
SELECT payment_id, tenancy_id, amount, payment_date,
       SUM(amount) OVER (
           PARTITION BY tenancy_id
           ORDER BY payment_date, payment_id
           ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
       ) AS running_total
FROM rent_payments;