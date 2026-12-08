
-- ============================================================
-- Student: Harerimana Jean Claude
-- Student ID: 20251SEN133
-- Group: D
-- Project: House Debt & Rent Collection Management System
-- Phase VI: Advanced Programming and Auditing
-- Purpose: View and verify database audit records
-- ============================================================

-- 1. Display all audit records.
SELECT
    audit_id,
    db_username,
    event_timestamp,
    table_name,
    operation,
    result,
    details
FROM audit_log
ORDER BY audit_id;

-- 2. Count allowed and denied operations.
SELECT
    result,
    COUNT(*) AS total_attempts
FROM audit_log
GROUP BY result
ORDER BY result;

-- 3. Count operations by type and result.
SELECT
    operation,
    result,
    COUNT(*) AS total_attempts
FROM audit_log
GROUP BY operation, result
ORDER BY operation, result;

-- 4. Display denied operations only.
SELECT
    db_username,
    table_name,
    operation,
    details,
    event_timestamp
FROM audit_log
WHERE result = 'DENIED'
ORDER BY event_timestamp DESC;

-- 5. Display allowed operations only.
SELECT
    db_username,
    table_name,
    operation,
    details,
    event_timestamp
FROM audit_log
WHERE result = 'ALLOWED'
ORDER BY event_timestamp DESC;