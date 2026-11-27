-- Database Schema for MeterMaestro

-- Table for Real Estate Companies
CREATE TABLE companies (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    regn_no VARCHAR(255),        -- Registration number
    address TEXT,                -- Registered office address
    pan VARCHAR(50),             -- PAN number
    gstin VARCHAR(50),           -- GST Identification Number
    sac VARCHAR(50),             -- Service Accounting Code
    logo_url VARCHAR(255)        -- URL for the company logo
);

-- Table for Housing Complexes
CREATE TABLE complexes (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    company_id VARCHAR(255) NOT NULL, -- Foreign key to companies table
    address TEXT NOT NULL,
    state VARCHAR(100),          -- e.g., Jharkhand
    state_code VARCHAR(10),      -- e.g., 20
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE RESTRICT -- Prevent deleting company if complexes exist
);

-- Table for Buildings within Complexes
CREATE TABLE buildings (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,      -- e.g., "Block A", "Tower West", "BX/12 Daisy"
    complex_id VARCHAR(255) NOT NULL, -- Foreign key to complexes table
    type VARCHAR(50),                -- Type of building structure (e.g., 'Flats', 'Bungalow', 'Duplex', 'Villa')
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (complex_id) REFERENCES complexes(id) ON DELETE CASCADE -- If complex is deleted, delete buildings
);

-- Table for User Accounts (Login, Roles)
CREATE TABLE users (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL, -- Store hashed passwords, never plain text
    role VARCHAR(50) NOT NULL CHECK (role IN ('admin', 'staff', 'user')), -- admin, staff, user (resident)
    status VARCHAR(50) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Table for Units (Apartments/Wings) within Buildings
CREATE TABLE units (
    id VARCHAR(255) PRIMARY KEY,
    unit_number VARCHAR(100) NOT NULL, -- e.g., "101", "A-205", "Wing C"
    building_id VARCHAR(255) NOT NULL, -- Foreign key to buildings table
    owner_user_id VARCHAR(255),         -- Foreign key to users table (the resident/owner) nullable if vacant
    area_sq_ft DECIMAL(10, 2),         -- Area in square feet (e.g., 1340.00)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (building_id) REFERENCES buildings(id) ON DELETE CASCADE, -- If building is deleted, delete units
    FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE SET NULL -- If owner user deleted, set unit owner to NULL
);

-- Table for Meters
CREATE TABLE meters (
    id VARCHAR(255) PRIMARY KEY,         -- Unique meter identifier (e.g., serial number)
    type VARCHAR(50) NOT NULL CHECK (type IN ('unit', 'building_common', 'complex_common')),
    owner_id VARCHAR(255) NOT NULL,     -- ID of the Unit, Building, or Complex this meter belongs to
    location_description VARCHAR(255), -- e.g., "Apt 101", "Block A - Staircase"
    building_id VARCHAR(255),         -- Denormalized/derived: Building ID (useful for filtering)
    complex_id VARCHAR(255),          -- Denormalized/derived: Complex ID (useful for filtering)
    last_reading DECIMAL(12, 2),      -- Store readings with decimals if needed
    last_reading_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    -- Consider adding foreign key constraints on owner_id based on type if DB supports it,
    -- or handle logic in application layer.
    -- FOREIGN KEY (building_id) REFERENCES buildings(id) ON DELETE SET NULL,
    -- FOREIGN KEY (complex_id) REFERENCES complexes(id) ON DELETE SET NULL
);

-- Table for Meter Readings
CREATE TABLE meter_readings (
    id VARCHAR(255) PRIMARY KEY,
    meter_id VARCHAR(255) NOT NULL,          -- Foreign key to meters table
    reading_value DECIMAL(12, 2) NOT NULL,   -- Store readings with decimals if needed
    reading_date TIMESTAMP NOT NULL,
    entered_by_user_id VARCHAR(255) NOT NULL, -- Foreign key to users table (staff/admin who entered)
    notes TEXT,
    flagged BOOLEAN DEFAULT FALSE,           -- Indicates potential issue (e.g., lower than previous)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (meter_id) REFERENCES meters(id) ON DELETE CASCADE, -- If meter is deleted, delete readings
    FOREIGN KEY (entered_by_user_id) REFERENCES users(id) ON DELETE RESTRICT -- Prevent deleting user if they entered readings
);

-- Table for Bills
CREATE TABLE bills (
    id VARCHAR(255) PRIMARY KEY,               -- Unique bill identifier
    unit_id VARCHAR(255) NOT NULL,             -- Foreign key to units table
    user_id VARCHAR(255),                      -- Foreign key to users table (the resident billed)
    bill_number VARCHAR(100) UNIQUE NOT NULL,  -- Unique bill number (e.g., ARG/24-25/1634)
    bill_date DATE NOT NULL,                   -- Date the bill was generated
    bill_month VARCHAR(20) NOT NULL,           -- e.g., Feb 2025
    due_date DATE NOT NULL,
    bill_period_start DATE,                    -- Start date of the billing period
    bill_period_end DATE,                      -- End date of the billing period
    previous_dues DECIMAL(12, 2) DEFAULT 0.00,
    credits DECIMAL(12, 2) DEFAULT 0.00,
    balance_carried_forward DECIMAL(12, 2) DEFAULT 0.00,
    delayed_payment_charges DECIMAL(12, 2) DEFAULT 0.00,
    current_charges DECIMAL(12, 2) NOT NULL,
    amount_due DECIMAL(12, 2) NOT NULL,
    amount_due_in_words TEXT,
    taxable_amount_total DECIMAL(12, 2) DEFAULT 0.00,
    non_taxable_amount_total DECIMAL(12, 2) DEFAULT 0.00,
    cgst_amount DECIMAL(12, 2) DEFAULT 0.00,
    sgst_amount DECIMAL(12, 2) DEFAULT 0.00,
    total_gst_amount DECIMAL(12, 2) DEFAULT 0.00,
    status VARCHAR(50) NOT NULL DEFAULT 'Draft' CHECK (status IN ('Paid', 'Due', 'Overdue', 'Draft')),
    payment_date DATE,
    -- Optional traceability fields from calculation
    start_reading_id VARCHAR(255),
    end_reading_id VARCHAR(255),
    usage_kwh DECIMAL(10, 2),
    billing_rate_per_kwh DECIMAL(10, 4),
    gst_rate DECIMAL(5, 2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE RESTRICT, -- Prevent deleting unit if bills exist
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL, -- If user is deleted, keep bill but remove user link
    FOREIGN KEY (start_reading_id) REFERENCES meter_readings(id) ON DELETE SET NULL,
    FOREIGN KEY (end_reading_id) REFERENCES meter_readings(id) ON DELETE SET NULL
);

-- Table for Bill Line Items
CREATE TABLE bill_line_items (
    id VARCHAR(255) PRIMARY KEY,
    bill_id VARCHAR(255) NOT NULL,        -- Foreign key to bills table
    description VARCHAR(255) NOT NULL,
    rate DECIMAL(10, 4),                 -- Rate per unit (e.g., per sq.ft.) - Nullable
    unit VARCHAR(50),                    -- e.g., sq.ft., kWh, fixed
    taxable_amount DECIMAL(12, 2) DEFAULT 0.00,
    non_taxable_amount DECIMAL(12, 2) DEFAULT 0.00,
    total DECIMAL(12, 2) NOT NULL,
    FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE -- If bill is deleted, delete items
);

-- Table for Account Summary (potentially snapshot per bill)
CREATE TABLE bill_account_summaries (
    id VARCHAR(255) PRIMARY KEY,
    bill_id VARCHAR(255) NOT NULL,       -- Foreign key to the specific bill this summary belongs to
    summary_month VARCHAR(20) NOT NULL,   -- e.g., "Jan", "Dec" (relative to the bill date)
    amount_due DECIMAL(12, 2) NOT NULL,
    amount_paid DECIMAL(12, 2) NOT NULL,
    FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE -- If bill is deleted, delete summary
);


-- Table for Application Settings (simple key-value store)
CREATE TABLE settings (
    setting_key VARCHAR(255) PRIMARY KEY,
    setting_value TEXT,
    description TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX idx_complexes_company_id ON complexes(company_id);
CREATE INDEX idx_buildings_complex_id ON buildings(complex_id);
CREATE INDEX idx_units_building_id ON units(building_id);
CREATE INDEX idx_units_owner_user_id ON units(owner_user_id);
CREATE INDEX idx_meters_owner_id ON meters(owner_id);
CREATE INDEX idx_meters_building_id ON meters(building_id);
CREATE INDEX idx_meters_complex_id ON meters(complex_id);
CREATE INDEX idx_meter_readings_meter_id ON meter_readings(meter_id);
CREATE INDEX idx_meter_readings_reading_date ON meter_readings(reading_date);
CREATE INDEX idx_bills_unit_id ON bills(unit_id);
CREATE INDEX idx_bills_user_id ON bills(user_id);
CREATE INDEX idx_bills_bill_date ON bills(bill_date);
CREATE INDEX idx_bills_due_date ON bills(due_date);
CREATE INDEX idx_bill_line_items_bill_id ON bill_line_items(bill_id);
CREATE INDEX idx_bill_account_summaries_bill_id ON bill_account_summaries(bill_id);

-- Example: Insert default billing settings (if using this table)
-- INSERT INTO settings (setting_key, setting_value, description) VALUES
-- ('billingRatePerKwh', '0.15', 'Cost per kilowatt-hour'),
-- ('lateFeePercentage', '5', 'Percentage penalty for late payments'),
-- ('billingCycleDay', '25', 'Day of the month for bill generation (1-28)'),
-- ('autoBillGeneration', 'true', 'Enable automatic bill generation'),
-- ('paymentGatewayEnabled', 'false', 'Enable online payments'),
-- ('gstRate', '18.0', 'GST Rate (%)'),
-- ('capitalMaintenanceRatePerSqFt', '0.16', 'Capital Maintenance Rate (per sqft)'),
-- ('fixedMaintenanceRatePerSqFt', '2.11', 'Fixed Maintenance Rate (per sqft)'),
-- ('liftMaintenanceRatePerSqFt', '0.05', 'Lift Maintenance Rate (per sqft)'),
-- ('repairPaintingRatePerSqFt', '2.39', 'Repair & Painting Rate (per sqft)'),
-- ('reimbursementElectRatePerSqFt', '0.36', 'Reimbursement of Electricity Rate (per sqft)'),
-- ('reimbursementFuelRatePerSqFt', '0.09', 'Reimbursement of Fuel/Mobil Rate (per sqft)');

```