-- ==========================================================
-- Student Name : Harerimana Jean Claude
-- Student ID   : 20251SEN133
-- Group        : D
-- Project      : House Debt & Rent Collection Management System
-- Script       : 05_verify.sql
-- Description  : Verifies project database configuration.
-- ==========================================================

-- Run as SYSDBA.

-- 1. Verify the project PDB.
SHOW CON_NAME;

SELECT name, open_mode, restricted
FROM v$pdbs
WHERE name = 'D_20251SEN133_JEAN_RENT_DB';

-- 2. Switch to the project PDB.
ALTER SESSION SET CONTAINER = d_20251sen133_jean_rent_db;

-- 3. Verify administrator account and tablespaces.
SELECT username, account_status,
       default_tablespace, temporary_tablespace
FROM dba_users
WHERE username = 'JEAN_ADMIN';

-- 4. Verify administrator roles.
SELECT granted_role
FROM dba_role_privs
WHERE grantee = 'JEAN_ADMIN';

-- 5. Verify tablespace quotas.
SELECT tablespace_name, username, max_bytes
FROM dba_ts_quotas
WHERE username = 'JEAN_ADMIN';

-- 6. Verify permanent tablespace files.
SELECT tablespace_name, file_name,
       ROUND(bytes / 1024 / 1024) AS size_mb,
       autoextensible,
       ROUND(maxbytes / 1024 / 1024) AS max_size_mb
FROM dba_data_files
WHERE tablespace_name IN ('RENT_DATA', 'RENT_IDX');

-- 7. Verify temporary tablespace files.
SELECT tablespace_name, file_name,
       ROUND(bytes / 1024 / 1024) AS size_mb,
       autoextensible,
       ROUND(maxbytes / 1024 / 1024) AS max_size_mb
FROM dba_temp_files
WHERE tablespace_name = 'RENT_TEMP';

-- 8. Return to CDB root.
ALTER SESSION SET CONTAINER = CDB$ROOT;

-- 9. Verify archive logging.
SELECT name, open_mode, log_mode
FROM v$database;

-- 10. Verify recovery area settings.
SHOW PARAMETER db_recovery_file_dest;
SHOW PARAMETER db_recovery_file_dest_size;

-- 11. Verify Enterprise Manager HTTPS port.
SELECT DBMS_XDB_CONFIG.GETHTTPSPORT() AS https_port
FROM dual;