# House Debt & Rent Collection Management System
## Logical Data Dictionary

### 1. Purpose and design notes

This dictionary describes the proposed logical database structure. It distinguishes source-derived attributes from proposed system attributes.

The synthetic source dataset contains `LANDLORDS`, `PROPERTIES`, `UNITS`, `TENANCIES`, `RENT_PAYMENTS` and `MAINTENANCE_REQUESTS`. `TENANTS`, `PAYMENT_SCHEDULES`, `PAYMENT_ALLOCATIONS`, `EXTENSION_REQUESTS` and `OVERDUE_NOTICES` are proposed additions for the approved system workflow; they are not separate source collections.

The dataset is synthetic and is not verified real landlord payment data.

PK = Primary Key; FK = Foreign Key. Required indicates whether a valid new operational record must supply the value. Unique indicates whether duplicates are prohibited. Oracle data types and sizes are intentionally omitted at the logical-design stage.

### 2. Entities and attributes

#### 2.1 LANDLORDS — source-derived

| Attribute | Key | Meaning | Required | Unique |
|---|---|---|---|---|
| landlord_id | PK | Unique landlord identifier | Yes | Yes |
| full_name | | Landlord's full name | Yes | No |
| email | | Landlord's email address | No | No |
| phone | | Landlord's telephone number | No | No |

Source fields: `id`, `full_name`, `email`, `phone`.

#### 2.2 PROPERTIES — source-derived

| Attribute | Key | Meaning | Required | Unique |
|---|---|---|---|---|
| property_id | PK | Unique property identifier | Yes | Yes |
| landlord_id | FK | Owner/manager responsible for the property | Yes | No |
| address | | Property address/location | Yes | No |
| property_type | | Property category | Yes | No |
| square_footage | | Property area as recorded in source | No | No |
| year_built | | Year property was built | No | No |

Source fields: `id`, `landlord_id`, `address`, `type`, `square_footage`, `year_built`.

The source field `type` maps to the target attribute `property_type`.

#### 2.3 UNITS — source-derived

| Attribute | Key | Meaning | Required | Unique |
|---|---|---|---|---|
| unit_id | PK | Unique rental-unit identifier | Yes | Yes |
| property_id | FK | Property containing the unit | Yes | No |
| unit_number | | Unit/apartment identifier within property | Yes* | No |
| bedrooms | | Number of bedrooms | No | No |
| bathrooms | | Number of bathrooms | No | No |
| rent_price | | Rent price recorded for the unit | Yes | No |

Source fields: `id`, `property_id`, `unit_number`, `bedrooms`, `bathrooms`, `rent_price`.

The source has missing unit numbers. New operational records should have a unit identifier; existing missing values must be reviewed during cleaning rather than silently altered.

#### 2.4 TENANTS — proposed system entity

| Attribute | Key | Meaning | Required | Unique |
|---|---|---|---|---|
| tenant_id | PK | Unique tenant identifier | Yes | Yes |
| full_name | | Tenant's full name | Yes | No |
| contact | | Tenant telephone/contact information | No | No |
| email | | Tenant email address | No | No |

The source stores `tenant_name` in `TENANCIES` but has no separate tenant ID or reliable tenant contact fields. Do not assume two identical names refer to the same person; verify before matching records.

#### 2.5 TENANCIES — source-derived with proposed additions

| Attribute | Key | Meaning | Required | Unique |
|---|---|---|---|---|
| tenancy_id | PK | Unique tenancy/agreement identifier | Yes | Yes |
| unit_id | FK | Rental unit covered by agreement | Yes | No |
| tenant_id | FK | Tenant entering agreement | Yes | No |
| start_date | | Tenancy start date | Yes | No |
| end_date | | Agreed end date, when applicable | No | No |
| monthly_rent | | Monthly rent agreed for this tenancy | Yes | No |
| due_day | | Day of month rent is due under agreement | Yes | No |

Source fields: `id`, `unit_id`, `tenant_name`, `start_date`, `end_date`.

`tenant_id`, `monthly_rent` and `due_day` are proposed. `tenant_name` must be reconciled to a verified `TENANTS` record during migration. Capture agreed rent and due day from the rental agreement or authorized landlord input.

#### 2.6 RENT_PAYMENTS — source-derived

| Attribute | Key | Meaning | Required | Unique |
|---|---|---|---|---|
| payment_id | PK | Unique payment identifier | Yes | Yes |
| tenancy_id | FK | Tenancy under which the payment was made | Yes | No |
| amount | | Total amount received | Yes | No |
| payment_date | | Date payment was received | Yes | No |
| payment_method | | Method used to pay | Yes | No |

Source fields: `id`, `tenancy_id`, `amount`, `payment_date`, `payment_method`.

A payment may be allocated to one or more scheduled installments through `PAYMENT_ALLOCATIONS`. The payment's tenancy must match the tenancy of the schedules receiving its allocations.

#### 2.7 PAYMENT_SCHEDULES — proposed system entity

| Attribute | Key | Meaning | Required | Unique |
|---|---|---|---|---|
| schedule_id | PK | Unique scheduled installment identifier | Yes | Yes |
| tenancy_id | FK | Tenancy for which rent is due | Yes | No |
| due_date | | Date installment is due | Yes | No |
| amount_due | | Amount expected for installment | Yes | No |
| status | | State such as pending, partially paid or paid | Yes | No |

Supports monthly due-date tracking. Consider a uniqueness constraint on `(tenancy_id, due_date)` in physical design.

#### 2.8 PAYMENT_ALLOCATIONS — proposed system entity

| Attribute | Key | Meaning | Required | Unique |
|---|---|---|---|---|
| allocation_id | PK | Unique payment-allocation identifier | Yes | Yes |
| payment_id | FK | Payment being allocated | Yes | No |
| schedule_id | FK | Rent installment receiving the allocation | Yes | No |
| allocated_amount | | Amount of the payment applied to the installment | Yes | No |

This entity connects payments to scheduled installments. It supports partial payments, multiple payments against one installment, and one payment being distributed across multiple installments.

The total allocated amount for a payment must not exceed the amount received. The total allocated to an installment is used to determine whether it is pending, partially paid or fully paid. These rules will be enforced during physical database design and implementation.

#### 2.9 EXTENSION_REQUESTS — proposed system entity

| Attribute | Key | Meaning | Required | Unique |
|---|---|---|---|---|
| extension_id | PK | Unique extension-request identifier | Yes | Yes |
| schedule_id | FK | Specific rent installment associated with request | Yes | No |
| request_date | | Date tenant requested extra time | Yes | No |
| requested_until | | Date until which tenant requests extra time | Yes | No |
| status | | Decision/state: pending, approved or rejected | Yes | No |

An extension request applies to a specific scheduled installment. An approved extension is recorded separately and does not automatically change the original due date. The system should use the approved extension date when determining the applicable reminder and overdue-notice timing, according to the approved business rules.

#### 2.10 OVERDUE_NOTICES — proposed system entity

| Attribute | Key | Meaning | Required | Unique |
|---|---|---|---|---|
| notice_id | PK | Unique notice identifier | Yes | Yes |
| schedule_id | FK | Specific rent installment associated with notice | Yes | No |
| notice_date | | Date notice was generated or issued | Yes | No |
| notice_type | | Category, such as reminder or overdue notice | Yes | No |
| status | | State such as generated, issued or cancelled | Yes | No |

The notice references a specific `PAYMENT_SCHEDULES` record; the tenancy can be identified through that schedule. Notices are not proof of legal eviction. Wording and timing must follow the rental agreement and applicable law.

#### 2.11 MAINTENANCE_REQUESTS — source-derived

| Attribute | Key | Meaning | Required | Unique |
|---|---|---|---|---|
| maintenance_id | PK | Unique maintenance-request identifier | Yes | Yes |
| unit_id | FK | Unit associated with request | Yes | No |
| request_date | | Date issue was reported | Yes | No |
| description | | Description of maintenance issue | No* | No |
| priority | | Priority level, e.g. low, medium or high | Yes | No |

Source fields: `id`, `unit_id`, `request_date`, `description`, `priority`.

The source contains missing descriptions; review them during cleaning. The operational system may require a description for new requests.

### 3. Relationships and cardinality

| Parent | Child | Relationship | Child-side requirement |
|---|---|---|---|
| LANDLORDS | PROPERTIES | One landlord to zero or many properties | Each property references one landlord |
| PROPERTIES | UNITS | One property to zero or many units | Each unit references one property |
| UNITS | TENANCIES | One unit to zero or many tenancies over time | Each tenancy references one unit |
| TENANTS | TENANCIES | One tenant to zero or many tenancies over time | Each tenancy references one tenant |
| TENANCIES | RENT_PAYMENTS | One tenancy to zero or many payments | Each payment references one tenancy |
| TENANCIES | PAYMENT_SCHEDULES | One tenancy to zero or many scheduled installments | Each schedule references one tenancy |
| RENT_PAYMENTS | PAYMENT_ALLOCATIONS | One payment to zero or many allocations | Each allocation references one payment |
| PAYMENT_SCHEDULES | PAYMENT_ALLOCATIONS | One schedule to zero or many allocations | Each allocation references one schedule |
| PAYMENT_SCHEDULES | EXTENSION_REQUESTS | One schedule to zero or many extension requests | Each request references one schedule |
| PAYMENT_SCHEDULES | OVERDUE_NOTICES | One schedule to zero or many notices | Each notice references one schedule |
| UNITS | MAINTENANCE_REQUESTS | One unit to zero or many maintenance requests | Each request references one unit |

The source checks found no missing values in the five existing FK columns and no invalid FK references. Parent records without child records were also observed. Confirm final business rules before implementation.

### 4. Source-to-target mapping summary

| Source collection | Source field | Target entity | Target attribute |
|---|---|---|---|
| landlords | id | LANDLORDS | landlord_id |
| landlords | full_name | LANDLORDS | full_name |
| landlords | email | LANDLORDS | email |
| landlords | phone | LANDLORDS | phone |
| properties | id | PROPERTIES | property_id |
| properties | landlord_id | PROPERTIES | landlord_id |
| properties | address | PROPERTIES | address |
| properties | type | PROPERTIES | property_type |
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
| tenancies | tenant_name | TENANTS / TENANCIES | Verify/match tenant, then store tenant_id in TENANCIES |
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

`PAYMENT_SCHEDULES`, `PAYMENT_ALLOCATIONS`, `EXTENSION_REQUESTS` and `OVERDUE_NOTICES` have no direct source collection. Their records are created by the system from tenancy terms, payment activity and landlord decisions. `TENANTS` is populated through verified tenant registration/migration.

### 5. Design decisions to confirm before physical implementation

1. Confirm whether tenant contact details are required at registration.
2. Confirm whether one tenancy can include multiple tenants. If yes, use a junction table such as `TENANCY_TENANTS` instead of a single `tenant_id` in `TENANCIES`.
3. Confirm the rules for allocating partial payments, including how to handle unallocated amounts and payments covering multiple installments.
4. Define how extension approvals affect reminders and overdue-notice timing. The original due date should remain recorded.
5. Confirm notice templates, approval permissions and legal review requirements.
6. Define controlled values for statuses, payment methods, property types and priorities.
7. Define uniqueness rules, such as unit number within a property and schedule due date within a tenancy.
8. Verify missing or suspicious source values before loading them into the operational database.
9. Define rules to prevent a payment from being allocated to a schedule belonging to a different tenancy.

### 6. Physical design note

Oracle data types, column lengths, check constraints, unique constraints, indexes, identity/sequence strategy, triggers and PL/SQL automation will be defined during physical database design and implementation. They are intentionally excluded from this logical data dictionary.