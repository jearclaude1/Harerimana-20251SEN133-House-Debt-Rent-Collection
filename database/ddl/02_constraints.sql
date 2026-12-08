
-- =====================================================
-- PROJECT: HOUSE DEBT & RENT COLLECTION MANAGEMENT SYSTEM
-- PHASE IV - TASK 3
-- FILE: 02_constraints.sql
-- PURPOSE: Define primary keys and foreign keys
-- =====================================================

-- 1. LANDLORDS
ALTER TABLE landlords
ADD CONSTRAINT pk_landlords
PRIMARY KEY (landlord_id);

-- 2. PROPERTIES
ALTER TABLE properties
ADD CONSTRAINT pk_properties
PRIMARY KEY (property_id);

ALTER TABLE properties
ADD CONSTRAINT fk_properties_landlords
FOREIGN KEY (landlord_id)
REFERENCES landlords(landlord_id);

-- 3. UNITS
ALTER TABLE units
ADD CONSTRAINT pk_units
PRIMARY KEY (unit_id);

ALTER TABLE units
ADD CONSTRAINT fk_units_properties
FOREIGN KEY (property_id)
REFERENCES properties(property_id);

-- 4. TENANTS
ALTER TABLE tenants
ADD CONSTRAINT pk_tenants
PRIMARY KEY (tenant_id);

-- 5. TENANCIES
ALTER TABLE tenancies
ADD CONSTRAINT pk_tenancies
PRIMARY KEY (tenancy_id);

ALTER TABLE tenancies
ADD CONSTRAINT fk_tenancies_units
FOREIGN KEY (unit_id)
REFERENCES units(unit_id);

-- 6. RENT_PAYMENTS
ALTER TABLE rent_payments
ADD CONSTRAINT pk_rent_payments
PRIMARY KEY (payment_id);

ALTER TABLE rent_payments
ADD CONSTRAINT fk_payments_tenancies
FOREIGN KEY (tenancy_id)
REFERENCES tenancies(tenancy_id);

-- 7. PAYMENT_SCHEDULES
ALTER TABLE payment_schedules
ADD CONSTRAINT pk_payment_schedules
PRIMARY KEY (schedule_id);

ALTER TABLE payment_schedules
ADD CONSTRAINT fk_schedules_tenancies
FOREIGN KEY (tenancy_id)
REFERENCES tenancies(tenancy_id);

-- 8. EXTENSION_REQUESTS
ALTER TABLE extension_requests
ADD CONSTRAINT pk_extension_requests
PRIMARY KEY (extension_id);

ALTER TABLE extension_requests
ADD CONSTRAINT fk_extensions_tenancies
FOREIGN KEY (tenancy_id)
REFERENCES tenancies(tenancy_id);

-- 9. OVERDUE_NOTICES
ALTER TABLE overdue_notices
ADD CONSTRAINT pk_overdue_notices
PRIMARY KEY (notice_id);

ALTER TABLE overdue_notices
ADD CONSTRAINT fk_notices_schedules
FOREIGN KEY (schedule_id)
REFERENCES payment_schedules(schedule_id);

-- 10. MAINTENANCE_REQUESTS
ALTER TABLE maintenance_requests
ADD CONSTRAINT pk_maintenance_requests
PRIMARY KEY (maintenance_id);

ALTER TABLE maintenance_requests
ADD CONSTRAINT fk_maintenance_units
FOREIGN KEY (unit_id)
REFERENCES units(unit_id);

-- 11. TENANCY_TENANTS
ALTER TABLE tenancy_tenants
ADD CONSTRAINT pk_tenancy_tenants
PRIMARY KEY (tenancy_id, tenant_id);

ALTER TABLE tenancy_tenants
ADD CONSTRAINT fk_tt_tenancies
FOREIGN KEY (tenancy_id)
REFERENCES tenancies(tenancy_id);

ALTER TABLE tenancy_tenants
ADD CONSTRAINT fk_tt_tenants
FOREIGN KEY (tenant_id)
REFERENCES tenants(tenant_id);

-- =====================================================
-- END OF SCRIPT
-- =====================================================
