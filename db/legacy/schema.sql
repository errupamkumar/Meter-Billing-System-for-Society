-- Ensure database context if needed (run manually or via connection string)
-- USE MeterMaestroDB;
-- GO

-- Drop existing tables in reverse dependency order if recreating
IF OBJECT_ID('dbo.Payment', 'U') IS NOT NULL DROP TABLE dbo.Payment;
IF OBJECT_ID('dbo.BillDetailsLineItem', 'U') IS NOT NULL DROP TABLE dbo.BillDetailsLineItem;
IF OBJECT_ID('dbo.Bill', 'U') IS NOT NULL DROP TABLE dbo.Bill;
IF OBJECT_ID('dbo.BillItemConfig', 'U') IS NOT NULL DROP TABLE dbo.BillItemConfig;
IF OBJECT_ID('dbo.MeterReading', 'U') IS NOT NULL DROP TABLE dbo.MeterReading;
IF OBJECT_ID('dbo.Meter', 'U') IS NOT NULL DROP TABLE dbo.Meter;
IF OBJECT_ID('dbo.UnitResident', 'U') IS NOT NULL DROP TABLE dbo.UnitResident;
IF OBJECT_ID('dbo.Unit', 'U') IS NOT NULL DROP TABLE dbo.Unit;
IF OBJECT_ID('dbo.Building', 'U') IS NOT NULL DROP TABLE dbo.Building;
IF OBJECT_ID('dbo.HousingComplex', 'U') IS NOT NULL DROP TABLE dbo.HousingComplex;
IF OBJECT_ID('dbo.RealEstateCompany', 'U') IS NOT NULL DROP TABLE dbo.RealEstateCompany;
IF OBJECT_ID('dbo.[User]', 'U') IS NOT NULL DROP TABLE dbo.[User];
-- GO

-- RealEstateCompany Table
CREATE TABLE RealEstateCompany (
    id NVARCHAR(255) PRIMARY KEY,
    name NVARCHAR(255),
    regnNo NVARCHAR(255),
    address NVARCHAR(MAX), -- Changed to MAX for longer addresses
    pan NVARCHAR(10), -- Standard PAN length
    gstin NVARCHAR(15), -- Standard GSTIN length
    sac NVARCHAR(6), -- Standard SAC length
    logoUrl NVARCHAR(MAX) -- Changed to MAX for potentially long URLs
);
-- GO

-- HousingComplex Table
CREATE TABLE HousingComplex (
    id NVARCHAR(255) PRIMARY KEY,
    name NVARCHAR(255),
    realEstateCompanyId NVARCHAR(255),
    address NVARCHAR(MAX), -- Changed to MAX
    state NVARCHAR(100),
    stateCode NVARCHAR(10),
    FOREIGN KEY (realEstateCompanyId) REFERENCES RealEstateCompany(id)
);
-- GO

-- Building Table
CREATE TABLE Building (
    id NVARCHAR(255) PRIMARY KEY,
    name NVARCHAR(255),
    housingComplexId NVARCHAR(255),
    type NVARCHAR(50), -- e.g., 'Flats', 'Bungalow', 'Duplex', 'Villa'
    FOREIGN KEY (housingComplexId) REFERENCES HousingComplex(id)
);
-- GO

-- Unit Table
CREATE TABLE Unit (
    id NVARCHAR(255) PRIMARY KEY,
    number NVARCHAR(50), -- e.g., "101", "A-205", "Wing C"
    buildingId NVARCHAR(255),
    areaSqFt DECIMAL(10, 2), -- Area of the unit in square feet
    FOREIGN KEY (buildingId) REFERENCES Building(id)
);
-- GO

-- User Table (Using brackets for reserved keyword 'User')
CREATE TABLE [User] (
    id NVARCHAR(255) PRIMARY KEY,
    name NVARCHAR(255),
    email NVARCHAR(255) UNIQUE NOT NULL, -- Added UNIQUE and NOT NULL
    role NVARCHAR(50) NOT NULL, -- 'admin', 'staff', 'resident'
    status NVARCHAR(50) NOT NULL, -- 'active', 'inactive'
    -- passwordHash NVARCHAR(255) -- Store securely hashed password (only on backend)
);
-- GO

-- UnitResident Table (Associates Users with Units)
CREATE TABLE UnitResident (
    unitId NVARCHAR(255),
    userId NVARCHAR(255),
    relationshipType NVARCHAR(50), -- e.g., 'owner', 'tenant', 'family_member'
    PRIMARY KEY (unitId, userId), -- Composite primary key
    FOREIGN KEY (unitId) REFERENCES Unit(id),
    FOREIGN KEY (userId) REFERENCES [User](id)
);
-- GO

-- Meter Table
CREATE TABLE Meter (
    id NVARCHAR(255) PRIMARY KEY, -- Unique meter identifier (e.g., serial number)
    type NVARCHAR(50) NOT NULL, -- 'unit', 'building_common', 'complex_common'
    ownerId NVARCHAR(255) NOT NULL, -- ID of the Unit, Building, or HousingComplex
    locationDescription NVARCHAR(255), -- User-friendly description
    lastReading DECIMAL(12, 2), -- Increased precision if needed
    lastReadingDate DATETIME2, -- More precise timestamp
    buildingId NVARCHAR(255), -- Denormalized: Building ID
    complexId NVARCHAR(255), -- Denormalized: Complex ID
    -- Add constraints based on type if needed, e.g., CHECK constraint
    FOREIGN KEY (buildingId) REFERENCES Building(id),
    FOREIGN KEY (complexId) REFERENCES HousingComplex(id)
    -- Note: No direct FK for ownerId as it refers to different tables based on type
);
-- GO

-- MeterReading Table
CREATE TABLE MeterReading (
    id NVARCHAR(255) PRIMARY KEY,
    meterId NVARCHAR(255),
    readingValue DECIMAL(12, 2),
    readingDate DATETIME2,
    enteredByUserId NVARCHAR(255), -- Staff user who entered
    notes NVARCHAR(MAX),
    flagged BIT DEFAULT 0, -- Use BIT for boolean (0 or 1)
    FOREIGN KEY (meterId) REFERENCES Meter(id),
    FOREIGN KEY (enteredByUserId) REFERENCES [User](id)
);
-- GO

-- BillItemConfig Table
CREATE TABLE BillItemConfig (
    id NVARCHAR(255) PRIMARY KEY,
    description NVARCHAR(255) NOT NULL,
    housingComplexId NVARCHAR(255), -- Optional: Specific complex
    buildingType NVARCHAR(50),     -- Optional: Specific building type (Flats, Villa, etc.)
    rate DECIMAL(18, 4) NOT NULL, -- Rate with more precision
    rateUnit NVARCHAR(50) NOT NULL, -- 'sq.ft.', 'fixed', 'kWh', etc.
    calculationBasis NVARCHAR(50) NOT NULL, -- 'area', 'fixed_amount', 'usage', 'other'
    isTaxable BIT NOT NULL DEFAULT 1,
    validFrom DATE NOT NULL, -- Use DATE if time is not needed
    validUntil DATE,         -- Use DATE if time is not needed
    displayOrder INT DEFAULT 0,
    sacCode NVARCHAR(6),
    FOREIGN KEY (housingComplexId) REFERENCES HousingComplex(id)
);
-- GO

-- Bill Table
CREATE TABLE Bill (
    id NVARCHAR(255) PRIMARY KEY, -- Unique bill identifier (e.g., bill_unitA101_2024-08)
    unitId NVARCHAR(255) NOT NULL,
    billNumber NVARCHAR(50) UNIQUE NOT NULL, -- Unique bill number
    billDate DATE NOT NULL, -- Date generated
    billMonth INT NOT NULL, -- Month number (1-12)
    billYear INT NOT NULL, -- Year (e.g., 2024)
    dueDate DATE NOT NULL,
    billPeriodStart DATE NOT NULL,
    billPeriodEnd DATE NOT NULL,

    -- Financial Summary
    previousDues DECIMAL(18, 2) DEFAULT 0.00,
    credits DECIMAL(18, 2) DEFAULT 0.00,
    balanceCarriedForward DECIMAL(18, 2) DEFAULT 0.00,
    delayedPaymentCharges DECIMAL(18, 2) DEFAULT 0.00,
    currentCharges DECIMAL(18, 2) DEFAULT 0.00, -- Sum of line items + total GST
    amountDue DECIMAL(18, 2) DEFAULT 0.00,
    amountDueInWords NVARCHAR(MAX),

    -- Tax Summary
    taxableAmountTotal DECIMAL(18, 2) DEFAULT 0.00,
    nonTaxableAmountTotal DECIMAL(18, 2) DEFAULT 0.00,
    cgstRate DECIMAL(5, 2),
    sgstRate DECIMAL(5, 2),
    igstRate DECIMAL(5, 2),
    cgstAmount DECIMAL(18, 2) DEFAULT 0.00,
    sgstAmount DECIMAL(18, 2) DEFAULT 0.00,
    igstAmount DECIMAL(18, 2), -- Optional
    totalGstAmount DECIMAL(18, 2) DEFAULT 0.00,

    -- Status & Payment
    status NVARCHAR(50) NOT NULL DEFAULT 'Draft', -- 'Draft', 'Generated', 'Sent', 'Paid', 'PartiallyPaid', 'Overdue', 'Cancelled'
    paymentDate DATE,

    -- Calculation Context
    generatedAt DATETIME2 DEFAULT GETDATE(), -- Timestamp when generated
    startReadingId NVARCHAR(255),
    endReadingId NVARCHAR(255),
    startReadingValue DECIMAL(12, 2),
    endReadingValue DECIMAL(12, 2),
    usageKwh DECIMAL(10, 2),
    billingRatePerKwh DECIMAL(18, 4), -- Rate used for electricity calc in this bill

    -- Global Settings Snapshot (Optional but recommended)
    gstRateUsed DECIMAL(5, 2), -- GST rate (e.g., 18.00) used for this bill
    lateFeePercentageUsed DECIMAL(5, 2),

    FOREIGN KEY (unitId) REFERENCES Unit(id),
    FOREIGN KEY (startReadingId) REFERENCES MeterReading(id), -- Optional FKs
    FOREIGN KEY (endReadingId) REFERENCES MeterReading(id) -- Optional FKs
);
-- GO

-- BillDetailsLineItem Table
CREATE TABLE BillDetailsLineItem (
    id NVARCHAR(255) PRIMARY KEY, -- Unique within the bill details context (e.g., bli_billId_configId_...)
    billId NVARCHAR(255) NOT NULL,
    billItemConfigId NVARCHAR(255), -- Reference to the config used
    description NVARCHAR(255),      -- Description shown on the bill (copied/generated)
    rate DECIMAL(18, 4),            -- Rate applied (copied)
    rateUnit NVARCHAR(50),          -- Rate unit (copied)
    quantity DECIMAL(18, 2),        -- Quantity used in calculation (area, usage, 1)
    calculationBasis NVARCHAR(50), -- Basis used (copied)
    isTaxable BIT,                 -- Taxability applied (copied)
    taxableAmount DECIMAL(18, 2) DEFAULT 0.00,
    nonTaxableAmount DECIMAL(18, 2) DEFAULT 0.00,
    total DECIMAL(18, 2) DEFAULT 0.00, -- Total for this line (taxable + non-taxable)
    displayOrder INT,
    sacCode NVARCHAR(6),
    FOREIGN KEY (billId) REFERENCES Bill(id) ON DELETE CASCADE, -- Cascade delete line items if bill is deleted
    FOREIGN KEY (billItemConfigId) REFERENCES BillItemConfig(id)
);
-- GO

-- Payment Table
CREATE TABLE Payment (
    id NVARCHAR(255) PRIMARY KEY,
    billId NVARCHAR(255),
    userId NVARCHAR(255), -- User who made the payment (if resident) or recorded it (if staff)
    amountPaid DECIMAL(18, 2) NOT NULL,
    paymentDate DATE NOT NULL,
    paymentMode NVARCHAR(50), -- e.g., 'Credit Card', 'Net Banking', 'Cheque', 'Cash'
    transactionId NVARCHAR(255), -- From payment gateway or manual entry
    notes NVARCHAR(MAX),
    receivedByUserId NVARCHAR(255), -- Staff user who recorded offline payment
    createdAt DATETIME2 DEFAULT GETDATE(), -- Timestamp when payment was recorded
    FOREIGN KEY (billId) REFERENCES Bill(id),
    FOREIGN KEY (userId) REFERENCES [User](id),
    FOREIGN KEY (receivedByUserId) REFERENCES [User](id)
);
-- GO

-- Add Indexes for performance
CREATE INDEX idx_complex_company ON HousingComplex(realEstateCompanyId);
CREATE INDEX idx_building_complex ON Building(housingComplexId);
CREATE INDEX idx_unit_building ON Unit(buildingId);
CREATE INDEX idx_unitresident_user ON UnitResident(userId);
CREATE INDEX idx_meter_owner ON Meter(ownerId, type);
CREATE INDEX idx_meterreading_meter_date ON MeterReading(meterId, readingDate DESC);
CREATE INDEX idx_bill_unit_period ON Bill(unitId, billYear DESC, billMonth DESC);
CREATE INDEX idx_billlineitem_bill ON BillDetailsLineItem(billId);
CREATE INDEX idx_payment_bill ON Payment(billId);
CREATE INDEX idx_payment_user ON Payment(userId);
-- GO

PRINT 'Database schema created successfully.';
-- GO
