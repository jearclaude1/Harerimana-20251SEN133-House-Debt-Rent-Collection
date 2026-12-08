# Phase V: PL/SQL Development

## 1. Implemented Components

- **Procedures (4):** rent payment, extension request, maintenance request, overdue notice.
- **Functions (4):** total rent paid, property unit count, overdue count, active tenancy count.
- **Package:** `PKG_RENT_MANAGEMENT`.
- **Explicit cursor:** retrieves overdue rent schedules and tenant details.
- **Window functions (4):** `ROW_NUMBER`, `RANK`, `LAG`, and running `SUM`.
- **Exception handling:** included in package subprograms.
- **Transactions:** tested using SAVEPOINT and ROLLBACK.

## 2. Design Questions

### Question 1: Why should business logic be stored in the database?

Business logic is stored in the database to improve consistency, validation, security, and reuse. It also reduces repeated code in the application.

### Question 2: How will the code handle future changes to column types or sizes?

`%TYPE` and `%ROWTYPE` are used to reduce hard-coded data types and make the code easier to maintain when database structures change.

## 3. Testing Results

All four procedures and four functions were tested successfully. The package specification and body are VALID.

The explicit cursor executed successfully but returned no rows because no overdue schedules existed. All four window-function queries executed successfully.

Final verification found 8 package routines and zero invalid database objects.