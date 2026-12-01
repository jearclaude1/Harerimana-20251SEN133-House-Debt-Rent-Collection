-- ==========================================================
-- Student Name : Harerimana Jean Claude
-- Student ID   : 20251SEN133
-- Group        : D
-- Project      : House Debt & Rent Collection Management System
-- Script       : 03_tablespaces.sql
-- Description  : Creates and configures project tablespaces.
-- ==========================================================

-- Run as SYSDBA from CDB$ROOT.

-- Switch to the project PDB.
ALTER SESSION SET CONTAINER = d_20251sen133_jean_rent_db;

-- Create the permanent data tablespace.
CREATE TABLESPACE rent_data
DATAFILE 'C:\ORACLEXE213\ORADATA\XE\D_20251SEN133_JEAN_RENT_DB\RENT_DATA01.DBF'
SIZE 100M AUTOEXTEND ON NEXT 10M MAXSIZE 1G;

-- Create the index tablespace.
CREATE TABLESPACE rent_idx
DATAFILE 'C:\ORACLEXE213\ORADATA\XE\D_20251SEN133_JEAN_RENT_DB\RENT_IDX01.DBF'
SIZE 50M AUTOEXTEND ON NEXT 10M MAXSIZE 500M;

-- Create the temporary tablespace.
CREATE TEMPORARY TABLESPACE rent_temp
TEMPFILE 'C:\ORACLEXE213\ORADATA\XE\D_20251SEN133_JEAN_RENT_DB\RENT_TEMP01.DBF'
SIZE 50M AUTOEXTEND ON NEXT 10M MAXSIZE 500M;

-- Set default and temporary tablespaces for the administrator.
ALTER USER jean_admin DEFAULT TABLESPACE rent_data;
ALTER USER jean_admin TEMPORARY TABLESPACE rent_temp;

-- Grant unlimited quota on data and index tablespaces.
ALTER USER jean_admin QUOTA UNLIMITED ON rent_data;
ALTER USER jean_admin QUOTA UNLIMITED ON rent_idx;