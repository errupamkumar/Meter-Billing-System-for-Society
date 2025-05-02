-- RealEstateCompany Table
CREATE TABLE RealEstateCompany (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255),
    regnNo VARCHAR(255),
    address VARCHAR(255),
    pan VARCHAR(255),
    gstin VARCHAR(255),
    sac VARCHAR(255),
    logoUrl VARCHAR(255)
);

-- HousingComplex Table
CREATE TABLE HousingComplex (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255),
    realEstateCompanyId VARCHAR(255),
    address VARCHAR(255),
    state VARCHAR(255),
    stateCode VARCHAR(255),
    FOREIGN KEY (realEstateCompanyId) REFERENCES RealEstateCompany(id)
);

-- Building Table
CREATE TABLE Building (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255),
    housingComplexId VARCHAR(255),
    type VARCHAR(255), -- e.g., Bungalow, Flats, Duplex
    FOREIGN KEY (housingComplexId) REFERENCES HousingComplex(id)
);

-- Unit Table (Wing within a Building)
CREATE TABLE Unit (
    id VARCHAR(255) PRIMARY KEY,
    number VARCHAR(255), -- e.g., "101", "A-205", "Wing C"
    buildingId VARCHAR(255),
    areaSqFt DECIMAL(10, 2), -- Area for calculations
    -- ownerUserId removed - Handled by UnitResident table now
    FOREIGN KEY (buildingId) REFERENCES Building(id)
);

-- User Table (Represents individual people, including residents, staff, admins)
CREATE TABLE User (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255),
    email VARCHAR(255) UNIQUE, -- Ensure email is unique for login
    role VARCHAR(50), -- e.g., 'admin', 'staff', 'resident'
    status VARCHAR(50), -- e.g., 'active', 'inactive'
    passwordHash VARCHAR(255) -- Store hashed passwords, never plaintext
);

-- UnitResident Table (Associates Users with Units - Many-to-Many)
CREATE TABLE UnitResident (
    unitId VARCHAR(255),
    userId VARCHAR(255),
    relationshipType VARCHAR(50) DEFAULT 'resident', -- Optional: e.g., 'owner', 'tenant', 'family_member'
    PRIMARY KEY (unitId, userId), -- Composite key ensures unique user-unit association
    FOREIGN KEY (unitId) REFERENCES Unit(id) ON DELETE CASCADE,
    FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE
);


-- Meter Table
CREATE TABLE Meter (
    id VARCHAR(255) PRIMARY KEY, -- Typically the Serial Number
    type VARCHAR(50), -- 'unit', 'building_common', 'complex_common'
    ownerId VARCHAR(255), -- ID of the Unit, Building, or Complex it serves
    locationDescription VARCHAR(255),
    lastReading DECIMAL(10, 2),
    lastReadingDate DATETIME,
    buildingId VARCHAR(255), -- Denormalized for easier filtering/lookup
    complexId VARCHAR(255), -- Denormalized for easier filtering/lookup
    FOREIGN KEY (buildingId) REFERENCES Building(id) ON DELETE SET NULL,
    FOREIGN KEY (complexId) REFERENCES HousingComplex(id) ON DELETE SET NULL
    -- Consider adding constraints based on 'type' and 'ownerId' if needed
);

-- MeterReading Table
CREATE TABLE MeterReading (
    id VARCHAR(255) PRIMARY KEY,
    meterId VARCHAR(255),
    readingValue DECIMAL(10, 2),
    readingDate DATETIME,
    enteredByUserId VARCHAR(255), -- Reference to the User (staff) who entered it
    notes TEXT,
    flagged BOOLEAN DEFAULT false,
    FOREIGN KEY (meterId) REFERENCES Meter(id) ON DELETE CASCADE,
    FOREIGN KEY (enteredByUserId) REFERENCES User(id) ON DELETE SET NULL
);

-- Bill Table
CREATE TABLE Bill (
    id VARCHAR(255) PRIMARY KEY,
    unitId VARCHAR(255),
    -- userId removed (bill is for the unit, residents are linked via UnitResident)
    billNumber VARCHAR(255) UNIQUE,
    billDate DATETIME,
    billMonth VARCHAR(20), -- e.g., "Aug 2024"
    dueDate DATETIME,
    billPeriodStart DATETIME,
    billPeriodEnd DATETIME,
    previousDues DECIMAL(10, 2),
    credits DECIMAL(10, 2),
    balanceCarriedForward DECIMAL(10, 2),
    delayedPaymentCharges DECIMAL(10, 2),
    currentCharges DECIMAL(10, 2),
    amountDue DECIMAL(10, 2),
    amountDueInWords VARCHAR(255),
    taxableAmountTotal DECIMAL(10, 2),
    nonTaxableAmountTotal DECIMAL(10, 2),
    cgstAmount DECIMAL(10, 2),
    sgstAmount DECIMAL(10, 2),
    totalGstAmount DECIMAL(10, 2),
    status VARCHAR(50), -- 'Draft', 'Due', 'Paid', 'Overdue', 'Cancelled'
    usageKwh DECIMAL(10, 2),
    billingRatePerKwh DECIMAL(10, 4), -- Increased precision for rate
    gstRate DECIMAL(5, 2), -- Store GST Rate used for this bill
    readingStartDateUsed DATETIME,
    readingEndDateUsed DATETIME,
    startReadingId VARCHAR(255), -- Reference to the MeterReading used
    endReadingId VARCHAR(255),   -- Reference to the MeterReading used
    startReadingValue DECIMAL(10, 2),
    endReadingValue DECIMAL(10, 2),
    FOREIGN KEY (unitId) REFERENCES Unit(id) ON DELETE CASCADE,
    FOREIGN KEY (startReadingId) REFERENCES MeterReading(id) ON DELETE SET NULL,
    FOREIGN KEY (endReadingId) REFERENCES MeterReading(id) ON DELETE SET NULL
);

-- BillDetailsLineItem Table
CREATE TABLE BillDetailsLineItem (
    id VARCHAR(255) PRIMARY KEY,
    billId VARCHAR(255),
    description VARCHAR(255),
    rate DECIMAL(10, 4), -- Increased precision for rate
    unit VARCHAR(50), -- e.g., 'sq.ft.', 'kWh', 'fixed'
    quantity DECIMAL(10, 2), -- e.g., areaSqFt, usageKwh, 1 (for fixed)
    taxableAmount DECIMAL(10, 2),
    nonTaxableAmount DECIMAL(10, 2),
    total DECIMAL(10, 2), -- Calculated: (non)taxableAmount
    FOREIGN KEY (billId) REFERENCES Bill(id) ON DELETE CASCADE
);

-- Payment Table (Optional: Basic structure for tracking payments)
CREATE TABLE Payment (
    id VARCHAR(255) PRIMARY KEY,
    billId VARCHAR(255),
    userId VARCHAR(255), -- User who made the payment
    paymentDate DATETIME,
    amount DECIMAL(10, 2),
    paymentMethod VARCHAR(50), -- 'Credit Card', 'Bank Transfer', 'Cash'
    transactionId VARCHAR(255) UNIQUE, -- From payment gateway or manual entry
    status VARCHAR(50), -- 'Completed', 'Pending', 'Failed'
    notes TEXT,
    FOREIGN KEY (billId) REFERENCES Bill(id) ON DELETE SET NULL,
    FOREIGN KEY (userId) REFERENCES User(id) ON DELETE SET NULL
);

-- BillingConfig Table (To store billing parameters)
CREATE TABLE BillingConfig (
    id VARCHAR(50) PRIMARY KEY, -- e.g., 'current'
    billingRatePerKwh DECIMAL(10, 4),
    lateFeePercentage DECIMAL(5, 2),
    billingCycleDay INT,
    gstRate DECIMAL(5, 2),
    capitalMaintenanceRatePerSqFt DECIMAL(10, 4),
    fixedMaintenanceRatePerSqFt DECIMAL(10, 4),
    liftMaintenanceRatePerSqFt DECIMAL(10, 4),
    repairPaintingRatePerSqFt DECIMAL(10, 4),
    reimbursementElectRatePerSqFt DECIMAL(10, 4),
    reimbursementFuelRatePerSqFt DECIMAL(10, 4),
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);
