# Phase IV – Task 9: Loading Data into Final Tables

## 1. Overview

The cleaned data was successfully transferred from the staging tables into the final database tables. All insert operations completed and the transaction was committed successfully.

## 2. Loading Results

| Final Table | Records Loaded |
|---|---:|
| LANDLORDS | 50 |
| PROPERTIES | 100 |
| UNITS | 200 |
| TENANTS | 133 |
| TENANCIES | 150 |
| TENANCY_TENANTS | 134 |
| RENT_PAYMENTS | 300 |
| MAINTENANCE_REQUESTS | 100 |
| **Total** | **1,167** |

The following tables remain empty because the source dataset does not contain records for these features:

- PAYMENT_SCHEDULES
- EXTENSION_REQUESTS
- OVERDUE_NOTICES

These tables are reserved for records generated through the system's future business operations.

## 3. Data Transformations

During loading, the following decisions were applied:

- Unit numbers longer than 30 characters were set to NULL in the final table. Original values remain preserved in staging.
- Tenants were created from unique, non-empty tenant names. Missing names were not invented.
- Missing tenant contact details and email addresses were retained as NULL.
- Monthly rent was taken from the related unit's rent price because the source tenancy records did not contain monthly rent.
- The due day was derived from the tenancy start date. This is an implementation assumption, not an original source value.
- Missing maintenance descriptions were recorded as `Not provided in source dataset`.
- All 300 rent payments were retained, including records with payment dates outside their tenancy periods.

## 4. Conclusion

Data loading was successful. The populated tables contain 1,167 records in total, and the three system-generated tables are ready for future use.

**Status: Task 9 completed.**