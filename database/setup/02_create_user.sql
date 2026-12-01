-- ==========================================================
-- Student Name : Harerimana Jean Claude
-- Student ID   : 20251SEN133
-- Group        : D
-- Project      : House Debt & Rent Collection Management System
-- Script       : 02_create_user.sql
-- Description  : Configures the project database administrator.
-- ==========================================================

-- Run as SYSDBA from CDB$ROOT.

-- Switch to the project PDB.
ALTER SESSION SET CONTAINER = d_20251sen133_jean_rent_db;

-- Grant the DBA role to the project administrator.
GRANT DBA TO jean_admin;

-- Verify the administrator account.
SELECT username, account_status
FROM dba_users
WHERE username = 'JEAN_ADMIN';

-- Verify granted roles.
SELECT granted_role
FROM dba_role_privs
WHERE grantee = 'JEAN_ADMIN';