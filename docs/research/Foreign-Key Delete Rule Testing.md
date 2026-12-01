## Phase IV – Task 4: Foreign-Key Delete Rule Testing

### Objective
To demonstrate how Oracle protects parent records from deletion when dependent child records exist.

### Delete Rule Selected
The project uses Oracle's default `NO ACTION` behavior for all 10 foreign-key constraints. This prevents deletion of parent records when referenced child records exist.

### Test Performed
1. Created a temporary landlord with ID `900001`.
2. Created a temporary property with ID `900001` linked to the landlord.
3. Attempted to delete the landlord while the property still referenced it.
4. Oracle rejected the deletion with `ORA-02292` because a child record existed.
5. Deleted the property first.
6. Deleted the landlord successfully.
7. Committed the cleanup.

### Result
The test passed. Oracle successfully prevented deletion of the parent landlord while a dependent property existed.

### Conclusion
The selected `NO ACTION` delete behavior protects important rental records and maintains referential integrity. All 10 foreign-key constraints are enabled and use `NO ACTION`.