
-- =====================================================
-- PROJECT: HOUSE DEBT & RENT COLLECTION MANAGEMENT SYSTEM
-- PHASE IV - TASK 7
-- CREATE RAW STAGING TABLES
-- Source: Rental Management Dataset (CC0 1.0)
-- Total source records: 900
-- =====================================================

-- 1. LANDLORDS: 50 records
CREATE TABLE stg_landlords (
    id VARCHAR2(4000),
    full_name VARCHAR2(4000),
    email VARCHAR2(4000),
    phone VARCHAR2(4000)
);

-- 2. PROPERTIES: 100 records
CREATE TABLE stg_properties (
    id VARCHAR2(4000),
    landlord_id VARCHAR2(4000),
    address VARCHAR2(4000),
    type VARCHAR2(4000),
    square_footage VARCHAR2(4000),
    year_built VARCHAR2(4000)
);

-- 3. UNITS: 200 records
CREATE TABLE stg_units (
    id VARCHAR2(4000),
    property_id VARCHAR2(4000),
    unit_number VARCHAR2(4000),
    bedrooms VARCHAR2(4000),
    bathrooms VARCHAR2(4000),
    rent_price VARCHAR2(4000)
);

-- 4. TENANCIES: 150 records
CREATE TABLE stg_tenancies (
    id VARCHAR2(4000),
    unit_id VARCHAR2(4000),
    tenant_name VARCHAR2(4000),
    start_date VARCHAR2(4000),
    end_date VARCHAR2(4000)
);

-- 5. RENT PAYMENTS: 300 records
CREATE TABLE stg_rent_payments (
    id VARCHAR2(4000),
    tenancy_id VARCHAR2(4000),
    amount VARCHAR2(4000),
    payment_date VARCHAR2(4000),
    payment_method VARCHAR2(4000)
);

-- 6. MAINTENANCE REQUESTS: 100 records
CREATE TABLE stg_maintenance_requests (
    id VARCHAR2(4000),
    unit_id VARCHAR2(4000),
    request_date VARCHAR2(4000),
    description VARCHAR2(4000),
    priority VARCHAR2(4000)
);


SELECT COUNT(*) AS TOTAL_RECORDS
FROM STG_LANDLORDS;

SELECT *
FROM STG_LANDLORDS
FETCH FIRST 5 ROWS ONLY;

