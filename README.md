# House Debt & Rent Collection Management System

## 1. Project Information

| Field | Details |
|---|---|
| Student Name | Jean Claude Harerimana |
| Student ID | 20251SEN133 |
| Course | INSY 8311 – Database Development with PL/SQL |
| Academic Year | 2026–2027 |
| Project Area | Business and Entrepreneurship |
| Project Type | Database-driven Rental Management System |
| Database | Oracle Database 21c XE |
| PDB | D_20251SEN133_JEAN_RENT_DB |

## 2. Project Overview

The House Debt & Rent Collection Management System is an Oracle database solution designed to help landlords and property managers manage rental properties, tenants, rental agreements, monthly rent payments and outstanding rent balances.

The system supports the management of individual rental houses, multi-unit buildings and multiple properties.

It provides a centralized way to register properties and tenants, record rental agreements, monitor payment deadlines, track payment histories and manage overdue rent.

It also includes database features for payment schedules, extension requests, overdue notices, auditing and access control.

## 3. Problem Statement

Managing rental properties and collecting monthly rent can become challenging, particularly for landlords who own multiple properties or manage many tenants.

Traditional record-keeping methods can make it difficult to monitor payment deadlines, identify overdue tenants, calculate outstanding balances and maintain accurate payment histories.

This project provides a centralized database solution to improve rental information management, rent payment monitoring and overdue balance tracking.

## 4. Project Objectives

### Main Objective

To develop a database-driven system that improves rental property management and automates monthly rent payment monitoring and overdue debt tracking.

### Specific Objectives

1. Manage landlords, properties and rental units.
2. Register tenants and maintain rental agreements.
3. Record and monitor monthly rent payments.
4. Track payment schedules and outstanding balances.
5. Manage tenant payment extension requests.
6. Support overdue notices and payment monitoring.
7. Improve database security, auditing and data integrity.

## 5. Data Source

**Dataset:** Free Rental Management Dataset

Source: https://databasesample.com/datasets/rental-management

Format: JSON  
Total records: 900  
Licence: CC0 1.0 Public Domain

| Dataset section | Records |
|---|---:|
| Landlords | 50 |
| Properties | 100 |
| Units | 200 |
| Maintenance Requests | 100 |
| Tenancies | 150 |
| Rent Payments | 300 |
| **Total** | **900** |

The dataset contains synthetic records created for educational and software testing purposes. It is not actual landlord payment data from Kigali.

The dataset was used for database population, development, testing and system demonstrations.

Primary research through a landlord interview is documented in the project's research records.

## 6. Final Database Structure

The implemented relational database contains 11 main tables:

1. LANDLORDS
2. PROPERTIES
3. UNITS
4. TENANTS
5. TENANCIES
6. TENANCY_TENANTS
7. RENT_PAYMENTS
8. PAYMENT_SCHEDULES
9. EXTENSION_REQUESTS
10. OVERDUE_NOTICES
11. MAINTENANCE_REQUESTS

The database uses primary keys, foreign keys, constraints and indexes to maintain data integrity and relationships.

## 7. Implemented PL/SQL Features

The project includes:

- Stored procedures for rental management operations.
- Functions for business rules and payment calculations.
- PL/SQL packages for organizing related operations.
- Explicit cursors for retrieving rental information.
- Analytic and window functions.
- Exception handling and transaction management.
- Triggers for restricted-day controls and auditing.
- Audit logging for allowed and denied operations.
- Database roles and access control.
- SQL injection protection using bind variables.

## 8. Innovation

**Selected innovation: Smart Automation**

The project will use Oracle DBMS_SCHEDULER and PL/SQL to automate rent payment monitoring.

Planned automation includes:

- Identifying upcoming payment deadlines.
- Identifying overdue rent payments.
- Generating payment reminders.
- Monitoring approved payment extensions.
- Supporting overdue notice generation.

The automation will connect directly to the Oracle database. Its implementation and test evidence will be documented in the `innovation/` directory.

## 9. Security and Performance

The project includes database auditing, restricted-day controls, role-based access and SQL injection protection.

SQL Trace and TKPROF were also used to analyse two database transactions and examine their execution statistics.

## 10. Repository Structure

The repository contains:

- `data/` – Dataset and dataset documentation.
- `docs/` – Project reports and documentation.
- `plsql/` – PL/SQL procedures, functions, packages and triggers.
- `queries/` – SQL verification and audit queries.
- `screenshots/` – Implementation and testing evidence.
- `trace/` – SQL Trace and TKPROF reports.
- `innovation/` – Smart automation implementation and documentation.
- `docs/pipeline/` – Data pipeline diagram.
- `docs/presentation/` – Final presentation materials.

## 11. Future Improvements

Possible future improvements include:

- A web-based interface for landlords and property managers.
- Email and SMS payment notifications.
- Integration with online payment services.
- Advanced rental payment analytics.
- Improved reporting and dashboard features.

## 12. References

Research papers, reports, datasets, existing rental management systems and technical documentation are documented in `docs/research/research_log.md`.

## 13. Project Repository

GitHub: https://github.com/jearclaude1/Harerimana-20251SEN133-House-Debt-Rent-Collection

---

**Project status:** Phases 0–VI completed. Phase VII documentation, innovation and final presentation are in progress.