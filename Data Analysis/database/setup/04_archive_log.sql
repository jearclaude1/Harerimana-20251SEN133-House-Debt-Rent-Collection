-- ==========================================================
-- Student Name : Harerimana Jean Claude
-- Student ID   : 20251SEN133
-- Group        : D
-- Project      : House Debt & Rent Collection Management System
-- Script       : 04_archive_log.sql
-- Description  : Documents and verifies archive logging.
-- ==========================================================

-- IMPORTANT:
-- ARCHIVELOG is configured at the CDB/database level, not per PDB.
-- A single PDB cannot independently enable ARCHIVELOG mode.
-- The database must be mounted to change its archive log mode.
-- These shutdown and startup operations should only be done
-- on an authorized local database, never on a shared lab server.

-- The following commands document the steps already performed.
-- Do not remove the comment markers or execute them automatically.

-- SHUTDOWN IMMEDIATE;
-- STARTUP MOUNT;
-- ALTER DATABASE ARCHIVELOG;
-- ALTER DATABASE OPEN;

-- Recovery area configuration already performed:
-- ALTER SYSTEM SET db_recovery_file_dest_size = 5G SCOPE=BOTH;
-- ALTER SYSTEM SET db_recovery_file_dest = 'C:\ORACLEXE213\FRA' SCOPE=BOTH;

-- Verify archive log mode (run as SYSDBA).
ARCHIVE LOG LIST;

SELECT name, open_mode, log_mode
FROM v$database;

-- Verify recovery area configuration.
SHOW PARAMETER db_recovery_file_dest;
SHOW PARAMETER db_recovery_file_dest_size;