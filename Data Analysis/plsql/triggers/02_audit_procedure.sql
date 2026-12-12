
-- ============================================================
-- Student: Harerimana Jean Claude
-- Student ID: 20251SEN133
-- Group: D
-- Project: House Debt & Rent Collection Management System
-- Phase VI: Advanced Programming and Auditing
-- Purpose: Record allowed and denied database operations
-- ============================================================

CREATE OR REPLACE PROCEDURE AUDIT_RENT_ATTEMPT (
    p_table_name IN VARCHAR2,
    p_operation  IN VARCHAR2,
    p_result     IN VARCHAR2,
    p_details    IN VARCHAR2
)
IS
    PRAGMA AUTONOMOUS_TRANSACTION;
BEGIN
    INSERT INTO AUDIT_LOG (
        db_username,
        event_timestamp,
        table_name,
        operation,
        result,
        details
    )
    VALUES (
        SYS_CONTEXT('USERENV', 'SESSION_USER'),
        SYSTIMESTAMP,
        UPPER(p_table_name),
        UPPER(p_operation),
        UPPER(p_result),
        p_details
    );

    COMMIT;

EXCEPTION
    WHEN OTHERS THEN
        ROLLBACK;
        RAISE;
END;
/

SHOW ERRORS PROCEDURE AUDIT_RENT_ATTEMPT;