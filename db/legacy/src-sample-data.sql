-- Sample Data

-- RealEstateCompany
INSERT INTO RealEstateCompany (id, name, regnNo, address, pan, gstin, sac) VALUES
('comp1', 'Ashiana Maintenance Services LLP', 'AAI-0801', 'Ashiana Trade Centre, Adityapur, Jamshedpur', 'ABHFA2914P', '20ABHFA2914P2ZI', '995419'),
('comp2', 'Summit Real Estate', NULL, 'Summit Tower, Ranchi', 'XYZPQ1234A', '20XYZPQ1234A1Z0', '995419');

-- HousingComplex
INSERT INTO HousingComplex (id, name, realEstateCompanyId, address, state, stateCode) VALUES
('complexAlpha', 'ASHIANA RESIDENCY, GREENS', 'comp1', 'Ashiana Residency Greens, Jamshedpur, Jharkhand 832110', 'Jharkhand', '20'),
('complexBeta', 'Beta Residences', 'comp1', '456 Oak Ave, Jamshedpur, Jharkhand 831001', 'Jharkhand', '20'),
('complexGamma', 'Gamma Gardens', 'comp2', '789 Pine Rd, Ranchi, Jharkhand 834001', 'Jharkhand', '20');

-- Building
INSERT INTO Building (id, name, housingComplexId, type) VALUES
('bldgA', 'Block A', 'complexAlpha', 'Flats'),
('bldgBX12', 'BX/12 Daisy', 'complexAlpha', 'Flats'),
('bldgB', 'Block B', 'complexAlpha', 'Flats'),
('bldgC', 'Tower West', 'complexBeta', 'Flats'),
('bldgG1', 'Garden Villa 1', 'complexGamma', 'Villa'),
('bldgDpx1', 'Duplex East 1', 'complexAlpha', 'Duplex'),
('bldgBung1', 'Rose Bungalow', 'complexBeta', 'Bungalow');

-- Unit (Wing) - Note: ownerUserId is removed
INSERT INTO Unit (id, number, buildingId, areaSqFt) VALUES
('unitA101', 'A-101', 'bldgBX12', 1340.00),
('unit102', '102', 'bldgA', 1200.00),
('unit103', 'Wing C', 'bldgA', 1150.00), -- Example of different naming
('unitB205', 'B-205', 'bldgB', 1450.00),
('unitC301', 'C-301', 'bldgC', 1600.00), -- Unit in Tower West
('unitG1A', 'G1-A', 'bldgG1', 1800.00), -- Villa unit
('unitDpxE1', 'East 1', 'bldgDpx1', 1950.00), -- Duplex unit
('unitBungR', 'Rose', 'bldgBung1', 2500.00); -- Bungalow unit

-- User (Residents, Staff, Admin) - Added passwordHash placeholders
INSERT INTO User (id, name, email, role, status, passwordHash) VALUES
('userAdmin1', 'Alice Admin', 'admin@example.com', 'admin', 'active', '$2a$10$abcdefghijklmnopqrstuv'), -- Replace with actual hash
('userStaff1', 'Bob Staff', 'staff@example.com', 'staff', 'active', '$2a$10$abcdefghijklmnopqrstuv'), -- Replace with actual hash
('userStaff2', 'Eve Staff', 'eve@example.com', 'staff', 'active', '$2a$10$abcdefghijklmnopqrstuv'), -- Replace with actual hash
('userResident1', 'Shiree Zafar', 'shiree@example.com', 'resident', 'active', '$2a$10$abcdefghijklmnopqrstuv'), -- Replace with actual hash
('userResident2', 'David Resident', 'david@example.com', 'resident', 'inactive', '$2a$10$abcdefghijklmnopqrstuv'), -- Replace with actual hash
('userResident3', 'Fiona Tenant', 'fiona@example.com', 'resident', 'active', '$2a$10$abcdefghijklmnopqrstuv'), -- Replace with actual hash
('userResident4', 'Gaurav Gupta', 'gaurav@example.com', 'resident', 'active', '$2a$10$abcdefghijklmnopqrstuv'); -- Replace with actual hash

-- UnitResident (Mapping residents to units)
INSERT INTO UnitResident (unitId, userId, relationshipType) VALUES
('unitA101', 'userResident1', 'owner'), -- Shiree owns A-101
('unit102', 'userResident2', 'owner'), -- David owns 102 (but user is inactive)
('unitB205', 'userResident3', 'tenant'), -- Fiona rents B-205
('unitG1A', 'userResident4', 'owner'); -- Gaurav owns G1-A
-- ('unitA101', 'userSomeFamilyMember', 'family_member'); -- Example: Another person living in A-101

-- Meter
INSERT INTO Meter (id, type, ownerId, locationDescription, lastReading, lastReadingDate, buildingId, complexId) VALUES
('SN_A101', 'unit', 'unitA101', 'Apt A-101 (BX/12 Daisy)', 12050, '2024-07-15 10:00:00', 'bldgBX12', 'complexAlpha'),
('SN1002B', 'unit', 'unit102', 'Apt 102 (Block A)', 8765, '2024-07-14 11:30:00', 'bldgA', 'complexAlpha'),
('SN1003D', 'unit', 'unit103', 'Wing C (Block A)', 5500, '2024-07-15 11:00:00', 'bldgA', 'complexAlpha'),
('SN2005C', 'unit', 'unitB205', 'Apt B-205 (Block B)', 21340, '2024-07-16 09:15:00', 'bldgB', 'complexAlpha'),
('SN_TW_301', 'unit', 'unitC301', 'Apt C-301 (Tower West)', 15000, '2024-07-10 14:00:00', 'bldgC', 'complexBeta'),
('SN_GV1_A', 'unit', 'unitG1A', 'Villa G1-A (Gamma Gardens)', 3200, '2024-07-12 10:30:00', 'bldgG1', 'complexGamma'),
('SN_STAIR_A', 'building_common', 'bldgA', 'Block A - Staircase', 55012, '2024-07-20 08:00:00', 'bldgA', 'complexAlpha'),
('SN_LIFT_B', 'building_common', 'bldgB', 'Block B - Lift', 112345, '2024-07-20 08:05:00', 'bldgB', 'complexAlpha'),
('SN_STREET_N', 'complex_common', 'complexAlpha', 'Complex Alpha - North Street Lights', 98765, '2024-07-21 07:00:00', NULL, 'complexAlpha'),
('SN_PARK', 'complex_common', 'complexAlpha', 'Complex Alpha - Central Park', 34567, '2024-07-21 07:05:00', NULL, 'complexAlpha');

-- MeterReading
INSERT INTO MeterReading (id, meterId, readingValue, readingDate, enteredByUserId, notes, flagged) VALUES
('r_A101_aug', 'SN_A101', 12200, '2024-08-15 10:10:00', 'userStaff1', NULL, false),
('r_A101_jul', 'SN_A101', 12050, '2024-07-15 10:00:00', 'userStaff1', NULL, false),
('r_A101_jun', 'SN_A101', 11900, '2024-06-15 10:05:00', 'userStaff1', NULL, false),
('r_A101_may', 'SN_A101', 11750, '2024-05-15 10:00:00', 'userStaff1', NULL, false),
('r2_jul', 'SN1002B', 8765, '2024-07-14 11:30:00', 'userStaff2', NULL, false),
('r5_jun', 'SN1002B', 8600, '2024-06-14 11:35:00', 'userStaff2', NULL, false),
('r11_jul', 'SN1003D', 5500, '2024-07-15 11:00:00', 'userStaff1', NULL, false),
('r12_jun', 'SN1003D', 5350, '2024-06-15 11:05:00', 'userStaff1', NULL, false),
('r3_jul', 'SN2005C', 21340, '2024-07-16 09:15:00', 'userStaff1', NULL, false),
('r10_jun', 'SN2005C', 21150, '2024-06-16 09:20:00', 'userStaff1', 'Estimated reading', true), -- Example flagged/note
('r20_jul', 'SN_TW_301', 15000, '2024-07-10 14:00:00', 'userStaff2', NULL, false),
('r22_jun', 'SN_TW_301', 14750, '2024-06-10 14:05:00', 'userStaff2', NULL, false),
('r21_jul', 'SN_GV1_A', 3200, '2024-07-12 10:30:00', 'userStaff1', NULL, false),
('r23_jun', 'SN_GV1_A', 3050, '2024-06-12 10:35:00', 'userStaff1', NULL, false);

-- Bill (Example for Unit A101 for August 2024, assuming calculation based on readings)
INSERT INTO Bill (id, unitId, billNumber, billDate, billMonth, dueDate, billPeriodStart, billPeriodEnd, previousDues, credits, balanceCarriedForward, delayedPaymentCharges, currentCharges, amountDue, amountDueInWords, taxableAmountTotal, nonTaxableAmountTotal, cgstAmount, sgstAmount, totalGstAmount, status, usageKwh, billingRatePerKwh, gstRate, readingStartDateUsed, readingEndDateUsed, startReadingId, endReadingId, startReadingValue, endReadingValue) VALUES
('bill_A101_202408', 'unitA101', 'ARG/24-25/1634', '2024-09-01 00:00:00', 'Aug 2024', '2024-09-25 00:00:00', '2024-08-01 00:00:00', '2024-08-31 23:59:59', 8098.00, 7884.00, 214.00, 5.00, 8160.00, 8379.00, 'Eight Thousand Three Hundred Seventy Nine Only', 6915.25, 0.00, 622.37, 622.37, 1244.74, 'Due', 150, 0, 18.00, '2024-07-15 10:00:00', '2024-08-15 10:10:00', 'r_A101_jul', 'r_A101_aug', 12050, 12200);

-- BillDetailsLineItem (Example for the above bill)
INSERT INTO BillDetailsLineItem (id, billId, description, rate, unit, quantity, taxableAmount, nonTaxableAmount, total) VALUES
(UUID(), 'bill_A101_202408', 'CAPITAL MAINTENANCE CHARGES', 0.1600, 'sq.ft.', 1340.00, 214.40, 0.00, 214.40),
(UUID(), 'bill_A101_202408', 'REIMBURSEMENT OF ELECT.', 0.3600, 'sq.ft.', 1340.00, 482.40, 0.00, 482.40),
(UUID(), 'bill_A101_202408', 'FIXED MAINTENANCE', 2.1100, 'sq.ft.', 1340.00, 2827.40, 0.00, 2827.40),
(UUID(), 'bill_A101_202408', 'REIMBURSEMENT OF FUEL AND MOBIL', 0.0900, 'sq.ft.', 1340.00, 120.60, 0.00, 120.60),
(UUID(), 'bill_A101_202408', 'LIFT FIXED MAINTENANCE', 0.0500, 'sq.ft.', 1340.00, 67.00, 0.00, 67.00),
(UUID(), 'bill_A101_202408', 'REPAIR & PAINTING EXP.', 2.3900, 'sq.ft.', 1340.00, 3202.60, 0.00, 3202.60);
-- Note: UUID() might need adjustment based on your specific SQL dialect (e.g., NEWID() in SQL Server)

-- BillingConfig (Only one row, typically)
INSERT INTO BillingConfig (id, billingRatePerKwh, lateFeePercentage, billingCycleDay, gstRate, capitalMaintenanceRatePerSqFt, fixedMaintenanceRatePerSqFt, liftMaintenanceRatePerSqFt, repairPaintingRatePerSqFt, reimbursementElectRatePerSqFt, reimbursementFuelRatePerSqFt, updatedAt) VALUES
('current', 0.0000, 5.00, 25, 18.00, 0.1600, 2.1100, 0.0500, 2.3900, 0.3600, 0.0900, CURRENT_TIMESTAMP);
