
-- =========================================================
-- Student: Harerimana Jean Claude
-- Student ID: 20251SEN133
-- Group: D
-- Project: House Debt & Rent Collection Management System
-- Phase VI: Audit Verification
-- =========================================================

-- Display all recorded attempts
SELECT
    audit_id,
    db_username,
    table_name,
    operation,
    result,
    event_timestamp,
    details
FROM audit_log
ORDER BY audit_id;

-- Count allowed and denied attempts
SELECT
    result,
    COUNT(*) AS total_attempts
FROM audit_log
GROUP BY result
ORDER BY result;