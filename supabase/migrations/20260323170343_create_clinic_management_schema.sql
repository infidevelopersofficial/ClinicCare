/*
  # Clinic Management System Schema

  ## Overview
  Complete database schema for a multi-tenant clinic management SaaS application
  enabling doctors to manage patients, appointments, visits, and prescriptions.

  ## New Tables

  ### 1. `profiles`
  Doctor/clinic profile information extending auth.users
  - `id` (uuid, FK to auth.users) - User ID
  - `full_name` (text) - Doctor's full name
  - `clinic_name` (text) - Name of the clinic
  - `specialization` (text) - Medical specialization
  - `registration_number` (text) - Medical registration number
  - `phone` (text) - Contact number
  - `address` (text) - Clinic address
  - `subscription_tier` (text) - Subscription plan (free_trial, monthly, yearly)
  - `subscription_expires_at` (timestamptz) - Subscription expiry date
  - `created_at` (timestamptz) - Profile creation timestamp

  ### 2. `patients`
  Patient records for each clinic
  - `id` (uuid, PK) - Unique patient ID
  - `doctor_id` (uuid, FK to profiles) - Associated doctor
  - `patient_number` (text) - Auto-generated patient number
  - `full_name` (text) - Patient's full name
  - `date_of_birth` (date) - Date of birth
  - `age` (integer) - Current age
  - `gender` (text) - Gender (Male, Female, Other)
  - `mobile` (text) - Mobile number (India format)
  - `email` (text, optional) - Email address
  - `address` (text) - Residential address
  - `blood_group` (text) - Blood group
  - `allergies` (text) - Known allergies
  - `chronic_conditions` (text[]) - Array of chronic conditions
  - `emergency_contact` (text) - Emergency contact number
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### 3. `appointments`
  Appointment scheduling system
  - `id` (uuid, PK) - Appointment ID
  - `doctor_id` (uuid, FK to profiles) - Associated doctor
  - `patient_id` (uuid, FK to patients) - Associated patient
  - `appointment_date` (date) - Date of appointment
  - `appointment_time` (time) - Time slot
  - `status` (text) - Status (booked, completed, cancelled)
  - `notes` (text) - Appointment notes
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### 4. `visits`
  Medical visit records and history
  - `id` (uuid, PK) - Visit ID
  - `doctor_id` (uuid, FK to profiles) - Associated doctor
  - `patient_id` (uuid, FK to patients) - Associated patient
  - `appointment_id` (uuid, FK to appointments, optional) - Related appointment
  - `visit_date` (date) - Date of visit
  - `symptoms` (text) - Patient symptoms
  - `diagnosis` (text) - Diagnosis
  - `notes` (text) - Additional notes
  - `vital_signs` (jsonb) - Vital signs (BP, temp, pulse, etc.)
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### 5. `prescriptions`
  Prescription records
  - `id` (uuid, PK) - Prescription ID
  - `doctor_id` (uuid, FK to profiles) - Prescribing doctor
  - `patient_id` (uuid, FK to patients) - Patient
  - `visit_id` (uuid, FK to visits) - Associated visit
  - `prescription_date` (date) - Date of prescription
  - `notes` (text) - Additional instructions
  - `created_at` (timestamptz) - Record creation timestamp

  ### 6. `prescription_medicines`
  Medicines in each prescription
  - `id` (uuid, PK) - Medicine entry ID
  - `prescription_id` (uuid, FK to prescriptions) - Associated prescription
  - `medicine_name` (text) - Name of medicine
  - `dosage` (text) - Dosage (e.g., "500mg")
  - `frequency` (text) - Frequency (e.g., "Twice daily")
  - `duration` (text) - Duration (e.g., "7 days")
  - `instructions` (text) - Special instructions
  - `created_at` (timestamptz) - Record creation timestamp

  ### 7. `prescription_templates`
  Reusable prescription templates
  - `id` (uuid, PK) - Template ID
  - `doctor_id` (uuid, FK to profiles) - Doctor who created template
  - `template_name` (text) - Template name
  - `medicines` (jsonb) - Array of medicine objects
  - `notes` (text) - Default notes
  - `created_at` (timestamptz) - Record creation timestamp

  ### 8. `documents`
  Patient document uploads
  - `id` (uuid, PK) - Document ID
  - `doctor_id` (uuid, FK to profiles) - Associated doctor
  - `patient_id` (uuid, FK to patients) - Associated patient
  - `visit_id` (uuid, FK to visits, optional) - Related visit
  - `document_type` (text) - Type of document
  - `file_name` (text) - Original file name
  - `file_url` (text) - Storage URL
  - `uploaded_at` (timestamptz) - Upload timestamp

  ## Security
  - RLS enabled on all tables
  - Doctors can only access their own data
  - Authenticated access required for all operations
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  full_name text NOT NULL,
  clinic_name text,
  specialization text,
  registration_number text,
  phone text,
  address text,
  subscription_tier text DEFAULT 'free_trial',
  subscription_expires_at timestamptz DEFAULT (now() + interval '30 days'),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Create patients table
CREATE TABLE IF NOT EXISTS patients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  patient_number text NOT NULL,
  full_name text NOT NULL,
  date_of_birth date,
  age integer,
  gender text NOT NULL,
  mobile text NOT NULL,
  email text,
  address text,
  blood_group text,
  allergies text,
  chronic_conditions text[] DEFAULT '{}',
  emergency_contact text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(doctor_id, patient_number)
);

ALTER TABLE patients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Doctors can view own patients"
  ON patients FOR SELECT
  TO authenticated
  USING (doctor_id = auth.uid());

CREATE POLICY "Doctors can insert own patients"
  ON patients FOR INSERT
  TO authenticated
  WITH CHECK (doctor_id = auth.uid());

CREATE POLICY "Doctors can update own patients"
  ON patients FOR UPDATE
  TO authenticated
  USING (doctor_id = auth.uid())
  WITH CHECK (doctor_id = auth.uid());

CREATE POLICY "Doctors can delete own patients"
  ON patients FOR DELETE
  TO authenticated
  USING (doctor_id = auth.uid());

-- Create appointments table
CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  appointment_date date NOT NULL,
  appointment_time time NOT NULL,
  status text DEFAULT 'booked',
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Doctors can view own appointments"
  ON appointments FOR SELECT
  TO authenticated
  USING (doctor_id = auth.uid());

CREATE POLICY "Doctors can insert own appointments"
  ON appointments FOR INSERT
  TO authenticated
  WITH CHECK (doctor_id = auth.uid());

CREATE POLICY "Doctors can update own appointments"
  ON appointments FOR UPDATE
  TO authenticated
  USING (doctor_id = auth.uid())
  WITH CHECK (doctor_id = auth.uid());

CREATE POLICY "Doctors can delete own appointments"
  ON appointments FOR DELETE
  TO authenticated
  USING (doctor_id = auth.uid());

-- Create visits table
CREATE TABLE IF NOT EXISTS visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  appointment_id uuid REFERENCES appointments(id) ON DELETE SET NULL,
  visit_date date NOT NULL DEFAULT CURRENT_DATE,
  symptoms text,
  diagnosis text,
  notes text,
  vital_signs jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE visits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Doctors can view own visits"
  ON visits FOR SELECT
  TO authenticated
  USING (doctor_id = auth.uid());

CREATE POLICY "Doctors can insert own visits"
  ON visits FOR INSERT
  TO authenticated
  WITH CHECK (doctor_id = auth.uid());

CREATE POLICY "Doctors can update own visits"
  ON visits FOR UPDATE
  TO authenticated
  USING (doctor_id = auth.uid())
  WITH CHECK (doctor_id = auth.uid());

CREATE POLICY "Doctors can delete own visits"
  ON visits FOR DELETE
  TO authenticated
  USING (doctor_id = auth.uid());

-- Create prescriptions table
CREATE TABLE IF NOT EXISTS prescriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  visit_id uuid REFERENCES visits(id) ON DELETE CASCADE,
  prescription_date date NOT NULL DEFAULT CURRENT_DATE,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Doctors can view own prescriptions"
  ON prescriptions FOR SELECT
  TO authenticated
  USING (doctor_id = auth.uid());

CREATE POLICY "Doctors can insert own prescriptions"
  ON prescriptions FOR INSERT
  TO authenticated
  WITH CHECK (doctor_id = auth.uid());

CREATE POLICY "Doctors can update own prescriptions"
  ON prescriptions FOR UPDATE
  TO authenticated
  USING (doctor_id = auth.uid())
  WITH CHECK (doctor_id = auth.uid());

CREATE POLICY "Doctors can delete own prescriptions"
  ON prescriptions FOR DELETE
  TO authenticated
  USING (doctor_id = auth.uid());

-- Create prescription_medicines table
CREATE TABLE IF NOT EXISTS prescription_medicines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prescription_id uuid NOT NULL REFERENCES prescriptions(id) ON DELETE CASCADE,
  medicine_name text NOT NULL,
  dosage text NOT NULL,
  frequency text NOT NULL,
  duration text NOT NULL,
  instructions text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE prescription_medicines ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Doctors can view own prescription medicines"
  ON prescription_medicines FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM prescriptions
      WHERE prescriptions.id = prescription_medicines.prescription_id
      AND prescriptions.doctor_id = auth.uid()
    )
  );

CREATE POLICY "Doctors can insert own prescription medicines"
  ON prescription_medicines FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM prescriptions
      WHERE prescriptions.id = prescription_medicines.prescription_id
      AND prescriptions.doctor_id = auth.uid()
    )
  );

CREATE POLICY "Doctors can update own prescription medicines"
  ON prescription_medicines FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM prescriptions
      WHERE prescriptions.id = prescription_medicines.prescription_id
      AND prescriptions.doctor_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM prescriptions
      WHERE prescriptions.id = prescription_medicines.prescription_id
      AND prescriptions.doctor_id = auth.uid()
    )
  );

CREATE POLICY "Doctors can delete own prescription medicines"
  ON prescription_medicines FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM prescriptions
      WHERE prescriptions.id = prescription_medicines.prescription_id
      AND prescriptions.doctor_id = auth.uid()
    )
  );

-- Create prescription_templates table
CREATE TABLE IF NOT EXISTS prescription_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  template_name text NOT NULL,
  medicines jsonb NOT NULL DEFAULT '[]',
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE prescription_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Doctors can view own templates"
  ON prescription_templates FOR SELECT
  TO authenticated
  USING (doctor_id = auth.uid());

CREATE POLICY "Doctors can insert own templates"
  ON prescription_templates FOR INSERT
  TO authenticated
  WITH CHECK (doctor_id = auth.uid());

CREATE POLICY "Doctors can update own templates"
  ON prescription_templates FOR UPDATE
  TO authenticated
  USING (doctor_id = auth.uid())
  WITH CHECK (doctor_id = auth.uid());

CREATE POLICY "Doctors can delete own templates"
  ON prescription_templates FOR DELETE
  TO authenticated
  USING (doctor_id = auth.uid());

-- Create documents table
CREATE TABLE IF NOT EXISTS documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  visit_id uuid REFERENCES visits(id) ON DELETE SET NULL,
  document_type text NOT NULL,
  file_name text NOT NULL,
  file_url text NOT NULL,
  uploaded_at timestamptz DEFAULT now()
);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Doctors can view own documents"
  ON documents FOR SELECT
  TO authenticated
  USING (doctor_id = auth.uid());

CREATE POLICY "Doctors can insert own documents"
  ON documents FOR INSERT
  TO authenticated
  WITH CHECK (doctor_id = auth.uid());

CREATE POLICY "Doctors can delete own documents"
  ON documents FOR DELETE
  TO authenticated
  USING (doctor_id = auth.uid());

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_patients_doctor_id ON patients(doctor_id);
CREATE INDEX IF NOT EXISTS idx_patients_patient_number ON patients(patient_number);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor_id ON appointments(doctor_id);
CREATE INDEX IF NOT EXISTS idx_appointments_patient_id ON appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(appointment_date);
CREATE INDEX IF NOT EXISTS idx_visits_doctor_id ON visits(doctor_id);
CREATE INDEX IF NOT EXISTS idx_visits_patient_id ON visits(patient_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_doctor_id ON prescriptions(doctor_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_patient_id ON prescriptions(patient_id);
CREATE INDEX IF NOT EXISTS idx_documents_doctor_id ON documents(doctor_id);
CREATE INDEX IF NOT EXISTS idx_documents_patient_id ON documents(patient_id);

-- Create function to auto-generate patient numbers
CREATE OR REPLACE FUNCTION generate_patient_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.patient_number IS NULL OR NEW.patient_number = '' THEN
    NEW.patient_number := 'P' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(
      (
        SELECT COUNT(*) + 1
        FROM patients
        WHERE doctor_id = NEW.doctor_id
        AND DATE(created_at) = CURRENT_DATE
      )::TEXT,
      4,
      '0'
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_patient_number
  BEFORE INSERT ON patients
  FOR EACH ROW
  EXECUTE FUNCTION generate_patient_number();

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_patients_updated_at
  BEFORE UPDATE ON patients
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_appointments_updated_at
  BEFORE UPDATE ON appointments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_visits_updated_at
  BEFORE UPDATE ON visits
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();