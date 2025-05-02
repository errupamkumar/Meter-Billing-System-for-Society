-- Sample Data for MeterMaestro Application (SQL Server Syntax)

-- Clear existing data (Optional - Use with caution!)
-- DELETE FROM Payment;
-- DELETE FROM BillDetailsLineItem;
-- DELETE FROM Bill;
-- DELETE FROM MeterReading;
-- DELETE FROM Meter;
-- DELETE FROM UnitResident;
-- DELETE FROM Unit;
-- DELETE FROM Building;
-- DELETE FROM HousingComplex;
-- DELETE FROM BillItemConfig;
-- DELETE FROM RealEstateCompany;
-- DELETE FROM "User";

-- Sample Users (Password is 'password' hashed with BCrypt)
-- Use a known BCrypt hash for 'password'. $2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG
-- Ensure your PasswordEncoder bean uses BCryptPasswordEncoder

INSERT INTO "User" (id, name, email, password, role, status) VALUES
('admin-001', 'Admin User One', 'admin@example.com', '$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG', 'ADMIN', 'ACTIVE'),
('staff-001', 'Staff User One', 'staff@example.com', '$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG', 'STAFF', 'ACTIVE'),
('resident-001', 'Resident User One', 'user@example.com', '$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG', 'RESIDENT', 'ACTIVE'),
('admin-002', 'Admin User Two', 'admin2@example.com', '$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG', 'ADMIN', 'ACTIVE'),
('staff-002', 'Staff User Two', 'staff2@example.com', '$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG', 'STAFF', 'ACTIVE'),
('resident-002', 'Resident User Two', 'user2@example.com', '$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG', 'RESIDENT', 'ACTIVE'),
('admin-003', 'Admin User Three', 'admin3@example.com', '$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG', 'ADMIN', 'INACTIVE'), -- Inactive Admin
('staff-003', 'Staff User Three', 'staff3@example.com', '$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG', 'STAFF', 'ACTIVE'),
('resident-003', 'Resident User Three', 'user3@example.com', '$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG', 'RESIDENT', 'ACTIVE');


-- Sample Master Data
INSERT INTO RealEstateCompany (id, name, regnNo, address, pan, gstin, sac, logoUrl) VALUES
('comp-001', 'Ashiana Maintenance', 'REG123', '123 Main St, Jamshedpur', 'ABCDE1234F', '20ABCDE1234F1Z5', '9954', NULL);

INSERT INTO HousingComplex (id, name, realEstateCompanyId, address, state, stateCode) VALUES
('complex-001', 'Ashiana Greens', 'comp-001', 'NH 33, Dimna Road, Jamshedpur', 'Jharkhand', '20');

INSERT INTO Building (id, name, housingComplexId, type) VALUES
('bldg-001', 'Block A', 'complex-001', 'Flats'),
('bldg-002', 'Block B', 'complex-001', 'Flats'),
('bldg-003', 'Rose Villa', 'complex-001', 'Villa');

INSERT INTO Unit (id, number, buildingId, areaSqFt) VALUES
('unit-a101', 'A-101', 'bldg-001', 1250.00),
('unit-a102', 'A-102', 'bldg-001', 1300.00),
('unit-b201', 'B-201', 'bldg-002', 1400.00),
('unit-v01', 'Villa-01', 'bldg-003', 2500.00);

-- Link Residents to Units
INSERT INTO UnitResident (id, unitId, userId, relationshipType) VALUES
(NEWID(), 'unit-a101', 'resident-001', 'OWNER'),
(NEWID(), 'unit-a102', 'resident-002', 'TENANT'),
(NEWID(), 'unit-b201', 'resident-003', 'OWNER');
-- Villa is currently vacant or owned by someone not in the system

-- Sample Meters
-- Unit Meters
INSERT INTO Meter (id, type, unitId, buildingId, complexId, locationDescription, lastReading, lastReadingDate, lastReadingYear, lastReadingMonth) VALUES
('METER-A101', 'UNIT', 'unit-a101', 'bldg-001', 'complex-001', 'Unit A-101 Meter', 1500.00, '2024-07-15 10:00:00', 2024, 7),
('METER-A102', 'UNIT', 'unit-a102', 'bldg-001', 'complex-001', 'Unit A-102 Meter', 2300.50, '2024-07-14 11:00:00', 2024, 7),
('METER-B201', 'UNIT', 'unit-b201', 'bldg-002', 'complex-001', 'Unit B-201 Meter', 500.00, '2024-07-16 09:00:00', 2024, 7);
-- Building Common Meter
INSERT INTO Meter (id, type, unitId, buildingId, complexId, locationDescription, lastReading, lastReadingDate, lastReadingYear, lastReadingMonth) VALUES
('METER-BLDG-A-LIFT', 'BUILDING_COMMON', NULL, 'bldg-001', 'complex-001', 'Block A Lift Meter', 10500.00, '2024-07-20 08:00:00', 2024, 7);
-- Complex Common Meter
INSERT INTO Meter (id, type, unitId, buildingId, complexId, locationDescription, lastReading, lastReadingDate, lastReadingYear, lastReadingMonth) VALUES
('METER-COMPLEX-STREET', 'COMPLEX_COMMON', NULL, NULL, 'complex-001', 'Complex Street Lights', 55000.00, '2024-07-25 07:00:00', 2024, 7);


-- Sample Meter Readings
INSERT INTO MeterReading (id, meterId, readingValue, readingDate, readingYear, readingMonth, enteredByUserId, notes, flagged) VALUES
(NEWID(), 'METER-A101', 1500.00, '2024-07-15 10:00:00', 2024, 7, 'staff-001', 'July reading', 0),
(NEWID(), 'METER-A101', 1650.00, '2024-08-15 10:05:00', 2024, 8, 'staff-001', 'August reading', 0),
(NEWID(), 'METER-A102', 2300.50, '2024-07-14 11:00:00', 2024, 7, 'staff-002', NULL, 0),
(NEWID(), 'METER-A102', 2400.00, '2024-08-14 11:15:00', 2024, 8, 'staff-002', NULL, 0),
(NEWID(), 'METER-B201', 500.00, '2024-07-16 09:00:00', 2024, 7, 'staff-001', 'Initial reading?', 0),
(NEWID(), 'METER-B201', 600.00, '2024-08-16 09:05:00', 2024, 8, 'staff-001', NULL, 0);


-- Sample BillItemConfig
INSERT INTO BillItemConfig (id, description, housingComplexId, buildingType, rate, rateUnit, calculationBasis, isTaxable, validFrom, validUntil, displayOrder, sacCode) VALUES
(NEWID(), 'Fixed Maintenance (Flats)', 'complex-001', 'Flats', 500.0000, 'fixed', 'FIXED_AMOUNT', 1, '2024-01-01', NULL, 10, '995419'),
(NEWID(), 'Area Based Maintenance (Flats)', 'complex-001', 'Flats', 1.5000, 'sq.ft.', 'AREA', 1, '2024-01-01', NULL, 20, '995419'),
(NEWID(), 'Electricity Usage (All)', 'complex-001', NULL, 6.5000, 'kWh', 'USAGE', 1, '2024-01-01', NULL, 30, '9986'),
(NEWID(), 'Villa Fixed Maintenance', 'complex-001', 'Villa', 1500.0000, 'fixed', 'FIXED_AMOUNT', 1, '2024-01-01', NULL, 15, '995419'),
(NEWID(), 'Capital Repair Fund (All)', 'complex-001', NULL, 0.5000, 'sq.ft.', 'AREA', 0, '2024-01-01', NULL, 40, NULL), -- Non-Taxable Example
(NEWID(), 'Old Fixed Maintenance', 'complex-001', 'Flats', 400.0000, 'fixed', 'FIXED_AMOUNT', 1, '2023-01-01', '2023-12-31', 10, '995419'); -- Expired Config Example

-- Note: Sample Bills, BillDetailsLineItems, and Payments are usually generated by the application logic,
-- but you could add some historical examples here if needed for testing display.

-- Example of a historical bill (simplified - assumes bill generation logic handles details)
-- INSERT INTO Bill (id, unitId, userId, billNumber, billDate, billMonth, billYear, dueDate, billPeriodStart, billPeriodEnd, amountDue, status) VALUES
-- (NEWID(), 'unit-a101', 'resident-001', 'ARG/23-24/1001', '2024-01-01', 12, 2023, '2024-01-25', '2023-12-01', '2023-12-31', 1234.56, 'PAID');
-- Example Payment for historical bill
-- INSERT INTO Payment (id, billId, userId, amountPaid, paymentDate, paymentMode, receivedByUserId) VALUES
-- (NEWID(), <id_of_historical_bill>, 'resident-001', 1234.56, '2024-01-10 14:00:00', 'Online Gateway', NULL);

-- End of Sample Data
