-- RealEstateCompany Table
CREATE TABLE RealEstateCompany (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    regnNo VARCHAR(255) NULL, -- Registration number
    address TEXT NULL,         -- Registered office address
    pan VARCHAR(20) NULL,      -- PAN number
    gstin VARCHAR(15) NULL,    -- GST Identification Number
    sac VARCHAR(10) NULL,      -- Service Accounting Code (Default for the company)
    logoUrl VARCHAR(255) NULL  -- URL for the company logo
);

-- HousingComplex Table
CREATE TABLE HousingComplex (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    realEstateCompanyId VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    state VARCHAR(100) NULL,   -- e.g., Jharkhand
    stateCode VARCHAR(5) NULL, -- e.g., 20
    FOREIGN KEY (realEstateCompanyId) REFERENCES RealEstateCompany(id)
);

-- Building Table
CREATE TABLE Building (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,      -- e.g., "Block A", "Tower West", "BX/12 Daisy"
    housingComplexId VARCHAR(255) NOT NULL,
    /**
     * Type of building structure, e.g., 'Flats', 'Bungalow', 'Duplex', 'Villa'.
     * Used for applying specific billing configurations.
     */
    type VARCHAR(50) NULL,
    FOREIGN KEY (housingComplexId) REFERENCES HousingComplex(id)
);

-- Unit Table (Represents an Apartment/Wing/Plot)
CREATE TABLE Unit (
    id VARCHAR(255) PRIMARY KEY,
    /**
     * The identifier of the unit within the building, e.g., "101", "A-205", "Wing C", "Plot 5".
     */
    number VARCHAR(50) NOT NULL,
    buildingId VARCHAR(255) NOT NULL,
    /**
     * Area of the unit in square feet, used for maintenance and other area-based charges.
     * Example: 1340.00
     */
    areaSqFt DECIMAL(10, 2) NULL,
    FOREIGN KEY (buildingId) REFERENCES Building(id),
    -- Ensure combination of building and unit number is unique
    UNIQUE (buildingId, number)
);

-- User Table (Represents login accounts: admin, staff, resident)
CREATE TABLE User (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL, -- Typically used for login
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'staff', 'resident')),
    status VARCHAR(20) NOT NULL CHECK (status IN ('active', 'inactive')),
    passwordHash VARCHAR(255) NOT NULL -- Store hashed password, NEVER plain text
    -- Add columns like createdAt, updatedAt if needed
);

-- UnitResident Table (Links Users to Units)
CREATE TABLE UnitResident (
    unitId VARCHAR(255) NOT NULL,
    userId VARCHAR(255) NOT NULL,
    /**
     * Describes the user's relationship to the unit (e.g., owner, tenant).
     * Useful for addressing bills or communications.
     */
    relationshipType VARCHAR(50) NULL CHECK (relationshipType IN ('owner', 'tenant', 'family_member', 'resident')),
    isPrimaryContact BOOLEAN DEFAULT false, -- Optional: flag for primary point of contact
    PRIMARY KEY (unitId, userId), -- A user can be linked to a unit only once
    FOREIGN KEY (unitId) REFERENCES Unit(id) ON DELETE CASCADE, -- If unit is deleted, remove association
    FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE  -- If user is deleted, remove association
);

-- Meter Table
CREATE TABLE Meter (
    id VARCHAR(255) PRIMARY KEY, -- Unique meter identifier (e.g., serial number)
    type VARCHAR(50) NOT NULL CHECK (type IN ('unit', 'building_common', 'complex_common')),
    /**
     * ID of the Unit (for type='unit'),
     * Building (for type='building_common'),
     * or HousingComplex (for type='complex_common') this meter serves.
     * We use a generic ownerId and rely on the 'type' field to interpret it.
     */
    ownerId VARCHAR(255) NOT NULL,
    /**
     * User-friendly description of the meter's location or purpose.
     * Examples: "Apt 101", "Block A - Staircase", "Complex Alpha - Street Lights North"
     */
    locationDescription VARCHAR(255) NOT NULL,
    lastReading DECIMAL(12, 2) NULL, -- Increased precision potentially
    lastReadingDate TIMESTAMP NULL,
    -- Denormalized fields for easier querying/filtering
    buildingId VARCHAR(255) NULL, -- Relevant if type is 'unit' or 'building_common'
    complexId VARCHAR(255) NOT NULL, -- Always belongs to a complex
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'maintenance')),
    installationDate DATE NULL,
    FOREIGN KEY (buildingId) REFERENCES Building(id) ON DELETE SET NULL, -- Don't delete meter if building deleted
    FOREIGN KEY (complexId) REFERENCES HousingComplex(id) ON DELETE CASCADE -- If complex deleted, meters go too
);

-- MeterReading Table
CREATE TABLE MeterReading (
    id VARCHAR(255) PRIMARY KEY,
    meterId VARCHAR(255) NOT NULL,
    readingValue DECIMAL(12, 2) NOT NULL,
    readingDate TIMESTAMP NOT NULL,
    /**
     * ID of the staff user who entered the reading. Link to User table.
     */
    enteredByUserId VARCHAR(255) NOT NULL,
    notes TEXT NULL,
    /**
     * Indicates a potential issue with the reading that requires review
     * (e.g., value is lower than the previous reading).
     */
    flagged BOOLEAN DEFAULT false,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (meterId) REFERENCES Meter(id) ON DELETE CASCADE, -- Readings deleted if meter is deleted
    FOREIGN KEY (enteredByUserId) REFERENCES User(id) -- User who entered it
);

-- BillItemConfig Table (NEW)
-- Stores the definition and rate of charges applicable under different conditions.
CREATE TABLE BillItemConfig (
    id VARCHAR(255) PRIMARY KEY,
    description VARCHAR(255) NOT NULL,          -- e.g., "Fixed Maintenance", "Capital Fund"
    housingComplexId VARCHAR(255) NULL,         -- Apply to specific complex (NULL = Apply to all)
    buildingType VARCHAR(50) NULL,              -- Apply to specific building type (NULL = Apply to all types in complex/globally)
    -- Add other criteria columns if needed in future (e.g., unit_category VARCHAR(50) NULL)
    rate DECIMAL(10, 4) NOT NULL,               -- Rate value
    rateUnit VARCHAR(20) NOT NULL,              -- Unit of the rate ('sq.ft.', 'fixed', 'kWh', etc.)
    calculationBasis VARCHAR(20) NOT NULL,      -- How to calculate ('area', 'fixed_amount', 'usage')
    isTaxable BOOLEAN NOT NULL DEFAULT true,    -- Does GST apply?
    validFrom DATE NOT NULL,                    -- Date this configuration becomes effective
    validUntil DATE NULL,                       -- Date this configuration expires (NULL = currently active)
    displayOrder INT DEFAULT 0,                 -- Order to display on the bill
    sacCode VARCHAR(10) NULL,                   -- Optional SAC specific to this item
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (housingComplexId) REFERENCES HousingComplex(id)
);

-- Bill Table
CREATE TABLE Bill (
    id VARCHAR(255) PRIMARY KEY, -- Unique bill identifier
    unitId VARCHAR(255) NOT NULL,
    -- userId removed, bill linked to Unit
    billNumber VARCHAR(50) UNIQUE NOT NULL,
    billDate DATE NOT NULL,                     -- Date bill was generated
    billMonth INT NOT NULL,                     -- Month number (1-12)
    billYear INT NOT NULL,                      -- Year (e.g., 2024)
    dueDate DATE NOT NULL,
    billPeriodStart DATE NOT NULL,              -- Start date of the billing period
    billPeriodEnd DATE NOT NULL,                -- End date of the billing period
    previousDues DECIMAL(12, 2) DEFAULT 0.00,
    credits DECIMAL(12, 2) DEFAULT 0.00,
    balanceCarriedForward DECIMAL(12, 2) DEFAULT 0.00,
    delayedPaymentCharges DECIMAL(12, 2) DEFAULT 0.00,
    currentCharges DECIMAL(12, 2) NOT NULL,     -- Sum of all current bill items + taxes
    amountDue DECIMAL(12, 2) NOT NULL,          -- Total amount payable
    amountDueInWords TEXT NULL,
    taxableAmountTotal DECIMAL(12, 2) DEFAULT 0.00, -- Sum of taxable items in details
    nonTaxableAmountTotal DECIMAL(12, 2) DEFAULT 0.00,-- Sum of non-taxable items in details
    cgstRate DECIMAL(5, 2) NULL,                -- Rate applied (e.g., 9.00)
    sgstRate DECIMAL(5, 2) NULL,                -- Rate applied (e.g., 9.00)
    igstRate DECIMAL(5, 2) NULL,                -- Rate applied (if applicable)
    cgstAmount DECIMAL(12, 2) DEFAULT 0.00,
    sgstAmount DECIMAL(12, 2) DEFAULT 0.00,
    igstAmount DECIMAL(12, 2) DEFAULT 0.00,
    totalGstAmount DECIMAL(12, 2) DEFAULT 0.00,
    status VARCHAR(20) NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Generated', 'Sent', 'Paid', 'PartiallyPaid', 'Overdue', 'Cancelled')),
    paymentDate DATE NULL,                      -- Date full payment was received
    generatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    -- Optional fields for tracking electricity usage calculation
    startReadingId VARCHAR(255) NULL,
    endReadingId VARCHAR(255) NULL,
    startReadingValue DECIMAL(12, 2) NULL,
    endReadingValue DECIMAL(12, 2) NULL,
    usageKwh DECIMAL(10, 2) NULL,
    billingRatePerKwh DECIMAL(10, 4) NULL,      -- The electricity rate used for this bill
    FOREIGN KEY (unitId) REFERENCES Unit(id),
    FOREIGN KEY (startReadingId) REFERENCES MeterReading(id),
    FOREIGN KEY (endReadingId) REFERENCES MeterReading(id),
    -- Ensure bill is unique per unit per billing period (month/year)
    UNIQUE (unitId, billMonth, billYear)
);

-- BillDetailsLineItem Table (MODIFIED)
-- Stores the calculated/applied line items for a specific bill, based on config at time of generation.
CREATE TABLE BillDetailsLineItem (
    id VARCHAR(255) PRIMARY KEY,
    billId VARCHAR(255) NOT NULL,
    billItemConfigId VARCHAR(255) NULL,        -- Reference to the config used (optional but good for tracking)
    description VARCHAR(255) NOT NULL,          -- Copied from config or generated (e.g., "Electricity Charges")
    rate DECIMAL(10, 4) NULL,                   -- Copied rate used for calculation
    rateUnit VARCHAR(20) NULL,                  -- Copied rate unit
    quantity DECIMAL(10, 2) NULL,               -- e.g., Area (sq.ft.), Usage (kWh), 1 (for fixed)
    calculationBasis VARCHAR(20) NOT NULL,      -- Copied from config
    isTaxable BOOLEAN NOT NULL,                 -- Copied from config
    taxableAmount DECIMAL(12, 2) NOT NULL,      -- Calculated taxable portion
    nonTaxableAmount DECIMAL(12, 2) NOT NULL,   -- Calculated non-taxable portion
    total DECIMAL(12, 2) NOT NULL,              -- Calculated total for this line (taxable + non-taxable)
    displayOrder INT DEFAULT 0,                 -- Copied from config
    sacCode VARCHAR(10) NULL,                   -- Copied from config (if any)
    FOREIGN KEY (billId) REFERENCES Bill(id) ON DELETE CASCADE, -- If bill deleted, items deleted too
    FOREIGN KEY (billItemConfigId) REFERENCES BillItemConfig(id) ON DELETE SET NULL -- Keep item even if config changes
);

-- AccountSummaryItem Table (Optional - could be calculated on the fly or stored if performance needed)
-- This structure might be better suited for a generated report rather than a persistent table
-- CREATE TABLE AccountSummaryItem (
--     id VARCHAR(255) PRIMARY KEY,
--     billId VARCHAR(255) NOT NULL,
--     summaryMonth VARCHAR(10) NOT NULL, -- e.g., "Jan 24"
--     amountDue DECIMAL(12, 2) NOT NULL,
--     amountPaid DECIMAL(12, 2) NOT NULL,
--     FOREIGN KEY (billId) REFERENCES Bill(id) ON DELETE CASCADE
-- );

-- Payment Table (Optional - Track payments received against bills)
CREATE TABLE Payment (
    id VARCHAR(255) PRIMARY KEY,
    billId VARCHAR(255) NOT NULL,
    userId VARCHAR(255) NOT NULL, -- User who made the payment (resident)
    amountPaid DECIMAL(12, 2) NOT NULL,
    paymentDate DATE NOT NULL,
    paymentMode VARCHAR(50) NULL, -- e.g., 'Credit Card', 'Net Banking', 'Cheque', 'Cash'
    transactionId VARCHAR(255) NULL, -- Reference from payment gateway or bank
    notes TEXT NULL,
    receivedByUserId VARCHAR(255) NULL, -- Staff user who recorded offline payment
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (billId) REFERENCES Bill(id),
    FOREIGN KEY (userId) REFERENCES User(id),
    FOREIGN KEY (receivedByUserId) REFERENCES User(id)
);


-- --- INDEXES for Performance ---
CREATE INDEX idx_complex_company ON HousingComplex(realEstateCompanyId);
CREATE INDEX idx_building_complex ON Building(housingComplexId);
CREATE INDEX idx_unit_building ON Unit(buildingId);
CREATE INDEX idx_unitresident_user ON UnitResident(userId);
CREATE INDEX idx_meter_owner ON Meter(ownerId, type);
CREATE INDEX idx_meter_complex_building ON Meter(complexId, buildingId);
CREATE INDEX idx_reading_meter_date ON MeterReading(meterId, readingDate DESC);
CREATE INDEX idx_billitemconfig_complex_type ON BillItemConfig(housingComplexId, buildingType, validFrom, validUntil);
CREATE INDEX idx_bill_unit_period ON Bill(unitId, billYear DESC, billMonth DESC);
CREATE INDEX idx_billdetails_bill ON BillDetailsLineItem(billId);
CREATE INDEX idx_payment_bill ON Payment(billId);
CREATE INDEX idx_payment_user ON Payment(userId);


-- --- SAMPLE DATA (Illustrative) ---

-- RealEstateCompany
INSERT INTO RealEstateCompany (id, name, regnNo, address, pan, gstin, sac) VALUES
('comp1', 'Ashiana Maintenance Services LLP', 'AAI-0801', 'Ashiana Trade Centre, Adityapur, Jamshedpur', 'ABHFA2914P', '20ABHFA2914P2ZI', '995419');

-- HousingComplex
INSERT INTO HousingComplex (id, name, realEstateCompanyId, address, state, stateCode) VALUES
('complexAlpha', 'ASHIANA RESIDENCY, GREENS', 'comp1', 'Ashiana Residency Greens, Jamshedpur,, Chepapul, Mango, Jamshedpur, Jharkhand 832110', 'Jharkhand', '20');

-- Building
INSERT INTO Building (id, name, housingComplexId, type) VALUES
('bldgA', 'Block A', 'complexAlpha', 'Flats'),
('bldgBX12', 'BX/12 Daisy', 'complexAlpha', 'Flats'),
('bldgVilla1', 'Garden Villa 1', 'complexAlpha', 'Villa');

-- Unit
INSERT INTO Unit (id, number, buildingId, areaSqFt) VALUES
('unitA101', 'A-101', 'bldgBX12', 1340.00),
('unit102', '102', 'bldgA', 1200.00),
('unitV1', 'V1', 'bldgVilla1', 2100.00);

-- User
INSERT INTO User (id, name, email, role, status, passwordHash) VALUES
('userAdmin1', 'Alice Admin', 'admin@example.com', 'admin', 'active', '$2b$...'); -- Replace with actual hash
INSERT INTO User (id, name, email, role, status, passwordHash) VALUES
('userStaff1', 'Bob Staff', 'staff@example.com', 'staff', 'active', '$2b$...');
INSERT INTO User (id, name, email, role, status, passwordHash) VALUES
('userResident1', 'Shiree Zafar', 'shiree@example.com', 'resident', 'active', '$2b$...');
INSERT INTO User (id, name, email, role, status, passwordHash) VALUES
('userResident2', 'David VillaOwner', 'david@example.com', 'resident', 'active', '$2b$...');

-- UnitResident
INSERT INTO UnitResident (unitId, userId, relationshipType, isPrimaryContact) VALUES
('unitA101', 'userResident1', 'owner', true),
('unitV1', 'userResident2', 'owner', true);

-- Meter
INSERT INTO Meter (id, type, ownerId, locationDescription, lastReading, lastReadingDate, buildingId, complexId, status) VALUES
('SN_A101', 'unit', 'unitA101', 'Apt A-101', 12200, '2024-08-15 10:10:00', 'bldgBX12', 'complexAlpha', 'active'),
('SN_V1', 'unit', 'unitV1', 'Villa V1', 5500, '2024-08-16 09:00:00', 'bldgVilla1', 'complexAlpha', 'active'),
('SN_STAIR_A', 'building_common', 'bldgA', 'Block A - Staircase', 55012, '2024-07-20 08:00:00', 'bldgA', 'complexAlpha', 'active');

-- MeterReading
INSERT INTO MeterReading (id, meterId, readingValue, readingDate, enteredByUserId, flagged) VALUES
('r_A101_aug', 'SN_A101', 12200, '2024-08-15 10:10:00', 'userStaff1', false),
('r_A101_jul', 'SN_A101', 12050, '2024-07-15 10:00:00', 'userStaff1', false),
('r_V1_aug', 'SN_V1', 5500, '2024-08-16 09:00:00', 'userStaff1', false),
('r_V1_jul', 'SN_V1', 5300, '2024-07-16 09:05:00', 'userStaff1', false);

-- BillItemConfig (Example Configurations)
INSERT INTO BillItemConfig (id, description, housingComplexId, buildingType, rate, rateUnit, calculationBasis, isTaxable, validFrom, validUntil, displayOrder, sacCode) VALUES
('cfg_fm_flats', 'Fixed Maintenance', 'complexAlpha', 'Flats', 2.1100, 'sq.ft.', 'area', true, '2024-01-01', NULL, 10, '995419'),
('cfg_cf_flats', 'Capital Fund', 'complexAlpha', 'Flats', 0.1600, 'sq.ft.', 'area', true, '2024-01-01', NULL, 20, '995419'),
('cfg_lift_flats', 'Lift Maintenance', 'complexAlpha', 'Flats', 0.0500, 'sq.ft.', 'area', true, '2024-01-01', NULL, 30, '995419'),
('cfg_paint_flats', 'Repair & Painting', 'complexAlpha', 'Flats', 2.3900, 'sq.ft.', 'area', true, '2024-01-01', NULL, 40, '995419'),
('cfg_fm_villa', 'Fixed Maintenance - Villa', 'complexAlpha', 'Villa', 3.5000, 'sq.ft.', 'area', true, '2024-01-01', NULL, 10, '995419'),
('cfg_cf_villa', 'Capital Fund - Villa', 'complexAlpha', 'Villa', 0.2500, 'sq.ft.', 'area', true, '2024-01-01', NULL, 20, '995419'),
('cfg_water', 'Water Charges', 'complexAlpha', NULL, 500.0000, 'fixed', 'fixed_amount', false, '2024-01-01', NULL, 50, NULL); -- Non-taxable fixed charge for all building types

-- Bill (Example for Aug 2024, Unit A101 - calculated values would be inserted by backend)
-- INSERT INTO Bill (id, unitId, billNumber, billDate, billMonth, billYear, dueDate, billPeriodStart, billPeriodEnd, currentCharges, amountDue, ...) VALUES
-- ('bill_A101_202408', 'unitA101', 'ARG/24-25/1634', '2024-09-01', 8, 2024, '2024-09-25', '2024-08-01', '2024-08-31', 8379.00, 8379.00, ...);

-- BillDetailsLineItem (Example for Aug 2024 Bill - calculated values)
-- INSERT INTO BillDetailsLineItem (id, billId, billItemConfigId, description, rate, rateUnit, quantity, calculationBasis, isTaxable, taxableAmount, nonTaxableAmount, total, displayOrder, sacCode) VALUES
-- ('bldtl_A101_202408_1', 'bill_A101_202408', 'cfg_fm_flats', 'Fixed Maintenance', 2.1100, 'sq.ft.', 1340.00, 'area', true, 2827.40, 0.00, 2827.40, 10, '995419'),
-- ('bldtl_A101_202408_2', 'bill_A101_202408', 'cfg_cf_flats', 'Capital Fund', 0.1600, 'sq.ft.', 1340.00, 'area', true, 214.40, 0.00, 214.40, 20, '995419'),
-- ... other items including non-taxable water charges ...
