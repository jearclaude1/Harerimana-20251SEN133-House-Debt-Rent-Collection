-- Phase IV – Task 5
-- Additional indexes for foreign keys and common searches

CREATE INDEX idx_properties_landlord
ON properties (landlord_id);

CREATE INDEX idx_units_property
ON units (property_id);

CREATE INDEX idx_tenancies_unit
ON tenancies (unit_id);

CREATE INDEX idx_rent_payments_tenancy
ON rent_payments (tenancy_id);

CREATE INDEX idx_payment_schedules_tenancy
ON payment_schedules (tenancy_id);

CREATE INDEX idx_payment_schedules_status
ON payment_schedules (status);

CREATE INDEX idx_extensions_tenancy
ON extension_requests (tenancy_id);

CREATE INDEX idx_overdue_notices_schedule
ON overdue_notices (schedule_id);

CREATE INDEX idx_maintenance_unit
ON maintenance_requests (unit_id);

CREATE INDEX idx_tenancy_tenants_tenant
ON tenancy_tenants (tenant_id);