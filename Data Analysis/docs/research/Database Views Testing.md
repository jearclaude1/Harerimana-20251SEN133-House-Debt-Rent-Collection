# Phase IV – Task 6: Database Views Testing

## Objective

To create and test database views that simplify data retrieval and reporting in the House Debt & Rent Collection Management System.

## Views Created

### 1. VW_TENANT_RENT_STATUS
Displays tenant details, tenancy information, rented units, property addresses, monthly rent, due dates, and payment schedule status.

### 2. VW_OVERDUE_RENTS
Displays overdue rent schedules, tenant information, property details, amounts due, and related overdue notices.

### 3. VW_MAINTENANCE_REQUESTS
Displays maintenance request information, including descriptions, priorities, unit details, property addresses, and landlord contact information.

## Testing and Verification

All three views were successfully created using Oracle SQL Developer.

The following query was used to verify their existence:

```sql
SELECT view_name
FROM user_views
WHERE view_name IN (
    'VW_TENANT_RENT_STATUS',
    'VW_OVERDUE_RENTS',
    'VW_MAINTENANCE_REQUESTS'
)
ORDER BY view_name;
```

Result: Three views were returned successfully.

The SELECT statements for all three views executed without errors. They returned no rows because the final project tables have not yet been populated with rental records.

## Conclusion

The three views were successfully created and verified. They provide simplified reporting for tenant rent status, overdue payments, and maintenance requests.