# HOUSE DEBT & RENT COLLECTION MANAGEMENT SYSTEM

**Student:** Jean Claude Harerimana  
**Student ID:** 20251SEN133  
**Course:** INSY 8311 – Database Development with PL/SQL  
**Project Area:** Business and Entrepreneurship

## 1. Problem Statement

Managing rental properties and collecting monthly rent can become challenging for landlords, especially those managing multiple properties, buildings and tenants. Manual methods such as notebooks, phone calls and separate payment records can make it difficult to monitor payment deadlines, calculate outstanding balances, maintain payment histories and follow up on overdue rent.

This project is motivated by preliminary research involving a landlord in Kigali, together with research into rental management systems and rent arrears. It proposes a centralized database solution to improve rental information management and rent collection monitoring.

## 2. Proposed Solution and Objectives

The proposed House Debt & Rent Collection Management System will use an Oracle database and PL/SQL to manage landlords, properties, rental units, tenants, rental agreements and rent payments.

Its main objective is to improve rental property management and automate rent payment monitoring and overdue debt tracking.

Specific objectives are to:
- Register landlords, properties, buildings, floors and rental units.
- Manage tenants and rental agreements.
- Record monthly rent payments and payment histories.
- Calculate outstanding rent balances and identify overdue payments.
- Manage payment extension requests and approval decisions.
- Generate payment reminders and overdue notices.

## 3. Data Source

The project will use the Free Rental Management Dataset from https://databasesample.com/datasets/rental-management.

The downloaded JSON dataset contains 900 synthetic records distributed across six sections: landlords (50), properties (100), units (200), maintenance requests (100), tenancies (150) and rent payments (300). It is licensed under CC0 1.0.

The dataset will support initial database population, development, testing and demonstrations. It will not be presented as actual rental transaction evidence.

Primary research will also use an interview with one landlord in Kigali to understand real rental management processes and challenges. Following initial data import, landlords will be able to register new information and manage rental activities through the system.

## 4. Planned Database Tables

The initial database design will investigate the following related entities:

- Landlords
- Properties
- Floors
- Rental Units
- Tenants
- Rental Agreements
- Rent Payments
- Payment Schedules
- Extension Requests
- Overdue Notices
- Maintenance Records

The final tables, attributes and relationships will be determined through normalization and logical database design.

## 5. Planned PL/SQL Features

The system will implement:
- Stored procedures for registration and rental transactions.
- Functions for calculating rent balances and payment status.
- Explicit and implicit cursors for payment and overdue account processing.
- Packages for organizing related database operations.
- Triggers for enforcing business rules and maintaining audit records.
- Exception handling for invalid transactions.
- Records and collections for structured data processing.
- BULK COLLECT and FORALL where appropriate.
- DBMS_SCHEDULER for automated rent deadline monitoring and reminder generation.

## 6. Innovation: Smart Automation

The selected innovation is Smart Automation using Oracle DBMS_SCHEDULER, PL/SQL and notification integration.

Scheduled database jobs will identify upcoming rent deadlines, detect overdue accounts, monitor approved payment extensions and generate appropriate reminder or overdue notice records.

An interactive application connected to Oracle will allow landlords to register information and monitor rental activities. Business rules will remain implemented in PL/SQL.

## 7. References

Manville, M., Monkkonen, P., Lens, M. C., & Green, R. (2023). Renter nonpayment and landlord response: Evidence from COVID-19. *Housing Policy Debate, 33*(6), 1333–1367. https://doi.org/10.1080/10511482.2022.2085761

National Institute of Statistics of Rwanda. (2025). *Seventh Integrated Household Living Conditions Survey (EICV7) report: Main indicators, 2023–24*. NISR.

Oracle. (2024). *Oracle Database PL/SQL Language Reference, 21c*. Oracle Corporation.

Database Sample. (n.d.). *Free Rental Management Dataset*. https://databasesample.com/datasets/rental-management