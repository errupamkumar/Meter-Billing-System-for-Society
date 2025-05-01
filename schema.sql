-- Database Schema for MeterMaestro Application

-- Represents the Real Estate Companies managing complexes
CREATE TABLE real_estate_companies (
    id VARCHAR(255) PRIMARY KEY, -- Consider using UUID or SERIAL for auto-increment
    name VARCHAR(255) NOT NULL,
    regn_no VARCHAR(100) UNIQUE,
    address TEXT,
    pan VARCHAR(20) UNIQUE,
    gstin VARCHAR(15) UNIQUE,
    sac VARCHAR(10),
    logo_url VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Represents Housing Complexes managed by Real Estate Companies
CREATE TABLE housing_complexes (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    real_estate_company_id VARCHAR(255) NOT NULL REFERENCES real_estate_companies(id) ON DELETE RESTRICT,
    address TEXT NOT NULL,
    state VARCHAR(100),
    state_code VARCHAR(10),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Represents Buildings within a Housing Complex
CREATE TABLE buildings (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255) NOT NULL, -- e.g., 'Block A', 'BX/12 Daisy'
    housing_complex_id VARCHAR(255) NOT NULL REFERENCES housing_complexes(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Represents User Accounts (for login, roles)
CREATE TABLE users (
    id VARCHAR(255) PRIMARY KEY, -- Can be UUID or derived from auth provider
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL, -- Store hashed passwords only
    role VARCHAR(10) NOT NULL CHECK (role IN ('admin', 'staff', 'user')), -- 'user' typically means resident
    status VARCHAR(10) NOT NULL CHECK (status IN ('active', 'inactive')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Represents Units (Apartments) within Buildings
CREATE TABLE units (
    id VARCHAR(255) PRIMARY KEY,
    unit_number VARCHAR(50) NOT NULL, -- e.g., '101', 'A-205'
    building_id VARCHAR(255) NOT NULL REFERENCES buildings(id) ON DELETE CASCADE,
    owner_user_id VARCHAR(255) REFERENCES users(id) ON DELETE SET NULL, -- Link to the resident/owner user
    area_sqft NUMERIC(10, 2), -- Area in square feet
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(building_id, unit_number) -- Ensure unit numbers are unique within a building
);

-- Represents Electric Meters
CREATE TABLE meters (
    id VARCHAR(255) PRIMARY KEY, -- Meter Serial Number
    meter_type VARCHAR(20) NOT NULL CHECK (meter_type IN ('unit', 'building_common', 'complex_common')),
    -- Option 1: Separate FKs for owner (clearer relational model)
    unit_id VARCHAR(255) REFERENCES units(id) ON DELETE CASCADE,
    building_common_id VARCHAR(255) REFERENCES buildings(id) ON DELETE CASCADE, -- For building common areas
    complex_common_id VARCHAR(255) REFERENCES housing_complexes(id) ON DELETE CASCADE, -- For complex common areas
    -- Constraint to ensure only one owner type is set based on meter_type
    CONSTRAINT chk_meter_owner CHECK (
        (meter_type = 'unit' AND unit_id IS NOT NULL AND building_common_id IS NULL AND complex_common_id IS NULL) OR
        (meter_type = 'building_common' AND unit_id IS NULL AND building_common_id IS NOT NULL AND complex_common_id IS NULL) OR
        (meter_type = 'complex_common' AND unit_id IS NULL AND building_common_id IS NULL AND complex_common_id IS NOT NULL)
    ),
    location_description VARCHAR(255) NOT NULL, -- e.g., "Apt 101", "Block A - Staircase"
    -- Denormalized fields for easier querying/filtering, update if owner changes
    building_id VARCHAR(255) REFERENCES buildings(id) ON DELETE SET NULL, -- Building the meter is physically in/associated with
    complex_id VARCHAR(255) REFERENCES housing_complexes(id) ON DELETE SET NULL, -- Complex the meter is associated with
    last_reading NUMERIC(12, 2),
    last_reading_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
-- Ensure unit meters are unique per unit
CREATE UNIQUE INDEX idx_unique_unit_meter ON meters (unit_id) WHERE meter_type = 'unit';

-- Represents individual Meter Readings
CREATE TABLE meter_readings (
    id VARCHAR(255) PRIMARY KEY, -- Consider using UUID or SERIAL
    meter_id VARCHAR(255) NOT NULL REFERENCES meters(id) ON DELETE CASCADE,
    reading_value NUMERIC(12, 2) NOT NULL CHECK (reading_value >= 0),
    reading_date TIMESTAMP WITH TIME ZONE NOT NULL,
    entered_by_user_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    notes TEXT,
    flagged BOOLEAN DEFAULT FALSE, -- True if reading is potentially problematic (e.g., lower than previous)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Represents Billing Configuration (assuming one active config set via UI)
CREATE TABLE billing_config (
    id INT PRIMARY KEY DEFAULT 1, -- Singleton row
    billing_rate_per_kwh NUMERIC(10, 4) NOT NULL DEFAULT 0,
    late_fee_percentage NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (late_fee_percentage >= 0 AND late_fee_percentage <= 100),
    billing_cycle_day INT NOT NULL DEFAULT 1 CHECK (billing_cycle_day >= 1 AND billing_cycle_day <= 28),
    gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (gst_rate >= 0 AND gst_rate <= 100),
    capital_maintenance_rate_per_sqft NUMERIC(10, 4),
    fixed_maintenance_rate_per_sqft NUMERIC(10, 4),
    lift_maintenance_rate_per_sqft NUMERIC(10, 4),
    repair_painting_rate_per_sqft NUMERIC(10, 4),
    reimbursement_elect_rate_per_sqft NUMERIC(10, 4),
    reimbursement_fuel_rate_per_sqft NUMERIC(10, 4),
    auto_bill_generation BOOLEAN DEFAULT FALSE,
    send_bill_notifications BOOLEAN DEFAULT TRUE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT enforce_single_row CHECK (id = 1)
);
-- Initialize the single config row if it doesn't exist
INSERT INTO billing_config (id) VALUES (1) ON CONFLICT (id) DO NOTHING;


-- Represents generated Bills
CREATE TABLE bills (
    id VARCHAR(255) PRIMARY KEY, -- Consider using UUID or SERIAL
    unit_id VARCHAR(255) NOT NULL REFERENCES units(id) ON DELETE RESTRICT, -- Don't delete bill if unit is deleted, maybe archive unit instead
    user_id VARCHAR(255) REFERENCES users(id) ON DELETE SET NULL, -- Resident at the time of billing
    bill_number VARCHAR(100) NOT NULL UNIQUE,
    bill_date DATE NOT NULL,
    bill_month VARCHAR(20) NOT NULL, -- e.g., 'Feb 2025'
    due_date DATE NOT NULL,
    bill_period_start DATE NOT NULL,
    bill_period_end DATE NOT NULL,
    previous_dues NUMERIC(12, 2) DEFAULT 0,
    credits NUMERIC(12, 2) DEFAULT 0,
    balance_carried_forward NUMERIC(12, 2) GENERATED ALWAYS AS (previous_dues - credits) STORED, -- Calculated
    delayed_payment_charges NUMERIC(12, 2) DEFAULT 0,
    current_charges NUMERIC(12, 2) NOT NULL, -- Taxable Amount + GST
    amount_due NUMERIC(12, 2) GENERATED ALWAYS AS (previous_dues - credits + delayed_payment_charges + current_charges) STORED, -- Calculated
    amount_due_in_words TEXT,
    taxable_amount_total NUMERIC(12, 2) NOT NULL,
    non_taxable_amount_total NUMERIC(12, 2) DEFAULT 0,
    cgst_amount NUMERIC(12, 2) NOT NULL,
    sgst_amount NUMERIC(12, 2) NOT NULL,
    total_gst_amount NUMERIC(12, 2) GENERATED ALWAYS AS (cgst_amount + sgst_amount) STORED, -- Calculated
    status VARCHAR(10) NOT NULL CHECK (status IN ('Paid', 'Due', 'Overdue', 'Draft')),
    payment_date DATE,
    start_reading_id VARCHAR(255) REFERENCES meter_readings(id),
    end_reading_id VARCHAR(255) REFERENCES meter_readings(id),
    start_reading_value NUMERIC(12, 2),
    end_reading_value NUMERIC(12, 2),
    usage_kwh NUMERIC(12, 2), -- Optional, for info
    billing_rate_per_kwh NUMERIC(10, 4), -- Rate used for this bill (if applicable)
    gst_rate NUMERIC(5, 2), -- GST rate used for this bill
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Represents the detailed line items for each Bill
CREATE TABLE bill_details_line_items (
    id VARCHAR(255) PRIMARY KEY, -- Consider using UUID or SERIAL
    bill_id VARCHAR(255) NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
    description VARCHAR(255) NOT NULL,
    rate NUMERIC(10, 4),
    unit VARCHAR(20), -- e.g., 'kWh', 'sq.ft.'
    taxable_amount NUMERIC(12, 2) NOT NULL,
    non_taxable_amount NUMERIC(12, 2) DEFAULT 0,
    total NUMERIC(12, 2) GENERATED ALWAYS AS (taxable_amount + non_taxable_amount) STORED -- Calculated
);

-- Represents the account summary snapshot included in each Bill
CREATE TABLE bill_account_summary (
    id VARCHAR(255) PRIMARY KEY, -- Consider using UUID or SERIAL
    bill_id VARCHAR(255) NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
    summary_month VARCHAR(20) NOT NULL, -- e.g., 'Jan 2025'
    amount_due NUMERIC(12, 2) NOT NULL,
    amount_paid NUMERIC(12, 2) NOT NULL,
    display_order INT NOT NULL -- To maintain the order shown on the bill
);


-- --- Indexes for Performance ---
CREATE INDEX idx_buildings_complex_id ON buildings(housing_complex_id);
CREATE INDEX idx_units_building_id ON units(building_id);
CREATE INDEX idx_units_owner_user_id ON units(owner_user_id);
CREATE INDEX idx_meters_unit_id ON meters(unit_id);
CREATE INDEX idx_meters_building_common_id ON meters(building_common_id);
CREATE INDEX idx_meters_complex_common_id ON meters(complex_common_id);
CREATE INDEX idx_meter_readings_meter_id ON meter_readings(meter_id);
CREATE INDEX idx_meter_readings_reading_date ON meter_readings(reading_date);
CREATE INDEX idx_bills_unit_id ON bills(unit_id);
CREATE INDEX idx_bills_user_id ON bills(user_id);
CREATE INDEX idx_bills_bill_date ON bills(bill_date);
CREATE INDEX idx_bill_details_bill_id ON bill_details_line_items(bill_id);
CREATE INDEX idx_bill_account_summary_bill_id ON bill_account_summary(bill_id);

-- --- Functions/Triggers (Optional, example for updated_at) ---
CREATE OR REPLACE FUNCTION trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply the trigger to tables that have an updated_at column
DO $$
DECLARE
    t text;
BEGIN
    FOR t IN
        SELECT table_name FROM information_schema.columns
        WHERE table_schema = 'public' AND column_name = 'updated_at'
    LOOP
        EXECUTE format('CREATE TRIGGER set_timestamp
                        BEFORE UPDATE ON %I
                        FOR EACH ROW
                        EXECUTE FUNCTION trigger_set_timestamp();', t);
    END LOOP;
END;
$$ LANGUAGE plpgsql;
