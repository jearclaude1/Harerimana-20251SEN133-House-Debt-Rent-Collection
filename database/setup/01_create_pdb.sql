
-- ==========================================================
-- Student Name : Harerimana Jean Claude
-- Student ID   : 20251SEN133
-- Group        : D
-- Project      : House Debt & Rent Collection Management System
-- Script       : 01_create_pdb.sql
-- Description  : Creates the project Pluggable Database.
-- ==========================================================

-- Run this script as SYSDBA from CDB$ROOT.

CREATE PLUGGABLE DATABASE d_20251sen133_jean_rent_db
ADMIN USER jean_admin IDENTIFIED BY "Jean"
FILE_NAME_CONVERT = (
    'C:\ORACLEXE213\ORADATA\XE\PDBSEED\',
    'C:\ORACLEXE213\ORADATA\XE\D_20251SEN133_JEAN_RENT_DB\'
);

-- Open the project PDB.
ALTER PLUGGABLE DATABASE d_20251sen133_jean_rent_db OPEN;

-- Save its open state for future database restarts.
ALTER PLUGGABLE DATABASE d_20251sen133_jean_rent_db SAVE STATE;