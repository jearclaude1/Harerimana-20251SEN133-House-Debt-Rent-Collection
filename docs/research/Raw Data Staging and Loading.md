# Phase IV — Task 7: Raw Data Staging and Loading

## 1. Objective

The objective was to load the original rental management dataset into Oracle staging tables before performing data cleaning and transformation.

## 2. Data Source

- Dataset: Free Rental Management Dataset
- Source: https://databasesample.com/datasets/rental-management
- Licence: CC0 1.0
- Dataset type: Synthetic data
- Total source records: 900

## 3. Staging Tables and Imported Records

| Staging Table | Records Loaded |
|---|---:|
| STG_LANDLORDS | 50 |
| STG_PROPERTIES | 100 |
| STG_UNITS | 200 |
| STG_TENANCIES | 150 |
| STG_RENT_PAYMENTS | 300 |
| STG_MAINTENANCE_REQUESTS | 100 |
| **Total** | **900** |

## 4. Loading Method

Oracle SQL*Loader was used to import the CSV files into the corresponding staging tables.

The CSV files were generated from the original JSON dataset. Separate SQL*Loader control files were created for each staging table.

The staging columns use VARCHAR2(4000) to preserve the original values as text before cleaning and conversion.

## 5. Validation

After importing the files, SQL COUNT queries were executed against all six staging tables.

All expected records were successfully loaded:

- 900 records loaded.
- No rejected records reported by the final loading operations.
- All six staging tables were verified in Oracle Database.

## 6. Important Data Handling Note

The dataset is synthetic and is being used for implementation and testing. Raw staging data is preserved before cleaning so that changes can be documented and traced.

## 7. Supporting Files

The SQL*Loader control files and log files are stored in:

`database/load/`

The CSV source files are stored in:

`data/staging/`

The Oracle staging table definitions are maintained in the database DDL scripts.