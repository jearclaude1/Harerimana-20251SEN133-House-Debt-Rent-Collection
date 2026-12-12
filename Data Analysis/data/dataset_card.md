# Dataset Card

## House Debt & Rent Collection Management System

### 1. Dataset Information

- **Dataset Name:** Free Rental Management Dataset
- **Source:** https://databasesample.com/datasets/rental-management
- **Downloaded Format:** JSON
- **Licence:** CC0 1.0 Universal (Public Domain Dedication)
- **Date Collected:** To be confirmed from the original download date
- **Total Records:** 900
- **Dataset Type:** Synthetic data
- **Original File:** `rental-management-v3-rental-management.json`

### 2. Purpose

The dataset will be used for initial database population, system development, testing and demonstrations of the House Debt & Rent Collection Management System.

It provides sample rental management information that will help develop and test relationships between landlords, properties, rental units, tenancies, rent payments and maintenance requests.

After the initial data import, landlords will be able to register new information and manage their rental activities through the system.

### 3. Dataset Contents

The JSON file contains six main sections:

| Section | Number of Records |
|---|---:|
| Landlords | 50 |
| Properties | 100 |
| Units | 200 |
| Maintenance Requests | 100 |
| Tenancies | 150 |
| Rent Payments | 300 |
| **Total** | **900** |

### 4. What One Record Represents

Each record represents one individual entry in its respective dataset section.

- **Landlords:** One landlord and their identifying contact information.
- **Properties:** One rental property associated with a landlord.
- **Units:** One individual rental unit within a property.
- **Maintenance Requests:** One maintenance issue or service request.
- **Tenancies:** One rental occupancy or tenancy agreement.
- **Rent Payments:** One recorded rent payment transaction.

### 5. Data Source Characteristics

The dataset contains synthetic records generated for educational and software testing purposes. It does not represent verified real-world rental transactions.

The dataset is licensed under CC0 1.0, as stated by its publisher.

### 6. Data Quality Assessment

The original JSON dataset was inspected using PowerShell before database import. The assessment covered missing values, duplicate identifiers, foreign-key references, date formats, numeric values and logical consistency.

#### 6.1 Missing Values

| Dataset Section | Field | Missing Records |
|---|---|---:|
| Landlords | phone | 3 |
| Units | unit_number | 24 |
| Tenancies | tenant_name | 16 |
| Maintenance Requests | description | 12 |
| **Total** | | **55** |

#### 6.2 Duplicate Identifier Assessment

No duplicate IDs were found in any of the six dataset sections.

#### 6.3 Relationship Assessment

All five tested foreign-key relationships had zero invalid references:

- Properties → Landlords: 0 invalid references.
- Units → Properties: 0 invalid references.
- Tenancies → Units: 0 invalid references.
- Rent Payments → Tenancies: 0 invalid references.
- Maintenance Requests → Units: 0 invalid references.

#### 6.4 Date and Numeric Assessment

- Invalid date formats in the four tested date fields: 0.
- Non-numeric values in the six tested numeric fields: 0.
- Tenancy end dates earlier than start dates: 0.
- Zero or negative rent prices: 0.
- Zero or negative payment amounts: 0.
- Negative bedroom counts: 0.
- Negative bathroom counts: 0.
- Zero or negative property areas: 0.

#### 6.5 Suspicious Text Values

A keyword-based inspection identified:

| Field | Suspicious Records |
|---|---:|
| Property addresses | 39 |
| Unit numbers | 67 |

Some values contain unrelated sentences instead of realistic property addresses or unit identifiers. These findings require further investigation during data cleaning.

#### 6.6 Assessment Conclusion

The dataset contains 900 records distributed across six sections. Although its identifiers and tested relationships are consistent, missing values and suspicious text entries affect its quality.

The original raw dataset has not been modified. Identified problems will be documented and addressed during the data-cleaning phase.

**Data quality assessment status: Completed.** 

### 7. Limitations

- The dataset contains synthetic rather than actual rental transaction records.
- It may not represent all rental management practices in Kigali, Rwanda.
- Some fields or relationships may require adjustments during database design.
- It does not provide sufficient evidence on its own about actual local rental market conditions.

### 8. Intended Use

The dataset will support:

1. Initial database population.
2. Testing database relationships and constraints.
3. Testing PL/SQL procedures, functions and triggers.
4. Demonstrating rent payment monitoring and debt tracking.
5. Testing automated reminders and overdue payment identification.

Primary research through an interview with a landlord in Kigali will complement the dataset by providing information about real rental management processes.

### 9. Data Preservation

The original downloaded JSON file will be preserved without modification in the project's raw data directory. Any cleaned or transformed data will be stored separately.


### Payment Date Consistency

A comparison was performed between each rent payment date and the start and end dates of its associated tenancy.

- Total rent payment records checked: 300
- Payments dated before the associated tenancy start date: 169
- Payments dated after the associated tenancy end date: 90
- Payments dated within the tenancy period: 41
- Total payment-date anomalies requiring verification: 259 (86.3%)

These are potential date inconsistencies, not automatically confirmed errors. Some payments may represent advance payments, deposits, or late settlements. They require further business-rule verification. The raw dataset has not been modified; investigation and cleaning are deferred to Phase IV.