
-- =====================================================
-- PROJECT: HOUSE DEBT & RENT COLLECTION MANAGEMENT SYSTEM
-- PHASE IV - TASK 6: CREATE DATABASE VIEWS
-- =====================================================

-- VIEW 1: TENANT RENT STATUS

CREATE OR REPLACE VIEW vw_tenant_rent_status AS
SELECT
    t.tenant_id,
    t.full_name AS tenant_name,
    t.contact,
    t.email,
    tt.is_primary,
    te.tenancy_id,
    te.start_date,
    te.end_date,
    te.monthly_rent,
    te.due_day,
    u.unit_id,
    u.unit_number,
    p.property_id,
    p.address AS property_address,
    ps.schedule_id,
    ps.due_date,
    ps.amount_due,
    ps.status AS payment_status
FROM tenancy_tenants tt
JOIN tenants t
    ON tt.tenant_id = t.tenant_id
JOIN tenancies te
    ON tt.tenancy_id = te.tenancy_id
JOIN units u
    ON te.unit_id = u.unit_id
JOIN properties p
    ON u.property_id = p.property_id
LEFT JOIN payment_schedules ps
    ON te.tenancy_id = ps.tenancy_id;


-- VIEW 2: OVERDUE RENTS

CREATE OR REPLACE VIEW vw_overdue_rents AS
SELECT
    ps.schedule_id,
    te.tenancy_id,
    t.tenant_id,
    t.full_name AS tenant_name,
    t.contact,
    p.address AS property_address,
    u.unit_number,
    ps.due_date,
    ps.amount_due,
    ps.status AS payment_status,
    onot.notice_id,
    onot.notice_date,
    onot.notice_type,
    onot.status AS notice_status
FROM payment_schedules ps
JOIN tenancies te
    ON ps.tenancy_id = te.tenancy_id
JOIN tenancy_tenants tt
    ON te.tenancy_id = tt.tenancy_id
JOIN tenants t
    ON tt.tenant_id = t.tenant_id
JOIN units u
    ON te.unit_id = u.unit_id
JOIN properties p
    ON u.property_id = p.property_id
LEFT JOIN overdue_notices onot
    ON ps.schedule_id = onot.schedule_id
WHERE UPPER(ps.status) = 'OVERDUE';


-- VIEW 3: MAINTENANCE REQUESTS

CREATE OR REPLACE VIEW vw_maintenance_requests AS
SELECT
    mr.maintenance_id,
    mr.request_date,
    mr.description,
    mr.priority,
    u.unit_id,
    u.unit_number,
    p.property_id,
    p.address AS property_address,
    p.type AS property_type,
    l.landlord_id,
    l.full_name AS landlord_name,
    l.phone AS landlord_phone
FROM maintenance_requests mr
JOIN units u
    ON mr.unit_id = u.unit_id
JOIN properties p
    ON u.property_id = p.property_id
JOIN landlords l
    ON p.landlord_id = l.landlord_id;
