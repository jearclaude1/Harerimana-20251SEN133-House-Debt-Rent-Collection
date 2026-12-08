
SET SERVEROUTPUT ON;

DECLARE
    CURSOR overdue_cursor IS
        SELECT ps.schedule_id,
               ps.due_date,
               ps.amount_due,
               t.full_name
        FROM payment_schedules ps
        JOIN tenancies te ON ps.tenancy_id = te.tenancy_id
        JOIN tenancy_tenants tt ON te.tenancy_id = tt.tenancy_id
        JOIN tenants t ON tt.tenant_id = t.tenant_id
        WHERE ps.due_date < TRUNC(SYSDATE)
          AND UPPER(ps.status) <> 'PAID';

    v_record overdue_cursor%ROWTYPE;
BEGIN
    OPEN overdue_cursor;

    LOOP
        FETCH overdue_cursor INTO v_record;
        EXIT WHEN overdue_cursor%NOTFOUND;

        DBMS_OUTPUT.PUT_LINE(
            'Tenant: ' || v_record.full_name ||
            ' | Due: ' || TO_CHAR(v_record.due_date, 'DD-MON-YYYY') ||
            ' | Amount: ' || v_record.amount_due
        );
    END LOOP;

    CLOSE overdue_cursor;

EXCEPTION
    WHEN OTHERS THEN
        IF overdue_cursor%ISOPEN THEN
            CLOSE overdue_cursor;
        END IF;
        RAISE;
END;
/