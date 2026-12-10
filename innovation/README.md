# Smart Rent Monitoring Automation

## 1. Innovation Overview

The project uses Oracle DBMS_SCHEDULER and PL/SQL to automate rent payment monitoring.

The automation checks payment schedules and records upcoming and overdue payment counts in a monitoring log.

## 2. Technologies Used

- Oracle Database 21c XE
- PL/SQL
- DBMS_SCHEDULER
- Oracle SQL Developer / SQL*Plus

## 3. Database Connection

- Database user: JEAN_ADMIN
- PDB: D_20251SEN133_JEAN_RENT_DB

## 4. Implementation Files

- `01_rent_monitoring.sql` – Creates the monitoring log table and monitoring procedure.
- `02_daily_rent_scheduler.sql` – Creates the daily scheduler job.

## 5. How It Works

1. The monitoring procedure checks the PAYMENT_SCHEDULES table.
2. It counts all payment schedules.
3. It identifies pending payments due within seven days.
4. It identifies unpaid schedules whose due dates have passed.
5. It records the results in RENT_MONITORING_LOG.
6. DBMS_SCHEDULER runs the procedure automatically every day at 6:00 AM.

## 6. Testing Results

The monitoring procedure executed successfully.

The scheduler job `JOB_DAILY_RENT_MONITOR` was created and enabled.

A manual scheduler execution returned the status `SUCCEEDED`.

Two monitoring records were successfully created.

Both records reported zero schedules, zero upcoming payments and zero overdue payments because the supplied dataset contains no payment schedules.

## 7. Limitations

The original dataset contains historical tenancies and rent payments. It has no active tenancies or payment schedules.

Therefore, the current automation demonstrates the monitoring process but does not yet demonstrate reminders for real active tenants.

The system records monitoring results; email and SMS notifications are not currently implemented.

## 8. Conclusion

The innovation demonstrates how Oracle DBMS_SCHEDULER can execute PL/SQL business processes automatically. It provides a foundation for future automated rent reminders and overdue payment management.