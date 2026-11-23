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

The following checks will be conducted before database import:

- Identification of missing values.
- Identification of duplicate records.
- Verification of primary identifiers.
- Verification of relationships between dataset sections.
- Identification of inconsistent data formats.
- Validation of dates and monetary values.

**Data quality assessment status:** Pending detailed inspection.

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