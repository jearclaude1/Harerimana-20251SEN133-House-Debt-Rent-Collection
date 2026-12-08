# PHASE VI: ADVANCED PROGRAMMING AND AUDITING

**Project:** House Debt & Rent Collection Management System  
**Student:** Harerimana Jean Claude  
**Student ID:** 20251SEN133  
**Group:** D  
**Database:** Oracle 21c XE  
**PDB:** D_20251SEN133_JEAN_RENT_DB

## 1. Introduction
This phase implements advanced database programming, auditing, access control, and performance analysis to improve the security and reliability of the rental management system.

## 2. Holiday and Audit Tables
Two tables were created:

- `HOLIDAYS`: stores restricted public holiday dates.
- `AUDIT_LOG`: records database users, timestamps, affected tables, operations, and results.

## 3. Restricted-Day Function
The function `IS_RESTRICTED_DAY` checks whether a date is a weekday or a registered holiday.

- `Y` means the date is restricted.
- `N` means the date is allowed.

## 4. Triggers and Auditing
Simple triggers were created for ten business tables, and a compound trigger was created for `RENT_PAYMENTS`.

The triggers check restricted days and record allowed or denied operations. Autonomous auditing ensures that denied attempts can also be recorded.

## 5. Testing Results
The following tests were performed:

- Weekday operations were denied.
- Weekend date checking returned an allowed result.
- A registered holiday was identified as restricted.
- Denied operations were recorded in the audit log.
- A temporary test operation was successfully recorded as allowed.
- Unauthorized database access was blocked.

**Note:** The weekend allowed-operation test used a temporary test table. The production triggers were not directly tested on an actual weekend or holiday.

## 6. SQL Trace and TKPROF
Two database transactions were analysed using SQL Trace and TKPROF.

- Transaction 1 analysed properties and units.
- Transaction 2 analysed tenancies and rent payments.

Both transactions completed successfully. Transaction 2 processed more rows and used more consistent reads. The results are saved in the `trace` folder.

## 7. Database Security
A safe tenant-search procedure was implemented using bind variables to prevent SQL injection.

A read-only role was also created and tested. The test user could view permitted records but could not insert data.

## 8. Challenges
Some challenges included configuring triggers, recording denied operations, testing database privileges, and interpreting TKPROF output. These were addressed through testing and SQL corrections.

## 9. Conclusion
Phase VI improved the system through restricted-day controls, auditing, database security, and performance analysis. The implementation provides better control and accountability for rental management operations.

## 10. Evidence
Screenshots, SQL scripts, audit queries, and TKPROF reports are available in the project's `screenshots`, `plsql/triggers`, `queries`, and `trace` folders.