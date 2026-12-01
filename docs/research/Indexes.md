# Phase IV – Task 5: Indexes

## Objective

To create indexes that improve the performance of common searches, joins, filtering, and foreign-key operations in the House Debt & Rent Collection Management System.

## Existing Indexes

Oracle automatically created unique indexes for the 11 primary keys.

## Additional Indexes

Ten additional non-unique indexes were created:

| Index | Table | Column | Purpose |
|---|---|---|---|
| IDX_PROPERTIES_LANDLORD | PROPERTIES | landlord_id | Improve property lookup by landlord |
| IDX_UNITS_PROPERTY | UNITS | property_id | Improve unit lookup by property |
| IDX_TENANCIES_UNIT | TENANCIES | unit_id | Improve tenancy lookup by unit |
| IDX_RENT_PAYMENTS_TENANCY | RENT_PAYMENTS | tenancy_id | Improve payment lookup by tenancy |
| IDX_PAYMENT_SCHEDULES_TENANCY | PAYMENT_SCHEDULES | tenancy_id | Improve schedule lookup by tenancy |
| IDX_PAYMENT_SCHEDULES_STATUS | PAYMENT_SCHEDULES | status | Improve overdue/paid schedule filtering |
| IDX_EXTENSIONS_TENANCY | EXTENSION_REQUESTS | tenancy_id | Improve extension lookup by tenancy |
| IDX_OVERDUE_NOTICES_SCHEDULE | OVERDUE_NOTICES | schedule_id | Improve notice lookup by payment schedule |
| IDX_MAINTENANCE_UNIT | MAINTENANCE_REQUESTS | unit_id | Improve maintenance lookup by unit |
| IDX_TENANCY_TENANTS_TENANT | TENANCY_TENANTS | tenant_id | Improve tenant-tenancy lookup |

## Verification

The database contains 21 indexes in total:

- 11 unique primary-key indexes.
- 10 additional non-unique indexes.
- All indexes have status `VALID`.

## Conclusion

The indexes were selected based on the system's expected joins, foreign-key relationships, and frequently used search/filter operations. They improve data retrieval performance while maintaining the integrity of the database design.cls