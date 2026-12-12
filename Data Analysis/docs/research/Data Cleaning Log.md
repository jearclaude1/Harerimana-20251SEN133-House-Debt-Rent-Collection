# Phase IV — Task 8: Data Cleaning Log

## 1. Introduction

This document records the data-quality inspection and cleaning decisions for the six raw rental-management dataset sections loaded into Oracle staging tables.

The dataset contains 900 synthetic records obtained from the Free Rental Management Dataset.

The purpose of this task is to identify missing values, duplicate records, invalid references, incorrect data types, date inconsistencies and suspicious values before loading data into the final database tables.

**Important:** The original raw dataset and staging records are preserved. Missing information is not invented, and suspicious records are not automatically deleted or modified. Any justified transformations will be performed during the final data-loading process.

### Dataset Summary

| Dataset Section | Staging Table | Records |
|---|---|---:|
| Landlords | STG_LANDLORDS | 50 |
| Properties | STG_PROPERTIES | 100 |
| Units | STG_UNITS | 200 |
| Tenancies | STG_TENANCIES | 150 |
| Rent Payments | STG_RENT_PAYMENTS | 300 |
| Maintenance Requests | STG_MAINTENANCE_REQUESTS | 100 |
| **Total** | | **900** |

---

## 2. Landlords (STG_LANDLORDS)

**Records inspected:** 50

### Data Quality Findings

| Issue | Count | Affected IDs |
|---|---:|---|
| Missing full names | 0 | None |
| Missing emails | 0 | None |
| Missing phone numbers | 3 | 12, 25, 45 |
| Duplicate IDs | 0 | None |

### Cleaning Decisions

1. All 50 landlord records are retained.
2. Missing phone numbers are preserved as NULL.
3. No artificial phone numbers are created.
4. No duplicate IDs require removal.
5. Names and email addresses are retained without modification.

### Conclusion

The landlord staging data contains 50 records. Three records have missing phone numbers, but no duplicate IDs or missing names and emails were identified. The missing phone values will remain NULL during the final data-loading process.

---

## 3. Properties (STG_PROPERTIES)

**Records inspected:** 100

### Data Quality Findings

| Issue | Count |
|---|---:|
| Missing landlord IDs | 0 |
| Missing addresses | 0 |
| Missing property types | 0 |
| Missing square footage | 0 |
| Missing year built | 0 |
| Duplicate property IDs | 0 |
| Invalid landlord references | 0 |

### Additional Data Quality Observation

Some property address values contain suspicious narrative text instead of recognizable property addresses.

An earlier keyword-based screening flagged 39 property addresses for further investigation. These values are suspicious, but the screening does not prove that every flagged value is invalid.

### Cleaning Decisions

1. All 100 property records are retained.
2. No missing values were identified in the inspected columns.
3. No duplicate property IDs were identified.
4. All landlord references are valid.
5. Suspicious addresses are flagged for review rather than automatically replaced.
6. Original property values are preserved.

### Conclusion

The property staging table contains 100 records with no missing values in the inspected columns, no duplicate property IDs and no invalid landlord references. However, some address values require further review because they may not represent genuine property locations. No address will be invented or automatically replaced.

---

## 4. Units (STG_UNITS)

**Records inspected:** 200

### Data Quality Findings

| Issue | Count | Affected IDs |
|---|---:|---|
| Missing property IDs | 0 | None |
| Missing unit numbers | 24 | 3, 22, 26, 32, 33, 41, 49, 51, 55, 59, 66, 68, 71, 72, 100, 101, 118, 121, 146, 173, 177, 179, 184, 195 |
| Missing bedrooms | 0 | None |
| Missing bathrooms | 0 | None |
| Missing rent prices | 0 | None |
| Duplicate unit IDs | 0 | None |
| Duplicate unit numbers within the same property | 0 | None |
| Invalid property references | 0 | None |

### Additional Data Quality Observation

An earlier keyword-based screening flagged 67 unit-number values as suspicious. Some values contain narrative descriptions rather than recognizable unit identifiers.

These values require review and should not automatically be treated as valid unit numbers.

### Cleaning Decisions

1. All 200 unit records are retained.
2. The 24 missing unit numbers are preserved as NULL.
3. No artificial unit numbers are generated.
4. No duplicate unit IDs or duplicate unit numbers within the same property were identified.
5. All property references are valid.
6. Suspicious unit-number values are flagged for review rather than automatically replaced.
7. Original unit values are preserved.

### Conclusion

The unit staging table contains 200 records. Twenty-four records have missing unit numbers. Other unit-number values were also flagged for suspicious content. These values will not be replaced without reliable information. No duplicate identifiers or invalid property references were found.

---

## 5. Tenancies (STG_TENANCIES)

**Records inspected:** 150

### Data Quality Findings

| Issue | Count | Affected IDs |
|---|---:|---|
| Missing unit IDs | 0 | None |
| Missing tenant names | 16 | 1, 21, 37, 46, 54, 59, 67, 75, 99, 106, 109, 117, 118, 126, 145, 148 |
| Missing start dates | 0 | None |
| Missing end dates | 0 | None |
| Duplicate tenancy IDs | 0 | None |
| Invalid unit references | 0 | None |
| End dates before start dates | 0 | None |

### Date Validation

- Date format inspected: `YYYY-MM-DD`.
- Example start date: `2023-06-20`.
- Example end date: `2023-06-26`.
- Records with end dates before start dates: 0.

### Cleaning Decisions

1. All 150 tenancy records are retained.
2. The 16 missing tenant names are preserved as NULL.
3. No artificial tenant names are created.
4. No duplicate tenancy IDs were identified.
5. All unit references are valid.
6. No tenancy records were found with an end date earlier than the start date.
7. Original date values are preserved in staging and will be converted to Oracle DATE values during final loading.

### Conclusion

The tenancy staging table contains 150 records. Sixteen records have missing tenant names, but all unit references are valid. No duplicate tenancy IDs or reversed tenancy date periods were identified. Missing tenant names will remain NULL until verified information is available.

---

## 6. Rent Payments (STG_RENT_PAYMENTS)

**Records inspected:** 300

### Data Quality Findings

| Issue | Count |
|---|---:|
| Missing tenancy IDs | 0 |
| Missing payment amounts | 0 |
| Missing payment dates | 0 |
| Missing payment methods | 0 |
| Duplicate payment IDs | 0 |
| Invalid tenancy references | 0 |
| Zero or negative payment amounts | 0 |
| Invalid numeric amounts | 0 |
| Invalid payment dates | 0 |

### Payment Amount Validation

| Measurement | Result |
|---|---:|
| Minimum payment amount | 500.01 |
| Maximum payment amount | 2,996.15 |
| Average payment amount | 1,382.83 |
| Zero or negative amounts | 0 |
| Invalid numeric amounts | 0 |

**Decision:** All 300 payment records are retained. No amount corrections are required.

### Payment Date Validation

- Date format inspected: `YYYY-MM-DD`.
- Example payment date: `2021-02-22`.
- Invalid payment dates: 0.

### Payment Method Distribution

| Payment Method | Records |
|---|---:|
| Bank transfer | 79 |
| Cash | 59 |
| Credit card | 162 |
| **Total** | **300** |

**Decision:** All payment methods are retained without modification.

### Payment Date Compared with Tenancy Period

A comparison of payment dates against their associated tenancy periods found:

| Payment Date Category | Records |
|---|---:|
| Before tenancy start | 169 |
| After tenancy end | 90 |
| Within tenancy period | 41 |
| **Total payments checked** | **300** |

A total of 259 payments (86.3%) fall outside their associated tenancy periods.

### Examples of Payment Date Anomalies

| Payment ID | Tenancy ID | Payment Date | Tenancy Start | Tenancy End | Finding |
|---|---|---|---|---|---|
| 10 | 7 | 2023-09-22 | 2022-12-22 | 2023-02-02 | After tenancy |
| 100 | 58 | 2020-01-20 | 2022-07-18 | 2023-03-02 | Before tenancy |
| 101 | 3 | 2023-11-01 | 2022-03-20 | 2022-11-24 | After tenancy |
| 102 | 72 | 2022-09-13 | 2023-01-25 | 2023-03-05 | Before tenancy |

These examples demonstrate the inconsistencies identified during the comparison.

### Cleaning Decisions

1. All 300 payment records are retained.
2. No payment amounts require correction.
3. No invalid payment dates were identified.
4. All payment references point to existing tenancy records.
5. The 259 payments outside their associated tenancy periods are flagged as anomalies.
6. No payment dates are automatically changed.
7. No payment records are automatically deleted.
8. Original payment information is preserved.

### Conclusion

The rent-payment staging table contains 300 records with complete payment amounts, dates, methods and valid tenancy references. However, 259 payment records have dates outside their associated tenancy periods. Because the dataset is synthetic and the reasons for these inconsistencies are not verified, the original payment dates will be preserved and the anomalies documented for further consideration.

---

## 7. Maintenance Requests (STG_MAINTENANCE_REQUESTS)

**Records inspected:** 100

### Data Quality Findings

| Issue | Count | Affected IDs |
|---|---:|---|
| Missing unit IDs | 0 | None |
| Missing request dates | 0 | None |
| Missing descriptions | 12 | 2, 31, 38, 41, 46, 52, 61, 81, 86, 91, 93, 96 |
| Missing priorities | 0 | None |
| Duplicate maintenance IDs | 0 | None |
| Invalid unit references | 0 | None |
| Invalid request date formats | 0 | None |

### Maintenance Priority Distribution

| Priority | Records |
|---|---:|
| Low | 53 |
| Medium | 34 |
| High | 13 |
| **Total** | **100** |

### Cleaning Decisions

1. All 100 maintenance records are retained.
2. The 12 missing descriptions are preserved as NULL.
3. No artificial maintenance descriptions are created.
4. No duplicate maintenance IDs were identified.
5. All unit references are valid.
6. Request dates follow the `YYYY-MM-DD` format.
7. All existing priority values are retained.

### Conclusion

The maintenance-request staging data contains 100 records. Twelve records have missing descriptions, but all unit references are valid and no duplicate maintenance IDs were identified. The missing descriptions will remain NULL until reliable information is available.

---

## 8. Overall Data Cleaning Summary

The inspection covered all six sections of the synthetic rental-management dataset.

| Dataset Section | Records | Main Finding |
|---|---:|---|
| Landlords | 50 | 3 missing phone numbers |
| Properties | 100 | 39 addresses previously flagged as suspicious |
| Units | 200 | 24 missing unit numbers; 67 unit numbers previously flagged as suspicious |
| Tenancies | 150 | 16 missing tenant names |
| Rent Payments | 300 | 259 payment dates outside associated tenancy periods |
| Maintenance Requests | 100 | 12 missing descriptions |
| **Total** | **900** | |

### General Cleaning Principles

The following principles will be followed during final data loading:

1. Preserve original source data and staging records.
2. Do not invent missing names, addresses, phone numbers, descriptions or unit numbers.
3. Preserve missing values as NULL where the final table design allows it.
4. Retain valid primary and foreign key relationships.
5. Convert validated date strings into Oracle DATE values during final loading.
6. Convert validated numeric values into their appropriate Oracle NUMBER types.
7. Flag suspicious addresses and unit numbers for review instead of automatically replacing them.
8. Preserve payment-date anomalies and document their limitations.
9. Do not delete records merely because they contain suspicious or incomplete information.
10. Record any justified transformation performed during final loading.

### Important Dataset Limitation

The dataset is synthetic and is used for implementation, testing and database development. Its records should not be presented as verified real-world rental transactions or actual Kigali landlord records.

The identified anomalies demonstrate why data-quality validation is necessary before using records in a rental-management system.

---

## 9. Final Conclusion

Phase IV Task 8 inspected all 900 records across the six staging tables.

The inspection identified missing contact information, missing unit identifiers, missing tenant names, missing maintenance descriptions, suspicious property and unit values, and payment dates outside their associated tenancy periods.

The original staging records have been preserved. No missing information has been invented, and no suspicious or anomalous records have been automatically deleted.

The findings documented in this report will guide the data transformation and loading process in Phase IV Task 9. Any changes made during that process will be justified and documented to maintain data integrity and traceability.