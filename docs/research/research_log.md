# Research Log

## House Debt & Rent Collection Management System

This document records the academic, statistical, technical and industry sources consulted during the research phase.

## 1. Research Sources

| No. | Source (APA) | Type | Link | Key Finding | Gap It Shows |
|---|---|---|---|---|---|
| 1 | Manville, M., Monkkonen, P., Lens, M. C., & Green, R. (2023). Renter nonpayment and landlord response: Evidence from COVID-19. *Housing Policy Debate, 33*(6), 1333–1367. | Research paper | https://doi.org/10.1080/10511482.2022.2085761 | Missed rent payments are associated with economic hardship. Some tenants and landlords use repayment arrangements to address unpaid rent. | Shows the importance of tracking unpaid rent, payment arrangements and landlord responses. |
| 2 | So, T. (2015). Effect of rent, security deposit and resident's attributes on rent arrears of private rental housing. *Urban Housing Sciences, 2015*(89), 101–107. | Research paper | https://doi.org/10.11531/uhs.2015.89_101 | Examines factors associated with rent arrears and their relationship with housing stability. | Shows the need for accurate payment records and monitoring of overdue rent. |
| 3 | National Institute of Statistics of Rwanda. (2025). *Seventh Integrated Household Living Conditions Survey (EICV7) report: Main indicators, 2023–24*. NISR. | Report / Statistic | https://www.statistics.gov.rw/sites/default/files/documents/2025-07/EICV7_Main%20Indicator%20Report.pdf | The report indicates that 60.6% of households in the City of Kigali lived in rented dwellings. | Provides national housing context but does not explain how individual landlords manage rent collection and tenant debts. |
| 4 | AppFolio. (n.d.). *FolioSpace online portal*. | Existing system | https://www.appfolio.com/help/online-portal | Provides residents with access to rent payments, maintenance requests and important rental documents. | Demonstrates existing digital rental services; the proposed project will focus on its own integrated rent debt, extension and overdue monitoring requirements. |
| 5 | Database Sample. (2026). *Free rental management dataset* (Version 3). | Dataset | https://databasesample.com/datasets/rental-management | Provides 900 synthetic records across six related sections: landlords, properties, units, maintenance requests, tenancies and rent payments. | Useful for database development and testing but does not represent actual rental transactions or the Kigali rental market. |
| 6 | Oracle. (2024). *Oracle Database PL/SQL Language Reference, 21c* (F31827-07). Oracle Corporation. | Technical source | https://docs.oracle.com/en/database/oracle/oracle-database/21/lnpls/database-pl-sql-language-reference.pdf | Explains PL/SQL programming, procedures, functions, packages, cursors, triggers and exception handling. | Provides technical guidance for implementing database business rules but does not provide a complete rental management application. |

## 2. Research Notes

### Research Area 1: Rental Property Management

The reviewed research and existing rental management system demonstrate the importance of organized rental information and digital tools for managing properties and tenant relationships.

A rental management solution should maintain information about landlords, properties, rental units, tenants and rental agreements.

The proposed system will provide centralized database management for these activities.

### Research Area 2: Rent Payment and Arrears

The reviewed research identifies rent nonpayment and arrears as important issues in rental housing management.

Accurate payment records are necessary to identify unpaid balances, monitor payment histories and support communication between landlords and tenants.

The proposed system will record rent payments, calculate outstanding balances and monitor overdue accounts.

### Research Area 3: Automated Rent Collection

Existing rental platforms demonstrate the usefulness of online services for residents and property managers.

Oracle PL/SQL provides database programming features that can support automated business operations.

The proposed system will use PL/SQL procedures and Oracle DBMS_SCHEDULER to identify approaching payment deadlines, monitor overdue rent and generate reminder records.

## 3. Primary Research

An interview was conducted with one landlord in Kigali to understand existing rental management practices.

The interview provides preliminary qualitative information about rental management activities and challenges.

The landlord could not provide historical rental transaction records. Therefore, the interview will be used as primary research for understanding the business process, while the synthetic dataset will be used for database development and testing.

## 4. Research Conclusion

The reviewed sources demonstrate the importance of organized property information, rent payment monitoring and digital tools in rental management.

Existing systems provide useful rental services, while academic research highlights issues related to rent arrears and payment difficulties.

The proposed House Debt & Rent Collection Management System will address its defined requirements through an Oracle database and PL/SQL business logic.

The project will include landlord and property registration, tenant management, rental agreements, payment recording, debt tracking, payment extensions and automated overdue monitoring.

The synthetic rental management dataset containing 900 records will support initial database population and testing. Primary research through a landlord interview will provide additional understanding of actual rental management practices in Kigali.