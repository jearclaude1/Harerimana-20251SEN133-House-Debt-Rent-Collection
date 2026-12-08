
-- ============================================================
-- Student: Harerimana Jean Claude
-- Student ID: 20251SEN133
-- Group: D
-- Project: House Debt & Rent Collection Management System
-- Phase VI: Advanced Programming and Auditing
-- Purpose: Check weekdays and registered public holidays
-- ============================================================

CREATE OR REPLACE FUNCTION IS_RESTRICTED_DAY (
    p_check_date IN DATE
)
RETURN VARCHAR2
IS
    v_day_name VARCHAR2(3);
    v_holiday_count NUMBER;
BEGIN
    IF p_check_date IS NULL THEN
        RAISE_APPLICATION_ERROR(-20001, 'Date cannot be NULL.');
    END IF;

    v_day_name := TO_CHAR(
        p_check_date,
        'DY',
        'NLS_DATE_LANGUAGE=ENGLISH'
    );

    SELECT COUNT(*)
    INTO v_holiday_count
    FROM HOLIDAYS
    WHERE TRUNC(holiday_date) = TRUNC(p_check_date);

    IF v_day_name IN ('MON', 'TUE', 'WED', 'THU', 'FRI')
       OR v_holiday_count > 0 THEN
        RETURN 'Y';
    ELSE
        RETURN 'N';
    END IF;

EXCEPTION
    WHEN OTHERS THEN
        RAISE;
END;
/

SHOW ERRORS FUNCTION IS_RESTRICTED_DAY;