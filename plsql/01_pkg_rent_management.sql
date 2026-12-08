
SET SERVEROUTPUT ON;

-- ============================================
-- PACKAGE SPECIFICATION
-- ============================================

CREATE OR REPLACE PACKAGE PKG_RENT_MANAGEMENT AS

    PROCEDURE ADD_RENT_PAYMENT (
        p_schedule_id IN PAYMENT_SCHEDULES.SCHEDULE_ID%TYPE,
        p_payment_method IN RENT_PAYMENTS.PAYMENT_METHOD%TYPE,
        p_payment_id OUT RENT_PAYMENTS.PAYMENT_ID%TYPE
    );

    PROCEDURE ADD_EXTENSION_REQUEST (
        p_tenancy_id IN EXTENSION_REQUESTS.TENANCY_ID%TYPE,
        p_requested_until IN EXTENSION_REQUESTS.REQUESTED_UNTIL%TYPE,
        p_extension_id OUT EXTENSION_REQUESTS.EXTENSION_ID%TYPE
    );

    PROCEDURE ADD_MAINTENANCE_REQUEST (
        p_unit_id IN MAINTENANCE_REQUESTS.UNIT_ID%TYPE,
        p_description IN MAINTENANCE_REQUESTS.DESCRIPTION%TYPE,
        p_priority IN MAINTENANCE_REQUESTS.PRIORITY%TYPE,
        p_maintenance_id OUT MAINTENANCE_REQUESTS.MAINTENANCE_ID%TYPE
    );

    PROCEDURE CREATE_OVERDUE_NOTICE (
        p_schedule_id IN OVERDUE_NOTICES.SCHEDULE_ID%TYPE,
        p_notice_type IN OVERDUE_NOTICES.NOTICE_TYPE%TYPE,
        p_notice_id OUT OVERDUE_NOTICES.NOTICE_ID%TYPE
    );

    FUNCTION GET_TOTAL_RENT_PAID (
        p_tenancy_id IN TENANCIES.TENANCY_ID%TYPE
    ) RETURN NUMBER;

    FUNCTION GET_PROPERTY_UNIT_COUNT (
        p_property_id IN PROPERTIES.PROPERTY_ID%TYPE
    ) RETURN NUMBER;

    FUNCTION GET_OVERDUE_COUNT RETURN NUMBER;

    FUNCTION GET_ACTIVE_TENANCY_COUNT RETURN NUMBER;

END PKG_RENT_MANAGEMENT;
/

-- ============================================
-- PACKAGE BODY
-- ============================================

CREATE OR REPLACE PACKAGE BODY PKG_RENT_MANAGEMENT AS

    -- 1. Record a full rent payment
    PROCEDURE ADD_RENT_PAYMENT (
        p_schedule_id IN PAYMENT_SCHEDULES.SCHEDULE_ID%TYPE,
        p_payment_method IN RENT_PAYMENTS.PAYMENT_METHOD%TYPE,
        p_payment_id OUT RENT_PAYMENTS.PAYMENT_ID%TYPE
    ) AS
        v_schedule PAYMENT_SCHEDULES%ROWTYPE;
    BEGIN
        IF p_payment_method IS NULL
           OR TRIM(p_payment_method) IS NULL THEN
            RAISE_APPLICATION_ERROR(-20001, 'Payment method is required.');
        END IF;

        SELECT *
        INTO v_schedule
        FROM PAYMENT_SCHEDULES
        WHERE SCHEDULE_ID = p_schedule_id
        FOR UPDATE;

        IF UPPER(TRIM(v_schedule.STATUS)) NOT IN ('PENDING', 'OVERDUE') THEN
            RAISE_APPLICATION_ERROR(-20002, 'This schedule is not awaiting payment.');
        END IF;

        INSERT INTO RENT_PAYMENTS (
            TENANCY_ID, AMOUNT, PAYMENT_DATE, PAYMENT_METHOD
        )
        VALUES (
            v_schedule.TENANCY_ID,
            v_schedule.AMOUNT_DUE,
            SYSDATE,
            TRIM(p_payment_method)
        )
        RETURNING PAYMENT_ID INTO p_payment_id;

        UPDATE PAYMENT_SCHEDULES
        SET STATUS = 'PAID'
        WHERE SCHEDULE_ID = p_schedule_id;

        DBMS_OUTPUT.PUT_LINE('Full rent payment recorded successfully.');

    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RAISE_APPLICATION_ERROR(-20003, 'Payment schedule was not found.');
        WHEN VALUE_ERROR THEN
            RAISE_APPLICATION_ERROR(-20004, 'Invalid payment information.');
        WHEN OTHERS THEN
            RAISE;
    END ADD_RENT_PAYMENT;


    -- 2. Record an extension request
    PROCEDURE ADD_EXTENSION_REQUEST (
        p_tenancy_id IN EXTENSION_REQUESTS.TENANCY_ID%TYPE,
        p_requested_until IN EXTENSION_REQUESTS.REQUESTED_UNTIL%TYPE,
        p_extension_id OUT EXTENSION_REQUESTS.EXTENSION_ID%TYPE
    ) AS
        v_end_date TENANCIES.END_DATE%TYPE;
    BEGIN
        SELECT END_DATE
        INTO v_end_date
        FROM TENANCIES
        WHERE TENANCY_ID = p_tenancy_id;

        IF v_end_date IS NOT NULL
           AND p_requested_until <= v_end_date THEN
            RAISE_APPLICATION_ERROR(-20005, 'New date must be after the tenancy end date.');
        END IF;

        IF p_requested_until IS NULL THEN
            RAISE_APPLICATION_ERROR(-20006, 'Requested date is required.');
        END IF;

        INSERT INTO EXTENSION_REQUESTS (
            TENANCY_ID, REQUEST_DATE, REQUESTED_UNTIL, STATUS
        )
        VALUES (
            p_tenancy_id, SYSDATE, p_requested_until, 'PENDING'
        )
        RETURNING EXTENSION_ID INTO p_extension_id;

        DBMS_OUTPUT.PUT_LINE('Extension request recorded successfully.');

    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RAISE_APPLICATION_ERROR(-20007, 'Tenancy was not found.');
        WHEN OTHERS THEN
            RAISE;
    END ADD_EXTENSION_REQUEST;


    -- 3. Record a maintenance request
    PROCEDURE ADD_MAINTENANCE_REQUEST (
        p_unit_id IN MAINTENANCE_REQUESTS.UNIT_ID%TYPE,
        p_description IN MAINTENANCE_REQUESTS.DESCRIPTION%TYPE,
        p_priority IN MAINTENANCE_REQUESTS.PRIORITY%TYPE,
        p_maintenance_id OUT MAINTENANCE_REQUESTS.MAINTENANCE_ID%TYPE
    ) AS
        v_unit_id UNITS.UNIT_ID%TYPE;
        v_priority MAINTENANCE_REQUESTS.PRIORITY%TYPE;
    BEGIN
        SELECT UNIT_ID
        INTO v_unit_id
        FROM UNITS
        WHERE UNIT_ID = p_unit_id;

        v_priority := UPPER(TRIM(p_priority));

        IF p_description IS NULL OR TRIM(p_description) IS NULL THEN
            RAISE_APPLICATION_ERROR(-20008, 'Description is required.');
        END IF;

        IF v_priority NOT IN ('LOW', 'MEDIUM', 'HIGH') THEN
            RAISE_APPLICATION_ERROR(-20009, 'Priority must be LOW, MEDIUM, or HIGH.');
        END IF;

        INSERT INTO MAINTENANCE_REQUESTS (
            UNIT_ID, REQUEST_DATE, DESCRIPTION, PRIORITY
        )
        VALUES (
            v_unit_id, SYSDATE, TRIM(p_description), v_priority
        )
        RETURNING MAINTENANCE_ID INTO p_maintenance_id;

        DBMS_OUTPUT.PUT_LINE('Maintenance request recorded successfully.');

    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RAISE_APPLICATION_ERROR(-20010, 'Unit was not found.');
        WHEN OTHERS THEN
            RAISE;
    END ADD_MAINTENANCE_REQUEST;


    -- 4. Create an overdue notice
    PROCEDURE CREATE_OVERDUE_NOTICE (
        p_schedule_id IN OVERDUE_NOTICES.SCHEDULE_ID%TYPE,
        p_notice_type IN OVERDUE_NOTICES.NOTICE_TYPE%TYPE,
        p_notice_id OUT OVERDUE_NOTICES.NOTICE_ID%TYPE
    ) AS
        v_due_date PAYMENT_SCHEDULES.DUE_DATE%TYPE;
        v_status PAYMENT_SCHEDULES.STATUS%TYPE;
    BEGIN
        SELECT DUE_DATE, STATUS
        INTO v_due_date, v_status
        FROM PAYMENT_SCHEDULES
        WHERE SCHEDULE_ID = p_schedule_id
        FOR UPDATE;

        IF v_due_date >= TRUNC(SYSDATE)
           OR UPPER(TRIM(v_status)) = 'PAID' THEN
            RAISE_APPLICATION_ERROR(-20011, 'This schedule is not overdue.');
        END IF;

        IF p_notice_type IS NULL OR TRIM(p_notice_type) IS NULL THEN
            RAISE_APPLICATION_ERROR(-20012, 'Notice type is required.');
        END IF;

        UPDATE PAYMENT_SCHEDULES
        SET STATUS = 'OVERDUE'
        WHERE SCHEDULE_ID = p_schedule_id;

        INSERT INTO OVERDUE_NOTICES (
            SCHEDULE_ID, NOTICE_DATE, NOTICE_TYPE, STATUS
        )
        VALUES (
            p_schedule_id, SYSDATE, TRIM(p_notice_type), 'GENERATED'
        )
        RETURNING NOTICE_ID INTO p_notice_id;

        DBMS_OUTPUT.PUT_LINE('Overdue notice created successfully.');

    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RAISE_APPLICATION_ERROR(-20013, 'Payment schedule was not found.');
        WHEN OTHERS THEN
            RAISE;
    END CREATE_OVERDUE_NOTICE;


    -- 5. Calculate total rent paid
    FUNCTION GET_TOTAL_RENT_PAID (
        p_tenancy_id IN TENANCIES.TENANCY_ID%TYPE
    ) RETURN NUMBER AS
        v_total NUMBER(12,2);
        v_exists NUMBER;
    BEGIN
        SELECT COUNT(*)
        INTO v_exists
        FROM TENANCIES
        WHERE TENANCY_ID = p_tenancy_id;

        IF v_exists = 0 THEN
            RAISE_APPLICATION_ERROR(-20014, 'Tenancy was not found.');
        END IF;

        SELECT NVL(SUM(AMOUNT), 0)
        INTO v_total
        FROM RENT_PAYMENTS
        WHERE TENANCY_ID = p_tenancy_id;

        RETURN v_total;

    EXCEPTION
        WHEN OTHERS THEN
            RAISE;
    END GET_TOTAL_RENT_PAID;


    -- 6. Count units in a property
    FUNCTION GET_PROPERTY_UNIT_COUNT (
        p_property_id IN PROPERTIES.PROPERTY_ID%TYPE
    ) RETURN NUMBER AS
        v_count NUMBER;
        v_exists NUMBER;
    BEGIN
        SELECT COUNT(*)
        INTO v_exists
        FROM PROPERTIES
        WHERE PROPERTY_ID = p_property_id;

        IF v_exists = 0 THEN
            RAISE_APPLICATION_ERROR(-20015, 'Property was not found.');
        END IF;

        SELECT COUNT(*)
        INTO v_count
        FROM UNITS
        WHERE PROPERTY_ID = p_property_id;

        RETURN v_count;

    EXCEPTION
        WHEN OTHERS THEN
            RAISE;
    END GET_PROPERTY_UNIT_COUNT;


    -- 7. Count overdue payment schedules
    FUNCTION GET_OVERDUE_COUNT RETURN NUMBER AS
        v_count NUMBER;
    BEGIN
        SELECT COUNT(*)
        INTO v_count
        FROM PAYMENT_SCHEDULES
        WHERE DUE_DATE < TRUNC(SYSDATE)
          AND UPPER(TRIM(STATUS)) <> 'PAID';

        RETURN v_count;

    EXCEPTION
        WHEN OTHERS THEN
            RAISE;
    END GET_OVERDUE_COUNT;


    -- 8. Count active tenancies
    FUNCTION GET_ACTIVE_TENANCY_COUNT RETURN NUMBER AS
        v_count NUMBER;
    BEGIN
        SELECT COUNT(*)
        INTO v_count
        FROM TENANCIES
        WHERE START_DATE <= TRUNC(SYSDATE)
          AND (END_DATE IS NULL OR END_DATE >= TRUNC(SYSDATE));

        RETURN v_count;

    EXCEPTION
        WHEN OTHERS THEN
            RAISE;
    END GET_ACTIVE_TENANCY_COUNT;

END PKG_RENT_MANAGEMENT;
/

-- Display compilation results
SHOW ERRORS PACKAGE PKG_RENT_MANAGEMENT;
SHOW ERRORS PACKAGE BODY PKG_RENT_MANAGEMENT;