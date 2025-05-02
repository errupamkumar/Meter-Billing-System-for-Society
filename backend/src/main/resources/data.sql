-- Sample User Data (Passwords are 'password' hashed with BCrypt)

-- Delete existing data to avoid conflicts on re-run (optional, use with caution)
-- DELETE FROM MeterReading;
-- DELETE FROM BillDetailsLineItem;
-- DELETE FROM Bill;
-- DELETE FROM Meter;
-- DELETE FROM UnitResident; -- Clear associations first
-- DELETE FROM Unit;
-- DELETE FROM Building;
-- DELETE FROM HousingComplex;
-- DELETE FROM RealEstateCompany;
-- DELETE FROM "User";


-- Insert Users with hashed passwords (replace hashes if you change 'password')
-- BCrypt hash for 'password' (use a generator or your PasswordEncoderConfig bean to generate)
-- Example hash generated with online tool or Spring Security: $2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.AQubh4a
DECLARE @PasswordHash VARCHAR(255) = '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.AQubh4a';

-- Ensure User table exists before inserting. The schema might use "User"
-- If your table is named differently, adjust below. Use quotes if reserved keyword.
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'User')
BEGIN
    PRINT 'User table does not exist. Skipping data insertion.'
END
ELSE
BEGIN
    -- Check if users already exist before inserting
    IF NOT EXISTS (SELECT 1 FROM "User" WHERE email = 'admin@example.com')
        INSERT INTO "User" (id, name, email, password, role, status)
        VALUES ('userAdmin1', 'Alice Admin', 'admin@example.com', @PasswordHash, 'ADMIN', 'ACTIVE');

    IF NOT EXISTS (SELECT 1 FROM "User" WHERE email = 'staff@example.com')
        INSERT INTO "User" (id, name, email, password, role, status)
        VALUES ('userStaff1', 'Bob Staff', 'staff@example.com', @PasswordHash, 'STAFF', 'ACTIVE');

     IF NOT EXISTS (SELECT 1 FROM "User" WHERE email = 'shiree@example.com')
        INSERT INTO "User" (id, name, email, password, role, status)
        VALUES ('userResident1', 'Shiree Zafar', 'shiree@example.com', @PasswordHash, 'RESIDENT', 'ACTIVE');

     IF NOT EXISTS (SELECT 1 FROM "User" WHERE email = 'david@example.com')
        INSERT INTO "User" (id, name, email, password, role, status)
        VALUES ('userResident2', 'David Resident', 'david@example.com', @PasswordHash, 'RESIDENT', 'INACTIVE');

      IF NOT EXISTS (SELECT 1 FROM "User" WHERE email = 'user@example.com')
         INSERT INTO "User" (id, name, email, password, role, status)
         VALUES ('userGen1', 'Generic User', 'user@example.com', @PasswordHash, 'RESIDENT', 'ACTIVE');

    PRINT 'User data insertion/check complete.';
END


-- Insert other sample data if needed (Companies, Complexes, Buildings, Units, Meters, etc.)
-- Make sure the referenced IDs (like ownerUserId in Unit) match the inserted User IDs.

-- Example: Insert a Company
IF NOT EXISTS (SELECT 1 FROM RealEstateCompany WHERE id = 'comp1')
    INSERT INTO RealEstateCompany (id, name, regnNo, address, pan, gstin, sac)
    VALUES ('comp1', 'Ashiana Maintenance Services LLP', 'AAI-0801', 'Ashiana Trade Centre, Adityapur, Jamshedpur', 'ABHFA2914P', '20ABHFA2914P2ZI', '995419');

-- Example: Insert a Complex
IF NOT EXISTS (SELECT 1 FROM HousingComplex WHERE id = 'complexAlpha')
    INSERT INTO HousingComplex (id, name, realEstateCompanyId, address, state, stateCode)
    VALUES ('complexAlpha', 'ASHIANA RESIDENCY, GREENS', 'comp1', 'Ashiana Residency Greens, Jamshedpur,, Chepapul, Mango, Jamshedpur, Jharkhand 832110', 'Jharkhand', '20');

-- Example: Insert a Building
IF NOT EXISTS (SELECT 1 FROM Building WHERE id = 'bldgBX12')
    INSERT INTO Building (id, name, housingComplexId, type)
    VALUES ('bldgBX12', 'BX/12 Daisy', 'complexAlpha', 'Flats');

-- Example: Insert a Unit (Link to a resident user if needed)
IF NOT EXISTS (SELECT 1 FROM Unit WHERE id = 'unitA101')
    INSERT INTO Unit (id, number, buildingId, areaSqFt) -- ownerUserId removed from direct insert
    VALUES ('unitA101', 'A-101', 'bldgBX12', 1340.00);

-- Example: Associate Resident with Unit
IF NOT EXISTS (SELECT 1 FROM UnitResident WHERE unitId = 'unitA101' AND userId = 'userResident1')
    INSERT INTO UnitResident (unitId, userId, relationshipType)
    VALUES ('unitA101', 'userResident1', 'owner');


-- Insert Meters (Ensure ownerId matches existing Unit/Building/Complex IDs)
IF NOT EXISTS (SELECT 1 FROM Meter WHERE id = 'SN_A101')
    INSERT INTO Meter (id, type, ownerId, locationDescription, lastReading, lastReadingDate, buildingId, complexId)
    VALUES ('SN_A101', 'unit', 'unitA101', 'Apt A-101', 12050, '2024-07-15 10:00:00', 'bldgBX12', 'complexAlpha');

-- Insert Readings
IF NOT EXISTS (SELECT 1 FROM MeterReading WHERE id = 'r_A101_aug')
    INSERT INTO MeterReading (id, meterId, readingValue, readingDate, enteredByUserId, flagged)
    VALUES ('r_A101_aug', 'SN_A101', 12200, '2024-08-15 10:10:00', 'userStaff1', 0); -- Assuming enteredBy is now userId


PRINT 'Sample data insertion complete.';
