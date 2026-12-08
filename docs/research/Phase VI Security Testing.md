# Phase VI: Security Testing

## 1. SQL Injection Protection

A procedure named `SEARCH_TENANT_SAFE` was implemented using a bind variable. This ensures that user input is treated as data rather than executable SQL.

**Test:** An SQL injection string was supplied as the search value.

**Result:** The query returned no matching records and did not execute the injected condition.

## 2. Least-Privilege Access Control

A database role named `RENT_READ_ROLE` was created.

The role has permission to:
- Connect to the database.
- Read tenant records.
- Read property records.
- Read unit records.

It does not have permission to insert, update, or delete business records.

A test account named `RENT_TEST_USER` was created and assigned this role.

**Test results:**
- SELECT on the TENANTS table: Allowed.
- INSERT into the TENANTS table: Denied with `ORA-01031: insufficient privileges`.

## 3. Business Rule Enforcement

Database triggers prevent INSERT, UPDATE, and DELETE operations on weekdays and registered public holidays. Denied attempts are recorded in the audit log using an autonomous transaction.

## 4. Conclusion

The security tests demonstrated SQL injection protection, restricted database access, and database-level enforcement of business rules.