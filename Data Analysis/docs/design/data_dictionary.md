# House Debt & Rent Collection Management System

## Physical Data Dictionary and Table Design

### 1. Purpose and Design Notes

This document describes the final database structure for the House Debt & Rent Collection Management System. It defines the purpose of each table, its attributes, Oracle data types, keys, constraints, and relationships.

The final database contains 11 tables:

1. LANDLORDS
2. PROPERTIES
3. UNITS
4. TENANTS
5. TENANCIES
6. TENANCY_TENANTS
7. RENT_PAYMENTS
8. PAYMENT_SCHEDULES
9. EXTENSION_REQUESTS
10. OVERDUE_NOTICES
11. MAINTENANCE_REQUESTS

The original synthetic dataset contains six collections: LANDLORDS, PROPERTIES, UNITS, TENANCIES, RENT_PAYMENTS and MAINTENANCE_REQUESTS. The remaining tables are proposed additions that support the operational requirements of the system.

The dataset is synthetic and is not verified real landlord payment data.

**Key definitions:**

- PK: Primary Key.
- FK: Foreign Key.
- NN: NOT NULL constraint.
- UQ: UNIQUE constraint.
- CK: CHECK constraint.
- Identity: Automatically generated numeric identifier.

The system uses Oracle Database 21c data types. New records must satisfy the defined constraints and business rules.

### 2. Entities and Attributes

#### 2.1 LANDLORDS — Source-derived

**Purpose:** Stores information about landlords or property owners who register properties in the system.

| Attribute | Oracle Data Type | Key | Required | Description |
|---|---|---|---|---|
| landlord_id | NUMBER(10) | PK | Yes | Unique landlord identifier |
| full_name | VARCHAR2(100) | | Yes | Landlord's full name |
| email | VARCHAR2(150) | | No | Landlord's email address |
| phone | VARCHAR2(20) | | No | Landlord's telephone number |

**Constraints and justification:**

- `landlord_id`: Primary key and identity column. Guarantees unique landlord records.
- `full_name`: NOT NULL because every landlord record must have a name.
- `email` and `phone`: Optional because a landlord may not provide both contact methods.

**Source fields:** `id`, `full_name`, `email`, `phone`.

#### 2.2 PROPERTIES — Source-derived

**Purpose:** Stores information about properties owned or managed by landlords.

| Attribute | Oracle Data Type | Key | Required | Description |
|---|---|---|---|---|
| property_id | NUMBER(10) | PK | Yes | Unique property identifier |
| landlord_id | NUMBER(10) | FK | Yes | Landlord responsible for the property |
| address | VARCHAR2(250) | | Yes | Property address or location |
| type | VARCHAR2(30) | | Yes | Property category |
| square_footage | NUMBER(10,2) | | No | Property area |
| year_built | NUMBER(4) | | No | Year the property was built |

**Constraints and justification:**

- `property_id`: Primary key and identity column.
- `landlord_id`: Foreign key referencing `LANDLORDS(landlord_id)`.
- `address` and `type`: NOT NULL because a property needs an identifiable location and category.
- `square_footage`: Optional because the source may not contain property measurements.
- `year_built`: Optional because construction-year information may be unavailable.

**Source fields:** `id`, `landlord_id`, `address`, `type`, `square_footage`, `year_built`.

#### 2.3 UNITS — Source-derived

**Purpose:** Stores individual rental units or apartments belonging to registered properties.

| Attribute | Oracle Data Type | Key | Required | Description |
|---|---|---|---|---|
| unit_id | NUMBER(10) | PK | Yes | Unique rental-unit identifier |
| property_id | NUMBER(10) | FK | Yes | Property containing the unit |
| unit_number | VARCHAR2(30) | | Yes | Unit or apartment number |
| bedrooms | NUMBER(2) | | No | Number of bedrooms |
| bathrooms | NUMBER(3,1) | | No | Number of bathrooms |
| rent_price | NUMBER(12,2) | | Yes | Standard rent price for the unit |

**Constraints and justification:**

- `unit_id`: Primary key and identity column.
- `property_id`: Foreign key referencing `PROPERTIES(property_id)`.
- `unit_number`: NOT NULL for new operational records.
- `bedrooms`: Optional because some source records may not contain this information.
- `bathrooms`: NUMBER(3,1) allows fractional values such as 1.5.
- `rent_price`: NOT NULL because each rental unit must have a recorded standard rent price.

A UNIQUE constraint on `(property_id, unit_number)` is recommended to prevent duplicate unit numbers within the same property.

The source contains missing unit numbers. These records must be reviewed during data cleaning rather than assigned invented values.

**Source fields:** `id`, `property_id`, `unit_number`, `bedrooms`, `bathrooms`, `rent_price`.

#### 2.4 TENANTS — Proposed system entity

**Purpose:** Stores information about tenants who rent registered units.

| Attribute | Oracle Data Type | Key | Required | Description |
|---|---|---|---|---|
| tenant_id | NUMBER(10) | PK | Yes | Unique tenant identifier |
| full_name | VARCHAR2(100) | | Yes | Tenant's full name |
| contact | VARCHAR2(20) | | No | Tenant's telephone/contact information |
| email | VARCHAR2(150) | | No | Tenant's email address |

**Constraints and justification:**

- `tenant_id`: Primary key and identity column.
- `full_name`: NOT NULL because each tenant must have an identifiable name.
- `contact` and `email`: Optional contact information.

The original dataset stores `tenant_name` inside `TENANCIES` but does not provide a separate tenant identifier or reliable tenant contact details. Identical names must not automatically be treated as the same person. Tenant records should be matched only after verification.

#### 2.5 TENANCIES — Source-derived with proposed additions

**Purpose:** Stores rental agreements between tenants and rental units.

| Attribute | Oracle Data Type | Key | Required | Description |
|---|---|---|---|---|
| tenancy_id | NUMBER(10) | PK | Yes | Unique tenancy/agreement identifier |
| unit_id | NUMBER(10) | FK | Yes | Rental unit covered by the agreement |
| start_date | DATE | | Yes | Date the tenancy begins |
| end_date | DATE | | No | Agreed tenancy end date |
| monthly_rent | NUMBER(12,2) | | Yes | Monthly rent agreed in the contract |
| due_day | NUMBER(2) | | Yes | Day of the month rent is due |

**Constraints and justification:**

- `tenancy_id`: Primary key and identity column.
- `unit_id`: Foreign key referencing `UNITS(unit_id)`.
- `start_date`: NOT NULL because every tenancy must have a start date.
- `end_date`: Optional for agreements without a fixed end date.
- `monthly_rent`: NOT NULL because the agreement must specify the rent amount.
- `due_day`: NOT NULL and must be between 1 and 31.

A CHECK constraint should ensure that `end_date` is not earlier than `start_date`.

The original source provides `id`, `unit_id`, `tenant_name`, `start_date` and `end_date`. The `monthly_rent` and `due_day` attributes are proposed additions. Their values must be obtained from an authorized landlord or verified rental agreement.

The tenant relationship is handled through the `TENANCY_TENANTS` junction table, allowing more than one tenant to be associated with a tenancy.

#### 2.6 TENANCY_TENANTS — Proposed junction entity

**Purpose:** Connects tenants to rental agreements. It supports one or multiple tenants sharing a tenancy.

| Attribute | Oracle Data Type | Key | Required | Description |
|---|---|---|---|---|
| tenancy_id | NUMBER(10) | PK, FK | Yes | Tenancy associated with the tenant |
| tenant_id | NUMBER(10) | PK, FK | Yes | Tenant associated with the tenancy |
| is_primary | CHAR(1) | | Yes | Indicates whether the tenant is the primary tenant |

**Constraints and justification:**

- `(tenancy_id, tenant_id)`: Composite primary key prevents the same tenant from being added more than once to the same tenancy.
- `tenancy_id`: Foreign key referencing `TENANCIES(tenancy_id)`.
- `tenant_id`: Foreign key referencing `TENANTS(tenant_id)`.
- `is_primary`: NOT NULL and must contain either `Y` or `N`.

This table avoids storing a single `tenant_id` in `TENANCIES` and provides flexibility when multiple tenants share one rental agreement.

#### 2.7 RENT_PAYMENTS — Source-derived

**Purpose:** Records rent payments received from tenants under their rental agreements.

| Attribute | Oracle Data Type | Key | Required | Description |
|---|---|---|---|---|
| payment_id | NUMBER(10) | PK | Yes | Unique payment identifier |
| tenancy_id | NUMBER(10) | FK | Yes | Tenancy under which payment was made |
| amount | NUMBER(12,2) | | Yes | Full amount received |
| payment_date | DATE | | Yes | Date payment was received |
| payment_method | VARCHAR2(30) | | Yes | Method used to make payment |

**Constraints and justification:**

- `payment_id`: Primary key and identity column.
- `tenancy_id`: Foreign key referencing `TENANCIES(tenancy_id)`.
- `amount`: NOT NULL and must be greater than zero.
- `payment_date`: NOT NULL because each payment must have a recorded date.
- `payment_method`: NOT NULL because the payment method must be recorded.

**Full-payment business rule:**

The system accepts rent payments in full only. Partial payments are not accepted as completed rent payments. The payment amount must match the full outstanding amount for the applicable rent schedule before the schedule can be marked as paid.

The payment must be checked against the relevant tenancy and rent schedule during processing.

**Source fields:** `id`, `tenancy_id`, `amount`, `payment_date`, `payment_method`.

#### 2.8 PAYMENT_SCHEDULES — Proposed system entity

**Purpose:** Stores the rent amounts and due dates that tenants are expected to pay according to their rental agreements.

| Attribute | Oracle Data Type | Key | Required | Description |
|---|---|---|---|---|
| schedule_id | NUMBER(10) | PK | Yes | Unique payment-schedule identifier |
| tenancy_id | NUMBER(10) | FK | Yes | Tenancy associated with the schedule |
| due_date | DATE | | Yes | Date rent must be paid |
| amount_due | NUMBER(12,2) | | Yes | Full rent amount expected |
| status | VARCHAR2(20) | | Yes | Current payment status |

**Constraints and justification:**

- `schedule_id`: Primary key and identity column.
- `tenancy_id`: Foreign key referencing `TENANCIES(tenancy_id)`.
- `due_date`: NOT NULL because every scheduled payment requires a due date.
- `amount_due`: NOT NULL and must be greater than zero.
- `status`: NOT NULL and should be restricted to approved values.

Suggested status values:

- `PENDING`
- `PAID`
- `OVERDUE`
- `EXTENDED`

A UNIQUE constraint on `(tenancy_id, due_date) prevents duplicate rent schedules for the same tenancy and due date.

The system uses this table to track monthly rent obligations and calculate outstanding balances.

#### 2.9 EXTENSION_REQUESTS — Proposed system entity

**Purpose:** Records requests made by tenants to receive additional time to pay rent.

| Attribute | Oracle Data Type | Key | Required | Description |
|---|---|---|---|---|
| extension_id | NUMBER(10) | PK | Yes | Unique extension-request identifier |
| tenancy_id | NUMBER(10) | FK | Yes | Tenancy associated with the request |
| request_date | DATE | | Yes | Date the extension was requested |
| requested_until | DATE | | Yes | Requested final payment date |
| status | VARCHAR2(20) | | Yes | Decision or request status |

**Constraints and justification:**

- `extension_id`: Primary key and identity column.
- `tenancy_id`: Foreign key referencing `TENANCIES(tenancy_id)`.
- `request_date`: NOT NULL because every request must have a recorded date.
- `requested_until`: NOT NULL because the tenant must specify the requested extension date.
- `status`: NOT NULL and restricted to `PENDING`, `APPROVED` or `REJECTED`.

The requested extension date must not be earlier than the request date.

An approved extension is recorded separately. It does not erase the original payment due date. The system uses the approved extension when determining applicable reminders and overdue-notice timing according to the approved business rules.

#### 2.10 OVERDUE_NOTICES — Proposed system entity

**Purpose:** Stores reminders and overdue notices generated or issued for unpaid rent schedules.

| Attribute | Oracle Data Type | Key | Required | Description |
|---|---|---|---|---|
| notice_id | NUMBER(10) | PK | Yes | Unique notice identifier |
| schedule_id | NUMBER(10) | FK | Yes | Rent schedule associated with the notice |
| notice_date | DATE | | Yes | Date notice was generated or issued |
| notice_type | VARCHAR2(30) | | Yes | Type of notice |
| status | VARCHAR2(20) | | Yes | Current notice status |

**Constraints and justification:**

- `notice_id`: Primary key and identity column.
- `schedule_id`: Foreign key referencing `PAYMENT_SCHEDULES(schedule_id)`.
- `notice_date`: NOT NULL because every notice must have a recorded date.
- `notice_type`: NOT NULL because the notice category must be identified.
- `status`: NOT NULL because the notice's processing state must be tracked.

Suggested notice types include `REMINDER` and `OVERDUE`.

Suggested notice statuses include `GENERATED`, `ISSUED` and `CANCELLED`.

A notice references a specific rent schedule. The related tenancy can therefore be identified through the schedule.

Generated notices are not proof of legal eviction. Notice wording and timing must follow the rental agreement and applicable law.

#### 2.11 MAINTENANCE_REQUESTS — Source-derived

**Purpose:** Records maintenance problems reported for rental units.

| Attribute | Oracle Data Type | Key | Required | Description |
|---|---|---|---|---|
| maintenance_id | NUMBER(10) | PK | Yes | Unique maintenance-request identifier |
| unit_id | NUMBER(10) | FK | Yes | Rental unit associated with the request |
| request_date | DATE | | Yes | Date the issue was reported |
| description | VARCHAR2(500) | | No | Description of the maintenance issue |
| priority | VARCHAR2(20) | | Yes | Maintenance priority level |

**Constraints and justification:**

- `maintenance_id`: Primary key and identity column.
- `unit_id`: Foreign key referencing `UNITS(unit_id)`.
- `request_date`: NOT NULL because each request must have a recorded date.
- `description`: Optional for legacy source records because some descriptions are missing. New operational requests should include a meaningful description.
- `priority`: NOT NULL and restricted to approved priority values.

Suggested priority values are `LOW`, `MEDIUM` and `HIGH`.

**Source fields:** `id`, `unit_id`, `request_date`, `description`, `priority`.

### 3. Relationships and Cardinality

The following relationships define how the 11 tables are connected.

| Parent Table | Child Table | Relationship | Explanation |
|---|---|---|---|
| LANDLORDS | PROPERTIES | One-to-Many | One landlord can own or manage many properties. |
| PROPERTIES | UNITS | One-to-Many | One property can contain many rental units. |
| UNITS | TENANCIES | One-to-Many | One unit can have different tenancies over time. |
| TENANCIES | TENANCY_TENANTS | One-to-Many | One tenancy can have multiple associated tenants. |
| TENANTS | TENANCY_TENANTS | One-to-Many | One tenant can participate in different tenancies over time. |
| TENANCIES | RENT_PAYMENTS | One-to-Many | One tenancy can have many recorded payments over time. |
| TENANCIES | PAYMENT_SCHEDULES | One-to-Many | One tenancy can have many monthly rent schedules. |
| TENANCIES | EXTENSION_REQUESTS | One-to-Many | One tenancy can have multiple extension requests. |
| PAYMENT_SCHEDULES | OVERDUE_NOTICES | One-to-Many | One rent schedule can have multiple reminders or notices. |
| UNITS | MAINTENANCE_REQUESTS | One-to-Many | One unit can have many maintenance requests. |

**Relationship implementation:**

- Each child table contains a foreign key referencing its parent table.
- `TENANCY_TENANTS` uses a composite primary key consisting of `tenancy_id` and `tenant_id`.
- Foreign keys maintain referential integrity and prevent references to nonexistent parent records.

### 4. Source-to-Target Mapping Summary

This mapping explains how the original synthetic dataset fields correspond to the final database structure.

| Source Collection | Source Field | Target Table | Target Attribute |
|---|---|---|---|
| landlords | id | LANDLORDS | landlord_id |
| landlords | full_name | LANDLORDS | full_name |
| landlords | email | LANDLORDS | email |
| landlords | phone | LANDLORDS | phone |
| properties | id | PROPERTIES | property_id |
| properties | landlord_id | PROPERTIES | landlord_id |
| properties | address | PROPERTIES | address |
| properties | type | PROPERTIES | type |
| properties | square_footage | PROPERTIES | square_footage |
| properties | year_built | PROPERTIES | year_built |
| units | id | UNITS | unit_id |
| units | property_id | UNITS | property_id |
| units | unit_number | UNITS | unit_number |
| units | bedrooms | UNITS | bedrooms |
| units | bathrooms | UNITS | bathrooms |
| units | rent_price | UNITS | rent_price |
| tenancies | id | TENANCIES | tenancy_id |
| tenancies | unit_id | TENANCIES | unit_id |
| tenancies | tenant_name | TENANTS | full_name, after verification |
| tenancies | start_date | TENANCIES | start_date |
| tenancies | end_date | TENANCIES | end_date |
| rent_payments | id | RENT_PAYMENTS | payment_id |
| rent_payments | tenancy_id | RENT_PAYMENTS | tenancy_id |
| rent_payments | amount | RENT_PAYMENTS | amount |
| rent_payments | payment_date | RENT_PAYMENTS | payment_date |
| rent_payments | payment_method | RENT_PAYMENTS | payment_method |
| maintenance_requests | id | MAINTENANCE_REQUESTS | maintenance_id |
| maintenance_requests | unit_id | MAINTENANCE_REQUESTS | unit_id |
| maintenance_requests | request_date | MAINTENANCE_REQUESTS | request_date |
| maintenance_requests | description | MAINTENANCE_REQUESTS | description |
| maintenance_requests | priority | MAINTENANCE_REQUESTS | priority |

The following tables have no direct source collections and will be populated by the operational system:

- `TENANTS`: Through verified tenant registration or migration.
- `TENANCY_TENANTS`: Through the association of verified tenants with rental agreements.
- `PAYMENT_SCHEDULES`: Generated from tenancy terms and monthly rent obligations.
- `EXTENSION_REQUESTS`: Created when tenants request additional payment time.
- `OVERDUE_NOTICES`: Generated or issued according to payment status and approved notice rules.

The `monthly_rent` and `due_day` values must be obtained from verified agreements or authorized landlord input. They must not be invented during migration.

### 5. Important Database Constraints and Business Rules

The following constraints and rules will guide the Oracle implementation.

| Rule | Implementation | Purpose |
|---|---|---|
| Primary key uniqueness | PRIMARY KEY | Prevent duplicate record identifiers. |
| Foreign key integrity | FOREIGN KEY | Ensure relationships reference existing records. |
| Required fields | NOT NULL | Prevent missing values in essential fields. |
| Positive rent amounts | CHECK | Prevent zero or negative rent amounts. |
| Valid due day | CHECK (`due_day BETWEEN 1 AND 31`) | Ensure a valid monthly due-day value. |
| Valid tenancy dates | CHECK | Prevent an end date earlier than the start date. |
| Valid primary tenant flag | CHECK (`is_primary IN ('Y','N')`) | Allow only valid primary-tenant indicators. |
| Unique unit number | UNIQUE (`property_id`, `unit_number`) | Prevent duplicate unit numbers within one property. |
| Unique monthly schedule | UNIQUE (`tenancy_id`, `due_date`) | Prevent duplicate schedules for the same tenancy and due date. |
| Full rent payment | Business validation | Ensure a payment covers the full amount due before marking a schedule as paid. |
| Valid status values | CHECK | Restrict status fields to approved values. |

Some business rules, especially checking that a payment matches the correct rent schedule, require additional validation in application logic or database procedures. A foreign key alone does not enforce that payment amount rule.

### 6. Identity Column Strategy

Numeric primary keys will use Oracle identity columns:

`GENERATED BY DEFAULT ON NULL AS IDENTITY`

This approach allows Oracle to generate identifiers for new records while also allowing existing source identifiers to be supplied during data migration.

The `TENANCY_TENANTS` table uses a composite primary key and does not require a separate identity column.

### 7. Design Decisions and Justifications

1. **Separate tenant table:** Tenant information is stored independently to avoid repeating tenant details in rental agreements.
2. **TENANCY_TENANTS junction table:** Supports multiple tenants sharing one rental agreement.
3. **Full rent payments only:** The system records complete rent payments and does not treat partial payments as completed monthly rent.
4. **Payment schedules:** Separate monthly schedules allow the system to track due dates, payment status and outstanding debt.
5. **Extension requests:** Requests are recorded separately so landlord decisions can be tracked without deleting the original due date.
6. **Overdue notices:** Notices are connected to specific payment schedules to identify the rent obligation involved.
7. **Maintenance requests:** Maintenance records are connected to rental units for easier property management.
8. **Identity columns:** Allow automatic identifier generation while preserving existing source identifiers during migration.
9. **Foreign keys:** Maintain relationships between landlords, properties, units, tenants, tenancies, payments and notices.
10. **Optional source fields:** Some fields remain optional to accommodate incomplete legacy records while new operational records follow stricter validation rules.

### 8. Data Quality and Migration Considerations

The source dataset is synthetic and contains some missing values. These must be reviewed during cleaning before loading into the final tables.

Important considerations include:

- Missing unit numbers must be investigated rather than silently replaced.
- Missing tenant names must be reviewed before creating tenant records.
- Tenant names must be verified before matching them to existing tenant records.
- Monthly rent and payment due days must come from verified agreements or authorized landlord input.
- Missing maintenance descriptions should be documented during cleaning.
- Unusual payment dates should be investigated before deciding whether they are invalid.
- Parent records must be inserted before their dependent child records.

The synthetic dataset is intended for initial development, testing and demonstration. After implementation, landlords or authorized property managers can enter their own operational data.

### 9. Conclusion

The final database design contains 11 related tables that support landlord registration, property management, rental-unit registration, tenant management, tenancy agreements, full rent payment recording, monthly payment scheduling, extension requests, overdue notices and maintenance tracking.

The design uses Oracle Database 21c data types, primary keys, foreign keys, identity columns and validation constraints to support data integrity and reliable rent collection management.

The design will be implemented and tested in the project database during Phase IV.