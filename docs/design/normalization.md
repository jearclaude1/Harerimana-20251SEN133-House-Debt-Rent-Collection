# Database Normalization Analysis

**Project:** House Debt & Rent Collection Management System  
**Student:** Harerimana Jean Claude  
**Student ID:** 20251SEN133  
**Course:** INSY 8311 – Database Development with PL/SQL

## 1. Introduction and Source Dataset Structure

The purpose of this analysis is to examine the structure of the rental management dataset and demonstrate how rental information can be organized into related database tables using normalization principles.

The source dataset is a synthetic Rental Management Dataset obtained from:

https://databasesample.com/datasets/rental-management

The dataset is provided under the CC0 1.0 licence and contains 900 records distributed across six JSON collections.

| Collection | Number of records | Attributes |
|---|---:|---:|
| Landlords | 50 | 4 |
| Properties | 100 | 6 |
| Units | 200 | 6 |
| Tenancies | 150 | 5 |
| Rent Payments | 300 | 5 |
| Maintenance Requests | 100 | 5 |
| **Total** | **900** | **31** |

The six collections represent different parts of the rental management process:

- **Landlords:** Stores landlord identification and contact information.
- **Properties:** Stores property information and the landlord associated with each property.
- **Units:** Stores individual rental units belonging to properties.
- **Tenancies:** Stores tenant names and rental periods associated with units.
- **Rent Payments:** Stores payment amounts, dates, methods and associated tenancy records.
- **Maintenance Requests:** Stores maintenance information associated with rental units.

The collections are connected through identifier fields. For example, `landlord_id` connects properties to landlords, while `property_id` connects units to properties.

### 1.1 Important Observation About the Source Structure

The original dataset is not one large flat table. It is already divided into six separate JSON collections. Therefore, this analysis does not incorrectly describe the original file as a single unnormalized table.

To demonstrate normalization from UNF to 3NF, a combined rental-management view is constructed from actual related records using the foreign-key relationships. This view illustrates how information from different rental-management entities can appear together and why it should be organized into separate related tables.

The original raw dataset remains unchanged. In the examples displayed in this report, personal-looking names, email addresses and phone numbers are anonymized. Record identifiers and relevant non-personal source values are retained.

## 2. Unnormalized Form (UNF)

Unnormalized Form (UNF) describes a data structure that may contain repeating groups, multiple values in one field, or nested records that have not yet been organized into relational tables.

For this project, a conceptual rental-management record can combine landlord, property, unit, tenancy and payment information.

### 2.1 Examples of a Combined Rental-Management View

The following five rows are actual connected records from the source dataset. Each row combines information from the related landlord, property, unit, tenancy and rent-payment collections.

| Payment ID | Landlord ID | Property ID | Unit ID | Tenancy ID | Tenant Reference | Amount | Payment Date | Payment Method |
|---|---:|---:|---:|---:|---|---:|---|---|
| 1 | 44 | 100 | 63 | 114 | Tenant 114 | 1434.59 | 2021-02-22 | cash |
| 2 | 10 | 70 | 54 | 108 | Tenant 108 | 2317.57 | 2020-11-01 | credit card |
| 3 | 25 | 93 | 114 | 97 | Tenant 97 | 1183.37 | 2021-04-06 | credit card |
| 4 | 19 | 5 | 26 | 101 | Tenant 101 | 1652.58 | 2022-08-15 | credit card |
| 5 | 33 | 19 | 89 | 128 | Tenant 128 | 1871.13 | 2021-11-25 | credit card |

The tenant references are anonymized labels used for this analysis. They are not actual tenant identifiers from the source dataset.

These are real joined records, but the table is a constructed combined view, not a table that exists in the original JSON file.

### 2.2 Repeating Group Illustration

A tenancy may have multiple rent payments over time. If all payment details were stored inside one tenancy record as a repeating group, the structure could conceptually look like this:

- Tenancy ID: 114
- Tenant Reference: Tenant 114
- Unit ID: 63
- Payments:
  - Payment 1: 1434.59, 2021-02-22, cash
  - Payment 81: 2913.03, 2023-08-17, credit card

The two payment records above are actual records from the source dataset. They demonstrate that one tenancy can be associated with multiple rent payments.

The payment list represents a repeating group because one tenancy can have multiple payment records. In the original JSON dataset, these payment records are already stored separately in the `rent_payments` collection.

### 2.3 Problem Identified

Storing multiple payment records inside one tenancy field or record would make it difficult to search, update and manage individual payments. It would also make payment information less suitable for relational database operations.

### 2.4 Decomposition Required

The repeating payment group should be represented in a separate `RENT_PAYMENTS` table. Each payment should have its own payment identifier and a foreign key referencing the tenancy.

**Dependency/repeating-group problem addressed:** Separating individual payment records from a tenancy record removes the repeating-group structure and allows each payment to be managed as an independent row.

**Important source observation:** The original JSON dataset already stores rent payments in a separate collection. Therefore, the repeating group above illustrates the UNF problem; it is not a claim that the downloaded JSON contains nested payment arrays.

## 3. First Normal Form (1NF)

First Normal Form requires each table to have uniquely identifiable rows, and each attribute to contain a single atomic value. Repeating groups and multiple values in one field should be avoided.

### 3.1 Assessment of the Source Collections

The six source collections were examined to determine whether their attributes contain individual values.

The `RENT_PAYMENTS` collection provides an example:

| Payment ID | Tenancy ID | Amount | Payment Date | Payment Method |
|---|---:|---:|---|---|
| 1 | 114 | 1434.59 | 2021-02-22 | cash |
| 2 | 108 | 2317.57 | 2020-11-01 | credit card |
| 3 | 97 | 1183.37 | 2021-04-06 | credit card |
| 4 | 101 | 1652.58 | 2022-08-15 | credit card |
| 5 | 128 | 1871.13 | 2021-11-25 | credit card |

Each payment is represented as a separate record. The payment amount, date and method are stored as individual attribute values.

The same structure was observed in the other five collections. Each collection has an `id` attribute that identifies its records.

### 3.2 1NF Assessment

The six source collections appear to satisfy the structural requirements of 1NF because:

- Each collection has an identifier field.
- Each record represents one landlord, property, unit, tenancy, payment or maintenance request.
- Attributes are stored as individual values.
- Rent payments are stored as separate records rather than as a repeating payment group inside a tenancy record.

### 3.3 Decomposition and Dependency Removed

No additional decomposition is required to achieve 1NF in the six original collections because their structure already separates the records and stores individual attribute values.

The conceptual repeating payment group illustrated in Section 2 would be separated into individual `RENT_PAYMENTS` records, removing the repeating-group problem.

### 3.4 Data Quality Limitation

Although the collections appear structurally consistent with 1NF, some individual values are missing or suspicious. For example, 16 tenancy records have missing tenant names, and 24 unit records have missing unit numbers.

Missing or suspicious values are data-quality issues. They do not, by themselves, mean that a table violates 1NF. These issues are documented separately for investigation and cleaning in Phase IV.

## 4. Second Normal Form (2NF)

Second Normal Form requires a table to satisfy 1NF and every non-key attribute to depend on the whole primary key. It eliminates partial functional dependencies.

A partial dependency occurs when a non-key attribute depends on only part of a composite primary key instead of the complete key.

### 4.1 Primary Key Assessment

The six source collections use single-column identifiers as their primary keys.

| Collection | Primary Key |
|---|---|
| Landlords | id |
| Properties | id |
| Units | id |
| Tenancies | id |
| Rent Payments | id |
| Maintenance Requests | id |

For example, the `RENT_PAYMENTS` collection uses `id` as its primary key. The attributes `tenancy_id`, `amount`, `payment_date` and `payment_method` depend on the complete payment identifier.

The same principle applies to the other five collections.

### 4.2 2NF Real-Data Examples

The following are five actual records from the `RENT_PAYMENTS` collection:

| Payment ID | Tenancy ID | Amount | Payment Date | Payment Method |
|---|---:|---:|---|---|
| 1 | 114 | 1434.59 | 2021-02-22 | cash |
| 2 | 108 | 2317.57 | 2020-11-01 | credit card |
| 3 | 97 | 1183.37 | 2021-04-06 | credit card |
| 4 | 101 | 1652.58 | 2022-08-15 | credit card |
| 5 | 128 | 1871.13 | 2021-11-25 | credit card |

Each row has a single-column primary key, `payment_id`. The other attributes in each row are associated with that payment identifier.

### 4.3 2NF Assessment

The six collections appear to satisfy 2NF structurally because:

- They satisfy the basic 1NF requirements.
- Each collection uses a single-column primary key.
- There is no composite primary key with a partial dependency.

### 4.4 Decomposition and Dependency Removed

No additional decomposition is required to remove partial dependencies from the six original collections because their primary keys consist of one column each.

For example, the `RENT_PAYMENTS` table does not need to be split to remove a partial dependency because its non-key attributes depend on its single primary key, `id`.

**Dependency removed:** No partial dependency was identified in the source relations. Therefore, no additional 2NF decomposition is required based on the identified primary keys.

This assessment is based on the existing table structures and their candidate functional dependencies. It does not mean that all business rules or data-quality issues have been resolved.

## 5. Third Normal Form (3NF)

Third Normal Form requires a table to satisfy 2NF and ensures that non-key attributes depend on the primary key, the whole key, and nothing but the key. It removes transitive dependencies.

A transitive dependency occurs when a non-key attribute depends on another non-key attribute rather than directly on the primary key.

### 5.1 Separation of Rental Information

The source dataset stores information in six related collections instead of repeating all rental information in one large collection.

For example:

- `LANDLORDS` stores landlord names, email addresses and phone numbers.
- `PROPERTIES` stores property details and references the landlord through `landlord_id`.
- `UNITS` stores unit details and references the property through `property_id`.
- `TENANCIES` stores rental periods and references units through `unit_id`.
- `RENT_PAYMENTS` stores payment details and references tenancies through `tenancy_id`.
- `MAINTENANCE_REQUESTS` stores maintenance details and references units through `unit_id`.

This structure avoids storing landlord, property, unit and tenancy details repeatedly in every rent payment record.

### 5.2 Functional Dependency Examples

The following candidate functional dependencies were identified from the source structure:

- Landlord ID determines landlord name, email and phone.
- Property ID determines landlord ID, address, type, square footage and year built.
- Unit ID determines property ID, unit number, bedrooms, bathrooms and rent price.
- Tenancy ID determines unit ID, tenant name, start date and end date.
- Payment ID determines tenancy ID, amount, payment date and payment method.
- Maintenance request ID determines unit ID, request date, description and priority.

### 5.3 3NF Real-Data Examples

The following actual records demonstrate how information is stored in separate related entities. Personal-looking names, email addresses and phone numbers are anonymized in these displayed examples.

**LANDLORDS**

| Landlord ID | Full Name | Email | Phone |
|---:|---|---|---|
| 44 | Landlord 44 | landlord44@example.test | [Anonymized] |
| 10 | Landlord 10 | landlord10@example.test | [Anonymized] |
| 25 | Landlord 25 | landlord25@example.test | Missing |

**PROPERTIES**

| Property ID | Landlord ID | Address (as recorded) | Property Type |
|---:|---:|---|---|
| 100 | 44 | Flagged as repeat. The reviewer completed the order. | house |
| 70 | 10 | The courier confirmed the details and the appointment was updated. | apartment |
| 93 | 25 | No response from the team, so the session was refunded. | apartment |

**UNITS**

| Unit ID | Property ID | Unit Number (as recorded) | Bedrooms | Bathrooms |
|---:|---:|---|---:|---:|
| 63 | 100 | No response from the courier, so the record was closed. | 5 | 2 |
| 54 | 70 | No response from the supplier, so the request was approved. | 1 | 2 |
| 114 | 93 | A routine follow-up: the record was approved. | 3 | 2 |

The landlord labels and masked contact details are used only in this report. The displayed property addresses and unit numbers are retained as recorded in the source dataset. They contain suspicious generated text and should be investigated during data cleaning.

These records demonstrate the relationships between `LANDLORDS`, `PROPERTIES` and `UNITS`. The foreign keys connect each property to its landlord and each unit to its property.

### 5.4 3NF Assessment and Decomposition

The six collections appear to satisfy 3NF structurally under the identified functional dependencies. The source separates information about landlords, properties, units, tenancies, payments and maintenance requests into their own collections.

In a combined rental-management relation, landlord contact information would be repeated for each related property, unit, tenancy and payment. Keeping landlord attributes in `LANDLORDS` and referencing the landlord through `landlord_id` avoids repeating those descriptive attributes in downstream records.

**Dependency addressed:** The separation of landlord, property and unit information prevents descriptive attributes belonging to those entities from being stored repeatedly in the combined rental-management view. The source already has these separate collections, so this analysis demonstrates the existing structure rather than claiming that the original JSON was one unnormalized table.

The same principle continues through `TENANCIES` and `RENT_PAYMENTS`: a payment stores `tenancy_id` rather than repeating tenant, unit, property and landlord details.

### 5.5 Proposed Improvement: Separate TENANTS Entity

The source dataset stores `tenant_name` directly in `TENANCIES` and does not provide a separate tenant identifier or tenant collection.

For the proposed rental-management system, a separate `TENANTS` entity may be introduced with a `tenant_id` primary key. `TENANCIES` would then reference that identifier.

This would allow the system to maintain tenant contact information independently and support tenants renting different units at different times.

However, the source data does not provide enough information to identify tenants reliably using names alone. Repeated names cannot automatically be assumed to represent the same person. Therefore, tenant identities must be verified or assigned during data migration or registration.

This is a proposed system improvement, not an existing source-dataset relationship.

## 6. Source-to-Target Field Mapping

This section identifies where each attribute from the original JSON dataset will be stored in the proposed relational database design.

The mapping preserves the meaning of the source fields and identifies the relationships between the target tables.

### 6.1 Landlords

| Source Field | Target Table | Target Column |
|---|---|---|
| id | LANDLORDS | landlord_id |
| full_name | LANDLORDS | full_name |
| email | LANDLORDS | email |
| phone | LANDLORDS | phone |

### 6.2 Properties

| Source Field | Target Table | Target Column |
|---|---|---|
| id | PROPERTIES | property_id |
| landlord_id | PROPERTIES | landlord_id |
| address | PROPERTIES | address |
| type | PROPERTIES | property_type |
| square_footage | PROPERTIES | square_footage |
| year_built | PROPERTIES | year_built |

### 6.3 Units

| Source Field | Target Table | Target Column |
|---|---|---|
| id | UNITS | unit_id |
| property_id | UNITS | property_id |
| unit_number | UNITS | unit_number |
| bedrooms | UNITS | bedrooms |
| bathrooms | UNITS | bathrooms |
| rent_price | UNITS | rent_price |

### 6.4 Tenancies

| Source Field | Target Table | Target Column |
|---|---|---|
| id | TENANCIES | tenancy_id |
| unit_id | TENANCIES | unit_id |
| tenant_name | TENANCIES | tenant_name (initial source mapping) |
| start_date | TENANCIES | start_date |
| end_date | TENANCIES | end_date |

### 6.5 Rent Payments

| Source Field | Target Table | Target Column |
|---|---|---|
| id | RENT_PAYMENTS | payment_id |
| tenancy_id | RENT_PAYMENTS | tenancy_id |
| amount | RENT_PAYMENTS | amount |
| payment_date | RENT_PAYMENTS | payment_date |
| payment_method | RENT_PAYMENTS | payment_method |

### 6.6 Maintenance Requests

| Source Field | Target Table | Target Column |
|---|---|---|
| id | MAINTENANCE_REQUESTS | maintenance_id |
| unit_id | MAINTENANCE_REQUESTS | unit_id |
| request_date | MAINTENANCE_REQUESTS | request_date |
| description | MAINTENANCE_REQUESTS | description |
| priority | MAINTENANCE_REQUESTS | priority |

### 6.7 Proposed Tenant Entity

A separate `TENANTS` table is proposed for the operational system. The source dataset does not contain a tenant identifier or separate tenant collection.

Therefore, the source `tenant_name` field is initially mapped to `TENANCIES`. During implementation, tenant records will be assigned their own `tenant_id`, and each tenancy will reference the appropriate tenant. Existing tenant identities must not be inferred from names alone.

### 6.8 Type Conversions and Data Cleaning Checklist

The following conversions and checks will be considered during Phase IV:

| Source Fields | Target Representation | Required Action |
|---|---|---|
| id and foreign-key fields | Numeric identifiers | Verify valid integer values |
| square_footage | Numeric | Verify and convert to suitable numeric type |
| year_built | Numeric year | Verify valid year values |
| bedrooms, bathrooms | Numeric counts | Verify integer values |
| rent_price, amount | Numeric monetary values | Verify numeric precision and consistency |
| start_date, end_date | DATE | Convert and validate dates |
| payment_date | DATE | Convert and investigate date anomalies |
| request_date | DATE | Convert |