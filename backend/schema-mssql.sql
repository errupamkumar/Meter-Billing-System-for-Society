-- SQL Server Schema for MeterMaestro

-- Drop existing tables if they exist (in reverse order of dependency)
IF OBJECT_ID('dbo.Payment', 'U') IS NOT NULL DROP TABLE dbo.Payment;
IF OBJECT_ID('dbo.BillDetailsLineItem', 'U') IS NOT NULL DROP TABLE dbo.BillDetailsLineItem;
IF OBJECT_ID('dbo.Bill', 'U') IS NOT NULL DROP TABLE dbo.Bill;
IF OBJECT_ID('dbo.BillItemConfig', 'U') IS NOT NULL DROP TABLE dbo.BillItemConfig;
IF OBJECT_ID('dbo.MeterReading', 'U') IS NOT NULL DROP TABLE dbo.MeterReading;
IF OBJECT_ID('dbo.Meter', 'U') IS NOT NULL DROP TABLE dbo.Meter;
IF OBJECT_ID('dbo.UnitResident', 'U') IS NOT NULL DROP TABLE dbo.UnitResident;
IF OBJECT_ID('dbo.Unit', 'U') IS NOT NULL DROP TABLE dbo.Unit;
IF OBJECT_ID('dbo.[User]', 'U') IS NOT NULL DROP TABLE dbo.[User]; -- Use brackets for reserved keyword
IF OBJECT_ID('dbo.Building', 'U') IS NOT NULL DROP TABLE dbo.Building;
IF OBJECT_ID('dbo.HousingComplex', 'U') IS NOT NULL DROP TABLE dbo.HousingComplex;
IF OBJECT_ID('dbo.RealEstateCompany', 'U') IS NOT NULL DROP TABLE dbo.RealEstateCompany;
GO

-- RealEstateCompany Table
CREATE TABLE RealEstateCompany (
    id VARCHAR(36) PRIMARY KEY, -- UUID as string
    name VARCHAR(255) NOT NULL,
    regnNo VARCHAR(50),
    address VARCHAR(500),
    pan VARCHAR(10),
    gstin VARCHAR(15),
    sac VARCHAR(10),
    logoUrl VARCHAR(500)
);
GO

-- HousingComplex Table
CREATE TABLE HousingComplex (
    id VARCHAR(36) PRIMARY KEY, -- UUID as string
    name VARCHAR(255) NOT NULL,
    realEstateCompanyId VARCHAR(36) NOT NULL,
    address VARCHAR(500) NOT NULL,
    state VARCHAR(100),
    stateCode VARCHAR(10),
    FOREIGN KEY (realEstateCompanyId) REFERENCES RealEstateCompany(id)
);
GO

-- Building Table
CREATE TABLE Building (
    id VARCHAR(36) PRIMARY KEY, -- UUID as string
    name VARCHAR(255) NOT NULL,
    housingComplexId VARCHAR(36) NOT NULL,
    type VARCHAR(50), -- e.g., 'Flats', 'Bungalow'
    FOREIGN KEY (housingComplexId) REFERENCES HousingComplex(id)
);
GO

-- User Table (Using brackets for reserved keyword 'User')
CREATE TABLE [User] (
    id VARCHAR(36) PRIMARY KEY, -- UUID as string
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL, -- Store hashed password
    role VARCHAR(20) NOT NULL CHECK (role IN ('ADMIN', 'STAFF', 'RESIDENT')),
    status VARCHAR(20) NOT NULL CHECK (status IN ('ACTIVE', 'INACTIVE'))
);
GO

-- Unit Table
CREATE TABLE Unit (
    id VARCHAR(36) PRIMARY KEY, -- UUID as string
    number VARCHAR(50) NOT NULL, -- e.g., "101", "A-205"
    buildingId VARCHAR(36) NOT NULL,
    areaSqFt DECIMAL(10, 2),
    -- Removed ownerUserId, use UnitResident table instead
    FOREIGN KEY (buildingId) REFERENCES Building(id)
);
GO

-- UnitResident Table (Junction table for Many-to-Many Unit <-> User)
CREATE TABLE UnitResident (
    id VARCHAR(36) PRIMARY KEY, -- UUID as string
    unitId VARCHAR(36) NOT NULL,
    userId VARCHAR(36) NOT NULL,
    relationshipType VARCHAR(20) CHECK (relationshipType IN ('OWNER', 'TENANT', 'FAMILY_MEMBER', 'RESIDENT')),
    FOREIGN KEY (unitId) REFERENCES Unit(id),
    FOREIGN KEY (userId) REFERENCES [User](id),
    UNIQUE (unitId, userId) -- Ensure a user isn't linked to the same unit multiple times
);
GO

-- Meter Table
CREATE TABLE Meter (
    id VARCHAR(50) PRIMARY KEY, -- Meter serial number or unique ID
    type VARCHAR(20) NOT NULL CHECK (type IN ('UNIT', 'BUILDING_COMMON', 'COMPLEX_COMMON')),
    locationDescription VARCHAR(255) NOT NULL,
    lastReading DECIMAL(15, 2),
    lastReadingDate DATETIME2,
    lastReadingYear INT,
    lastReadingMonth INT,
    unitId VARCHAR(36), -- If type is 'UNIT'
    buildingId VARCHAR(36), -- If type is 'BUILDING_COMMON' OR denormalized
    complexId VARCHAR(36), -- If type is 'COMPLEX_COMMON' OR denormalized
    FOREIGN KEY (unitId) REFERENCES Unit(id),
    FOREIGN KEY (buildingId) REFERENCES Building(id),
    FOREIGN KEY (complexId) REFERENCES HousingComplex(id),
    -- Add constraint to ensure only one of unitId, buildingId, complexId is set based on type? (Requires trigger or check constraint logic)
);
GO

-- MeterReading Table
CREATE TABLE MeterReading (
    id VARCHAR(36) PRIMARY KEY, -- UUID as string
    meterId VARCHAR(50) NOT NULL, -- Matches Meter.id type
    readingValue DECIMAL(15, 2) NOT NULL,
    readingDate DATETIME2 NOT NULL,
    readingYear INT NOT NULL, -- Add year column
    readingMonth INT NOT NULL, -- Add month column
    enteredByUserId VARCHAR(36) NOT NULL,
    notes VARCHAR(500),
    flagged BIT DEFAULT 0, -- Use BIT for boolean
    FOREIGN KEY (meterId) REFERENCES Meter(id),
    FOREIGN KEY (enteredByUserId) REFERENCES [User](id)
);
GO

-- BillItemConfig Table
CREATE TABLE BillItemConfig (
    id VARCHAR(36) PRIMARY KEY,
    description VARCHAR(255) NOT NULL,
    housingComplexId VARCHAR(36), -- Nullable for global configs
    buildingType VARCHAR(50), -- Nullable
    rate DECIMAL(19, 4) NOT NULL, -- Higher precision for rates
    rateUnit VARCHAR(20) NOT NULL,
    calculationBasis VARCHAR(20) NOT NULL CHECK (calculationBasis IN ('AREA', 'FIXED_AMOUNT', 'USAGE', 'OTHER')),
    isTaxable BIT NOT NULL DEFAULT 1,
    validFrom DATE NOT NULL,
    validUntil DATE, -- Null if active indefinitely
    displayOrder INT,
    sacCode VARCHAR(10),
    FOREIGN KEY (housingComplexId) REFERENCES HousingComplex(id)
);
GO


-- Bill Table
CREATE TABLE Bill (
    id VARCHAR(36) PRIMARY KEY, -- UUID as string
    unitId VARCHAR(36) NOT NULL,
    billNumber VARCHAR(50) NOT NULL UNIQUE,
    billDate DATE NOT NULL,
    billMonth INT NOT NULL, -- Month number (1-12)
    billYear INT NOT NULL, -- Year (e.g., 2024)
    dueDate DATE NOT NULL,
    billPeriodStart DATE NOT NULL,
    billPeriodEnd DATE NOT NULL,
    previousDues DECIMAL(15, 2) DEFAULT 0.00,
    credits DECIMAL(15, 2) DEFAULT 0.00,
    balanceCarriedForward DECIMAL(15, 2) DEFAULT 0.00,
    delayedPaymentCharges DECIMAL(15, 2) DEFAULT 0.00,
    currentCharges DECIMAL(15, 2) DEFAULT 0.00,
    amountDue DECIMAL(15, 2) DEFAULT 0.00,
    amountDueInWords VARCHAR(500),
    taxableAmountTotal DECIMAL(15, 2) DEFAULT 0.00,
    nonTaxableAmountTotal DECIMAL(15, 2) DEFAULT 0.00,
    cgstRate DECIMAL(5, 2),
    sgstRate DECIMAL(5, 2),
    igstRate DECIMAL(5, 2),
    cgstAmount DECIMAL(15, 2) DEFAULT 0.00,
    sgstAmount DECIMAL(15, 2) DEFAULT 0.00,
    igstAmount DECIMAL(15, 2) DEFAULT 0.00,
    totalGstAmount DECIMAL(15, 2) DEFAULT 0.00,
    status VARCHAR(20) NOT NULL CHECK (status IN ('DRAFT', 'GENERATED', 'SENT', 'PAID', 'PARTIALLY_PAID', 'OVERDUE', 'CANCELLED')),
    paymentDate DATETIME2,
    usageKwh DECIMAL(15, 2),
    billingRatePerKwh DECIMAL(19, 4),
    startReadingId VARCHAR(36),
    endReadingId VARCHAR(36),
    generatedAt DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (unitId) REFERENCES Unit(id),
    FOREIGN KEY (startReadingId) REFERENCES MeterReading(id),
    FOREIGN KEY (endReadingId) REFERENCES MeterReading(id)
);
GO

-- BillDetailsLineItem Table
CREATE TABLE BillDetailsLineItem (
    id VARCHAR(36) PRIMARY KEY, -- UUID as string
    billId VARCHAR(36) NOT NULL,
    billItemConfigId VARCHAR(36),
    description VARCHAR(255) NOT NULL,
    rate DECIMAL(19, 4),
    rateUnit VARCHAR(20),
    quantity DECIMAL(15, 2),
    calculationBasis VARCHAR(20) NOT NULL CHECK (calculationBasis IN ('AREA', 'FIXED_AMOUNT', 'USAGE', 'OTHER')),
    isTaxable BIT NOT NULL,
    taxableAmount DECIMAL(15, 2) DEFAULT 0.00,
    nonTaxableAmount DECIMAL(15, 2) DEFAULT 0.00,
    total DECIMAL(15, 2) DEFAULT 0.00,
    displayOrder INT,
    sacCode VARCHAR(10),
    FOREIGN KEY (billId) REFERENCES Bill(id),
    FOREIGN KEY (billItemConfigId) REFERENCES BillItemConfig(id)
);
GO

-- Payment Table
CREATE TABLE Payment (
    id VARCHAR(36) PRIMARY KEY, -- UUID as string
    billId VARCHAR(36) NOT NULL,
    userId VARCHAR(36) NOT NULL, -- Resident who made the payment
    amountPaid DECIMAL(15, 2) NOT NULL,
    paymentDate DATETIME2 NOT NULL,
    paymentMode VARCHAR(50),
    transactionId VARCHAR(100),
    notes VARCHAR(500),
    receivedByUserId VARCHAR(36), -- Staff who recorded offline payment
    createdAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    FOREIGN KEY (billId) REFERENCES Bill(id),
    FOREIGN KEY (userId) REFERENCES [User](id),
    FOREIGN KEY (receivedByUserId) REFERENCES [User](id)
);
GO

PRINT 'Database schema created successfully.';
GO

-- Sample Data Insertion (Optional) --
-- Add INSERT statements here if needed
-- GO
