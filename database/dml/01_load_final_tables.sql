
-- ============================================================
-- PROJECT: HOUSE DEBT & RENT COLLECTION MANAGEMENT SYSTEM
-- PHASE IV - TASK 9: LOAD CLEANED DATA INTO FINAL TABLES
-- DATABASE: D_20251SEN133_JEAN_RENT_DB
-- USER: JEAN_ADMIN
-- ============================================================

SET SERVEROUTPUT ON
SET DEFINE OFF
SET ECHO ON

WHENEVER SQLERROR EXIT SQL.SQLCODE ROLLBACK

PROMPT ==========================================
PROMPT TASK 9 - FINAL DATA LOADING
PROMPT ==========================================

-- ------------------------------------------------------------
-- 0. SAFETY CHECK
-- Stop if any destination table already contains records.
-- This prevents duplicate loading if the script is rerun.
-- ------------------------------------------------------------

DECLARE
    v_count NUMBER;
BEGIN
    SELECT COUNT(*) INTO v_count FROM LANDLORDS;
    IF v_count > 0 THEN
        RAISE_APPLICATION_ERROR(-20001, 'LANDLORDS is not empty.');
    END IF;

    SELECT COUNT(*) INTO v_count FROM PROPERTIES;
    IF v_count > 0 THEN
        RAISE_APPLICATION_ERROR(-20002, 'PROPERTIES is not empty.');
    END IF;

    SELECT COUNT(*) INTO v_count FROM UNITS;
    IF v_count > 0 THEN
        RAISE_APPLICATION_ERROR(-20003, 'UNITS is not empty.');
    END IF;

    SELECT COUNT(*) INTO v_count FROM TENANTS;
    IF v_count > 0 THEN
        RAISE_APPLICATION_ERROR(-20004, 'TENANTS is not empty.');
    END IF;

    SELECT COUNT(*) INTO v_count FROM TENANCIES;
    IF v_count > 0 THEN
        RAISE_APPLICATION_ERROR(-20005, 'TENANCIES is not empty.');
    END IF;

    SELECT COUNT(*) INTO v_count FROM TENANCY_TENANTS;
    IF v_count > 0 THEN
        RAISE_APPLICATION_ERROR(-20006, 'TENANCY_TENANTS is not empty.');
    END IF;

    SELECT COUNT(*) INTO v_count FROM RENT_PAYMENTS;
    IF v_count > 0 THEN
        RAISE_APPLICATION_ERROR(-20007, 'RENT_PAYMENTS is not empty.');
    END IF;

    SELECT COUNT(*) INTO v_count FROM MAINTENANCE_REQUESTS;
    IF v_count > 0 THEN
        RAISE_APPLICATION_ERROR(-20008, 'MAINTENANCE_REQUESTS is not empty.');
    END IF;

    DBMS_OUTPUT.PUT_LINE('Safety check passed. Destination tables are empty.');
END;
/

-- ------------------------------------------------------------
-- 1. LOAD LANDLORDS
-- ------------------------------------------------------------

INSERT INTO LANDLORDS (
    LANDLORD_ID, FULL_NAME, EMAIL, PHONE
)
SELECT
    TO_NUMBER(TRIM(ID)),
    TRIM(FULL_NAME),
    NULLIF(TRIM(EMAIL), ''),
    NULLIF(TRIM(PHONE), '')
FROM STG_LANDLORDS;

PROMPT Landlords loaded.

-- ------------------------------------------------------------
-- 2. LOAD PROPERTIES
-- ------------------------------------------------------------

INSERT INTO PROPERTIES (
    PROPERTY_ID, LANDLORD_ID, ADDRESS, TYPE,
    SQUARE_FOOTAGE, YEAR_BUILT
)
SELECT
    TO_NUMBER(TRIM(ID)),
    TO_NUMBER(TRIM(LANDLORD_ID)),
    TRIM(ADDRESS),
    NULLIF(TRIM(TYPE), ''),
    TO_NUMBER(TRIM(SQUARE_FOOTAGE),
        '9999999990D99',
        'NLS_NUMERIC_CHARACTERS=.,'),
    TO_NUMBER(TRIM(YEAR_BUILT))
FROM STG_PROPERTIES;

PROMPT Properties loaded.

-- ------------------------------------------------------------
-- 3. LOAD UNITS
--
-- Unit numbers longer than 30 characters are not valid
-- unit identifiers in this dataset. Keep original values
-- in staging and load NULL into the final UNIT_NUMBER field.
-- ------------------------------------------------------------

INSERT INTO UNITS (
    UNIT_ID, PROPERTY_ID, UNIT_NUMBER,
    BEDROOMS, BATHROOMS, RENT_PRICE
)
SELECT
    TO_NUMBER(TRIM(ID)),
    TO_NUMBER(TRIM(PROPERTY_ID)),
    CASE
        WHEN LENGTH(TRIM(UNIT_NUMBER)) <= 30
        THEN NULLIF(TRIM(UNIT_NUMBER), '')
        ELSE NULL
    END,
    TO_NUMBER(TRIM(BEDROOMS)),
    TO_NUMBER(TRIM(BATHROOMS),
        '999D9',
        'NLS_NUMERIC_CHARACTERS=.,'),
    TO_NUMBER(TRIM(RENT_PRICE),
        '9999999990D99',
        'NLS_NUMERIC_CHARACTERS=.,')
FROM STG_UNITS;

PROMPT Units loaded. Oversized unit numbers were set to NULL.

-- ------------------------------------------------------------
-- 4. LOAD TENANTS
--
-- The source provides tenant names only.
-- Contact and email are not invented.
-- Names are grouped without case sensitivity.
-- ------------------------------------------------------------

INSERT INTO TENANTS (FULL_NAME)
SELECT MIN(TRIM(TENANT_NAME))
FROM STG_TENANCIES
WHERE TENANT_NAME IS NOT NULL
  AND TRIM(TENANT_NAME) IS NOT NULL
GROUP BY UPPER(TRIM(TENANT_NAME));

PROMPT Tenants loaded.

-- ------------------------------------------------------------
-- 5. LOAD TENANCIES
--
-- MONTHLY_RENT: derived from associated UNIT.RENT_PRICE.
-- DUE_DAY: derived from the day of START_DATE.
-- These are documented assumptions, not source fields.
-- ------------------------------------------------------------

INSERT INTO TENANCIES (
    TENANCY_ID, UNIT_ID, START_DATE,
    END_DATE, MONTHLY_RENT, DUE_DAY
)
SELECT
    TO_NUMBER(TRIM(S.ID)),
    TO_NUMBER(TRIM(S.UNIT_ID)),
    TO_DATE(TRIM(S.START_DATE), 'YYYY-MM-DD'),
    CASE
        WHEN TRIM(S.END_DATE) IS NOT NULL
        THEN TO_DATE(TRIM(S.END_DATE), 'YYYY-MM-DD')
        ELSE NULL
    END,
    U.RENT_PRICE,
    TO_NUMBER(TO_CHAR(
        TO_DATE(TRIM(S.START_DATE), 'YYYY-MM-DD'),
        'DD'
    ))
FROM STG_TENANCIES S
JOIN UNITS U
    ON U.UNIT_ID = TO_NUMBER(TRIM(S.UNIT_ID));

PROMPT Tenancies loaded.

-- ------------------------------------------------------------
-- 6. LINK TENANTS TO TENANCIES
-- Missing tenant names are not assigned invented tenants.
-- ------------------------------------------------------------

INSERT INTO TENANCY_TENANTS (
    TENANCY_ID, TENANT_ID, IS_PRIMARY
)
SELECT
    T.TENANCY_ID,
    N.TENANT_ID,
    'Y'
FROM STG_TENANCIES S
JOIN TENANCIES T
    ON T.TENANCY_ID = TO_NUMBER(TRIM(S.ID))
JOIN TENANTS N
    ON UPPER(TRIM(N.FULL_NAME)) =
       UPPER(TRIM(S.TENANT_NAME))
WHERE S.TENANT_NAME IS NOT NULL
  AND TRIM(S.TENANT_NAME) IS NOT NULL;

PROMPT Tenant-tenancy relationships loaded.

-- ------------------------------------------------------------
-- 7. LOAD RENT PAYMENTS
-- Preserve all source records, including date anomalies.
-- ------------------------------------------------------------

INSERT INTO RENT_PAYMENTS (
    PAYMENT_ID, TENANCY_ID, AMOUNT,
    PAYMENT_DATE, PAYMENT_METHOD
)
SELECT
    TO_NUMBER(TRIM(ID)),
    TO_NUMBER(TRIM(TENANCY_ID)),
    TO_NUMBER(TRIM(AMOUNT),
        '9999999990D99',
        'NLS_NUMERIC_CHARACTERS=.,'),
    TO_DATE(TRIM(PAYMENT_DATE), 'YYYY-MM-DD'),
    TRIM(PAYMENT_METHOD)
FROM STG_RENT_PAYMENTS;

PROMPT Rent payments loaded.

-- ------------------------------------------------------------
-- 8. LOAD MAINTENANCE REQUESTS
-- Missing descriptions receive a clearly labelled placeholder.
-- ------------------------------------------------------------

INSERT INTO MAINTENANCE_REQUESTS (
    MAINTENANCE_ID, UNIT_ID, REQUEST_DATE,
    DESCRIPTION, PRIORITY
)
SELECT
    TO_NUMBER(TRIM(ID)),
    TO_NUMBER(TRIM(UNIT_ID)),
    TO_DATE(TRIM(REQUEST_DATE), 'YYYY-MM-DD'),
    NVL(NULLIF(TRIM(DESCRIPTION), ''),
        'Not provided in source dataset'),
    TRIM(PRIORITY)
FROM STG_MAINTENANCE_REQUESTS;

PROMPT Maintenance requests loaded.

-- ------------------------------------------------------------
-- 9. COMMIT
-- ------------------------------------------------------------

COMMIT;

PROMPT ==========================================
PROMPT TASK 9 LOADING COMPLETED SUCCESSFULLY
PROMPT ==========================================

-- ------------------------------------------------------------
-- 10. FINAL RECORD COUNTS
-- ------------------------------------------------------------

SELECT 'LANDLORDS' AS TABLE_NAME, COUNT(*) AS TOTAL_RECORDS
FROM LANDLORDS
UNION ALL
SELECT 'PROPERTIES', COUNT(*) FROM PROPERTIES
UNION ALL
SELECT 'UNITS', COUNT(*) FROM UNITS
UNION ALL
SELECT 'TENANTS', COUNT(*) FROM TENANTS
UNION ALL
SELECT 'TENANCIES', COUNT(*) FROM TENANCIES
UNION ALL
SELECT 'TENANCY_TENANTS', COUNT(*) FROM TENANCY_TENANTS
UNION ALL
SELECT 'RENT_PAYMENTS', COUNT(*) FROM RENT_PAYMENTS
UNION ALL
SELECT 'MAINTENANCE_REQUESTS', COUNT(*) FROM MAINTENANCE_REQUESTS
UNION ALL
SELECT 'PAYMENT_SCHEDULES', COUNT(*) FROM PAYMENT_SCHEDULES
UNION ALL
SELECT 'EXTENSION_REQUESTS', COUNT(*) FROM EXTENSION_REQUESTS
UNION ALL
SELECT 'OVERDUE_NOTICES', COUNT(*) FROM OVERDUE_NOTICES
ORDER BY TABLE_NAME;

PROMPT ==========================================
PROMPT END OF TASK 9
PROMPT ==========================================