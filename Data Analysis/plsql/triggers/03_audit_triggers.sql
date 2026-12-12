
-- ============================================================
-- Student: Harerimana Jean Claude
-- Student ID: 20251SEN133
-- Group: D
-- Project: House Debt & Rent Collection Management System
-- Phase VI: Advanced Programming and Auditing
-- Purpose: Restrict weekday/holiday changes and audit attempts
-- Execute as: JEAN_ADMIN in the project PDB
-- ============================================================

SET SERVEROUTPUT ON;

-- Create simple guard and audit triggers on business tables.
DECLARE
    TYPE table_list_type IS VARRAY(10) OF VARCHAR2(30);

    v_tables table_list_type := table_list_type(
        'LANDLORDS',
        'PROPERTIES',
        'UNITS',
        'TENANTS',
        'TENANCIES',
        'PAYMENT_SCHEDULES',
        'EXTENSION_REQUESTS',
        'OVERDUE_NOTICES',
        'MAINTENANCE_REQUESTS',
        'TENANCY_TENANTS'
    );
BEGIN
    FOR i IN 1 .. v_tables.COUNT LOOP

        -- BEFORE trigger: deny changes on restricted days.
        EXECUTE IMMEDIATE
            'CREATE OR REPLACE TRIGGER TRG_' || v_tables(i) || '_GUARD ' ||
            'BEFORE INSERT OR UPDATE OR DELETE ON ' || v_tables(i) || ' ' ||
            'DECLARE ' ||
            '  v_operation VARCHAR2(10); ' ||
            'BEGIN ' ||
            '  IF INSERTING THEN v_operation := ''INSERT''; ' ||
            '  ELSIF UPDATING THEN v_operation := ''UPDATE''; ' ||
            '  ELSE v_operation := ''DELETE''; END IF; ' ||
            '  IF IS_RESTRICTED_DAY(TRUNC(SYSDATE)) = ''Y'' THEN ' ||
            '    AUDIT_RENT_ATTEMPT(''' || v_tables(i) ||
            ''', v_operation, ''DENIED'', ' ||
            '''Weekday or public holiday restriction''); ' ||
            '    RAISE_APPLICATION_ERROR(-20010, ' ||
            '''Changes are not allowed on weekdays or public holidays.''); ' ||
            '  END IF; ' ||
            'END;';

        -- AFTER trigger: record successful changes.
        EXECUTE IMMEDIATE
            'CREATE OR REPLACE TRIGGER TRG_' || v_tables(i) || '_AUDIT ' ||
            'AFTER INSERT OR UPDATE OR DELETE ON ' || v_tables(i) || ' ' ||
            'DECLARE ' ||
            '  v_operation VARCHAR2(10); ' ||
            'BEGIN ' ||
            '  IF INSERTING THEN v_operation := ''INSERT''; ' ||
            '  ELSIF UPDATING THEN v_operation := ''UPDATE''; ' ||
            '  ELSE v_operation := ''DELETE''; END IF; ' ||
            '  AUDIT_RENT_ATTEMPT(''' || v_tables(i) ||
            ''', v_operation, ''ALLOWED'', ' ||
            '''Operation completed successfully''); ' ||
            'END;';

    END LOOP;

    DBMS_OUTPUT.PUT_LINE('Twenty simple triggers created.');
END;
/

-- Compound trigger for RENT_PAYMENTS.
CREATE OR REPLACE TRIGGER TRG_RENT_PAYMENTS_COMPOUND
FOR INSERT OR UPDATE OR DELETE ON RENT_PAYMENTS
COMPOUND TRIGGER

    v_operation VARCHAR2(10);

    BEFORE STATEMENT IS
    BEGIN
        IF INSERTING THEN
            v_operation := 'INSERT';
        ELSIF UPDATING THEN
            v_operation := 'UPDATE';
        ELSE
            v_operation := 'DELETE';
        END IF;

        IF IS_RESTRICTED_DAY(TRUNC(SYSDATE)) = 'Y' THEN
            AUDIT_RENT_ATTEMPT(
                'RENT_PAYMENTS',
                v_operation,
                'DENIED',
                'Weekday or public holiday restriction'
            );

            RAISE_APPLICATION_ERROR(
                -20010,
                'Changes are not allowed on weekdays or public holidays.'
            );
        END IF;
    END BEFORE STATEMENT;

    AFTER STATEMENT IS
    BEGIN
        AUDIT_RENT_ATTEMPT(
            'RENT_PAYMENTS',
            v_operation,
            'ALLOWED',
            'Operation completed successfully'
        );
    END AFTER STATEMENT;

END TRG_RENT_PAYMENTS_COMPOUND;
/

-- Verify trigger status.
SELECT
    trigger_name,
    trigger_type,
    table_name,
    status
FROM user_triggers
WHERE trigger_name LIKE 'TRG_%'
ORDER BY table_name, trigger_name;
