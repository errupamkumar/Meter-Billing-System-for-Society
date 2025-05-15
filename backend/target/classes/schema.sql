-- Drop existing tables if they exist (optional, for clean setup)
DROP TABLE IF EXISTS Payment;
DROP TABLE IF EXISTS BillDetailsLineItem;
DROP TABLE IF EXISTS Bill;
DROP TABLE IF EXISTS MeterReading;
DROP TABLE IF EXISTS Meter;
DROP TABLE IF EXISTS UnitResident;
DROP TABLE IF EXISTS Unit;
DROP TABLE IF EXISTS Building;
DROP TABLE IF EXISTS BillItemConfig;
DROP TABLE IF EXISTS HousingComplex;
DROP TABLE IF EXISTS RealEstateCompany;
DROP TABLE IF EXISTS "User"; -- Use quotes for reserved keyword


-- RealEstateCompany Table
CREATE TABLE RealEstateCompany (
    id VARCHAR(36) PRIMARY KEY,              -- UUID
    name VARCHAR(255) NOT NULL,
    regnNo VARCHAR(100),                      -- Registration number
    address VARCHAR(500),                     -- Registered office address
    pan VARCHAR(10) UNIQUE,                   -- PAN number
    gstin VARCHAR(15) UNIQUE,                 -- GST Identification Number
    sac VARCHAR(10),                          -- Service Accounting Code
    logoUrl VARCHAR(2048)                     -- URL for the company logo
);

-- HousingComplex Table
CREATE TABLE HousingComplex (
    id VARCHAR(36) PRIMARY KEY,              -- UUID
    name VARCHAR(255) NOT NULL,
    realEstateCompanyId VARCHAR(36) NOT NULL, -- Belongs to a Real Estate Company
    address VARCHAR(500) NOT NULL,
    state VARCHAR(100),                       -- e.g., Jharkhand
    stateCode VARCHAR(10),                    -- e.g., 20
    FOREIGN KEY (realEstateCompanyId) REFERENCES RealEstateCompany(id) ON DELETE CASCADE -- Cascade delete if company is deleted
);

-- Building Table
CREATE TABLE Building (
    id VARCHAR(36) PRIMARY KEY,              -- UUID
    name VARCHAR(255) NOT NULL,              -- e.g., "Block A", "Tower West", "BX/12 Daisy"
    housingComplexId VARCHAR(36) NOT NULL,   -- Belongs to a Housing Complex
    type VARCHAR(100),                        -- Type of building structure, e.g., 'Flats', 'Bungalow', 'Duplex', 'Villa'.
    FOREIGN KEY (housingComplexId) REFERENCES HousingComplex(id) ON DELETE CASCADE -- Cascade delete if complex is deleted
);

-- Unit Table
CREATE TABLE Unit (
    id VARCHAR(36) PRIMARY KEY,              -- UUID
    number VARCHAR(50) NOT NULL,             -- The identifier of the unit within the building, e.g., "101", "A-205", "Wing C".
    buildingId VARCHAR(36) NOT NULL,         -- Belongs to a Building
    areaSqFt DECIMAL(10, 2),                 -- Area of the unit in square feet
    FOREIGN KEY (buildingId) REFERENCES Building(id) ON DELETE CASCADE -- Cascade delete if building is deleted
    -- Note: Removed ownerUserId, use UnitResident table instead
);

-- User Table (using quotes for reserved keyword "User")
CREATE TABLE "User" (
    id VARCHAR(36) PRIMARY KEY,              -- UUID
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,          -- Store hashed password
    role VARCHAR(50) NOT NULL CHECK (role IN ('ADMIN', 'STAFF', 'RESIDENT')), -- Added CHECK constraint
    status VARCHAR(50) NOT NULL CHECK (status IN ('ACTIVE', 'INACTIVE'))    -- Added CHECK constraint
);

-- UnitResident Table (Junction table for Many-to-Many between Unit and User)
CREATE TABLE UnitResident (
    id VARCHAR(36) PRIMARY KEY,             -- UUID for the relationship itself
    unitId VARCHAR(36) NOT NULL,
    userId VARCHAR(36) NOT NULL,
    relationshipType VARCHAR(50) CHECK (relationshipType IN ('OWNER', 'TENANT', 'FAMILY_MEMBER', 'RESIDENT')), -- Optional: 'owner', 'tenant', 'family_member'
    FOREIGN KEY (unitId) REFERENCES Unit(id) ON DELETE CASCADE,
    FOREIGN KEY (userId) REFERENCES "User"(id) ON DELETE CASCADE,
    UNIQUE (unitId, userId)                 -- Ensure a user isn't linked to the same unit twice
);

-- Meter Table
CREATE TABLE Meter (
    id VARCHAR(255) PRIMARY KEY,             -- Meter Serial Number (can be alphanumeric)
    type VARCHAR(50) NOT NULL CHECK (type IN ('UNIT', 'BUILDING_COMMON', 'COMPLEX_COMMON')),
    locationDescription VARCHAR(255) NOT NULL, -- User-friendly location
    lastReading DECIMAL(15, 2),              -- Increased precision for readings
    lastReadingDate DATETIME2,               -- Use DATETIME2 for better precision

    -- Relationships (Nullable, determined by 'type')
    unitId VARCHAR(36),                      -- Link if type is 'UNIT'
    buildingId VARCHAR(36),                  -- Link if type is 'BUILDING_COMMON' OR denormalized
    complexId VARCHAR(36),                   -- Link if type is 'COMPLEX_COMMON' OR denormalized

    FOREIGN KEY (unitId) REFERENCES Unit(id) ON DELETE SET NULL, -- If Unit is deleted, keep Meter but orphan it (or CASCADE?)
    FOREIGN KEY (buildingId) REFERENCES Building(id) ON DELETE SET NULL, -- If Building deleted, keep Meter?
    FOREIGN KEY (complexId) REFERENCES HousingComplex(id) ON DELETE SET NULL -- If Complex deleted, keep Meter?
);
-- Add Index for faster lookups by owner type
CREATE INDEX idx_meter_unitId ON Meter(unitId);
CREATE INDEX idx_meter_buildingId ON Meter(buildingId);
CREATE INDEX idx_meter_complexId ON Meter(complexId);

-- MeterReading Table
CREATE TABLE MeterReading (
    id VARCHAR(36) PRIMARY KEY,              -- UUID
    meterId VARCHAR(255) NOT NULL,           -- Link to the Meter serial number
    readingValue DECIMAL(15, 2) NOT NULL,    -- Increased precision
    readingDate DATETIME2 NOT NULL,
    enteredByUserId VARCHAR(36) NOT NULL,     -- Changed from enteredBy string to User ID
    notes VARCHAR(MAX),                      -- Use VARCHAR(MAX) for potentially long notes
    flagged BIT DEFAULT 0,                   -- Use BIT for boolean (0 or 1)
    FOREIGN KEY (meterId) REFERENCES Meter(id) ON DELETE CASCADE, -- If Meter is deleted, delete readings
    FOREIGN KEY (enteredByUserId) REFERENCES "User"(id) -- Link to the user who entered
);
-- Add index for faster history lookup
CREATE INDEX idx_meterreading_meterId_date ON MeterReading(meterId, readingDate DESC);


-- BillItemConfig Table
CREATE TABLE BillItemConfig (
    id VARCHAR(36) PRIMARY KEY,             -- UUID
    description VARCHAR(255) NOT NULL,
    housingComplexId VARCHAR(36),           -- Nullable for global configs
    buildingType VARCHAR(100),              -- Optional: Specific building type like 'Flats', 'Villa'
    rate DECIMAL(19, 4) NOT NULL,           -- Higher precision for rates
    rateUnit VARCHAR(50) NOT NULL,          -- 'sq.ft.', 'fixed', 'kWh', etc.
    calculationBasis VARCHAR(50) NOT NULL CHECK (calculationBasis IN ('AREA', 'FIXED_AMOUNT', 'USAGE', 'OTHER')),
    isTaxable BIT NOT NULL,
    validFrom DATE NOT NULL,                 -- Use DATE for just the date part
    validUntil DATE,                         -- Null if active indefinitely
    displayOrder INT,
    sacCode VARCHAR(10),                     -- Service Accounting Code
    FOREIGN KEY (housingComplexId) REFERENCES HousingComplex(id) ON DELETE CASCADE -- If complex deleted, delete its configs?
);
-- Add index for faster lookup during bill generation
CREATE INDEX idx_billitemconfig_lookup ON BillItemConfig(housingComplexId, buildingType, validFrom, validUntil);


-- Bill Table
CREATE TABLE Bill (
    id VARCHAR(36) PRIMARY KEY,               -- UUID
    unitId VARCHAR(36) NOT NULL,              -- Unit being billed
    billNumber VARCHAR(100) NOT NULL UNIQUE,  -- Unique bill number (consider sequence/pattern)
    billDate DATE NOT NULL,                  -- Date generated
    billMonth INT NOT NULL CHECK (billMonth BETWEEN 1 AND 12),
    billYear INT NOT NULL CHECK (billYear > 1900),
    dueDate DATE NOT NULL,
    billPeriodStart DATE NOT NULL,
    billPeriodEnd DATE NOT NULL,

    -- Financial Summary
    previousDues DECIMAL(15, 2) DEFAULT 0.00,
    credits DECIMAL(15, 2) DEFAULT 0.00,
    balanceCarriedForward DECIMAL(15, 2) DEFAULT 0.00,
    delayedPaymentCharges DECIMAL(15, 2) DEFAULT 0.00,
    currentCharges DECIMAL(15, 2) DEFAULT 0.00, -- Sum of details + tax
    amountDue DECIMAL(15, 2) DEFAULT 0.00,      -- Total payable amount
    amountDueInWords VARCHAR(500),

    -- Tax Summary (applied to this bill)
    taxableAmountTotal DECIMAL(15, 2) DEFAULT 0.00,
    nonTaxableAmountTotal DECIMAL(15, 2) DEFAULT 0.00,
    cgstRate DECIMAL(5, 2),                  -- Rate used (e.g., 9.00 for 9%)
    sgstRate DECIMAL(5, 2),
    igstRate DECIMAL(5, 2),
    cgstAmount DECIMAL(15, 2) DEFAULT 0.00,
    sgstAmount DECIMAL(15, 2) DEFAULT 0.00,
    igstAmount DECIMAL(15, 2) DEFAULT 0.00,
    totalGstAmount DECIMAL(15, 2) DEFAULT 0.00,

    status VARCHAR(50) NOT NULL CHECK (status IN ('DRAFT', 'GENERATED', 'SENT', 'PAID', 'PARTIALLY_PAID', 'OVERDUE', 'CANCELLED')),
    paymentDate DATETIME2,                   -- Date when fully paid

    -- Electricity Calculation Context (Optional but useful)
    usageKwh DECIMAL(15, 2),
    billingRatePerKwh DECIMAL(19, 4),
    startReadingId VARCHAR(36),
    endReadingId VARCHAR(36),

    generatedAt DATETIME2 DEFAULT GETDATE(), -- Timestamp when generated

    FOREIGN KEY (unitId) REFERENCES Unit(id), -- Don't cascade delete, keep bill history if unit deleted? Or CASCADE?
    FOREIGN KEY (startReadingId) REFERENCES MeterReading(id), -- No action on delete?
    FOREIGN KEY (endReadingId) REFERENCES MeterReading(id)   -- No action on delete?
);
-- Add indexes for common lookups
CREATE INDEX idx_bill_unitId_period ON Bill(unitId, billYear DESC, billMonth DESC);
CREATE INDEX idx_bill_status_duedate ON Bill(status, dueDate);

-- BillDetailsLineItem Table
CREATE TABLE BillDetailsLineItem (
    id VARCHAR(36) PRIMARY KEY,             -- UUID
    billId VARCHAR(36) NOT NULL,
    billItemConfigId VARCHAR(36),           -- Reference to the config used (can be null if manually added?)
    description VARCHAR(255) NOT NULL,
    rate DECIMAL(19, 4),                    -- Rate applied
    rateUnit VARCHAR(50),                   -- Unit for the rate
    quantity DECIMAL(15, 2),                -- Quantity used (area, usage, 1)
    calculationBasis VARCHAR(50) NOT NULL,  -- Basis used (copied)
    isTaxable BIT NOT NULL,
    taxableAmount DECIMAL(15, 2) DEFAULT 0.00,
    nonTaxableAmount DECIMAL(15, 2) DEFAULT 0.00,
    total DECIMAL(15, 2) DEFAULT 0.00,      -- Total for this line
    displayOrder INT,
    sacCode VARCHAR(10),                    -- SAC code applied (copied)
    FOREIGN KEY (billId) REFERENCES Bill(id) ON DELETE CASCADE, -- Delete details if bill is deleted
    FOREIGN KEY (billItemConfigId) REFERENCES BillItemConfig(id) ON DELETE SET NULL -- Keep line item if config deleted, but lose link
);
CREATE INDEX idx_billdetails_billid ON BillDetailsLineItem(billId);


-- Payment Table
CREATE TABLE Payment (
    id VARCHAR(36) PRIMARY KEY,                 -- UUID
    billId VARCHAR(36) NOT NULL,
    userId VARCHAR(36) NOT NULL,                -- Resident user who made the payment
    amountPaid DECIMAL(15, 2) NOT NULL,
    paymentDate DATETIME2 NOT NULL,
    paymentMode VARCHAR(100) NOT NULL,          -- e.g., "Online", "Cheque", "Cash", "Bank Transfer"
    transactionId VARCHAR(255),                 -- Gateway transaction ID, Cheque number, etc.
    notes VARCHAR(MAX),
    receivedByUserId VARCHAR(36),               -- Staff/Admin user who recorded offline payment
    createdAt DATETIME2 NOT NULL DEFAULT GETDATE(), -- Record creation timestamp

    FOREIGN KEY (billId) REFERENCES Bill(id) ON DELETE CASCADE, -- If Bill is deleted, delete associated payments
    FOREIGN KEY (userId) REFERENCES "User"(id),                 -- Don't delete payment if user deleted? Or SET NULL?
    FOREIGN KEY (receivedByUserId) REFERENCES "User"(id)        -- Don't delete payment if staff user deleted? Or SET NULL?
);
-- Add indexes for payment lookups
CREATE INDEX idx_payment_billId ON Payment(billId);
CREATE INDEX idx_payment_userId ON Payment(userId);
CREATE INDEX idx_payment_transactionId ON Payment(transactionId);

-- Add sample data after table creation if needed using INSERT statements.
-- Example User Inserts (Passwords should be securely hashed in reality)
INSERT INTO "User" (id, name, email, password, role, status) VALUES
('00000000-0000-0000-0000-000000000001', 'Admin User', 'admin@example.com', '$2a$10$dXJ3SW6G7P5j/a0/f.bXUelUn9JqcOa7PrcZoG0Q3b0S.3Xz9X5iG', 'ADMIN', 'ACTIVE'), -- password = password
('00000000-0000-0000-0000-000000000002', 'Staff User', 'staff@example.com', '$2a$10$dXJ3SW6G7P5j/a0/f.bXUelUn9JqcOa7PrcZoG0Q3b0S.3Xz9X5iG', 'STAFF', 'ACTIVE'), -- password = password
('00000000-0000-0000-0000-000000000003', 'Resident User', 'user@example.com', '$2a$10$dXJ3SW6G7P5j/a0/f.bXUelUn9JqcOa7PrcZoG0Q3b0S.3Xz9X5iG', 'RESIDENT', 'ACTIVE'); -- password = password
