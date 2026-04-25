/*
  # Add Letterhead Support for Prescriptions

  1. New Table: `letterheads`
    - `id` (uuid, PK)
    - `doctor_id` (uuid, FK to profiles)
    - `clinic_name` (text)
    - `doctor_name` (text)
    - `specialization` (text)
    - `registration_number` (text)
    - `phone` (text)
    - `email` (text)
    - `address` (text)
    - `logo_url` (text, optional) - URL to clinic logo
    - `is_default` (boolean) - Mark as default letterhead
    - `created_at` (timestamptz)
    - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `letterheads` table
    - Doctors can only access their own letterheads
*/

CREATE TABLE IF NOT EXISTS letterheads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  clinic_name text NOT NULL,
  doctor_name text NOT NULL,
  specialization text,
  registration_number text,
  phone text,
  email text,
  address text,
  logo_url text,
  is_default boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE letterheads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Doctors can view own letterheads"
  ON letterheads FOR SELECT
  TO authenticated
  USING (doctor_id = auth.uid());

CREATE POLICY "Doctors can insert own letterheads"
  ON letterheads FOR INSERT
  TO authenticated
  WITH CHECK (doctor_id = auth.uid());

CREATE POLICY "Doctors can update own letterheads"
  ON letterheads FOR UPDATE
  TO authenticated
  USING (doctor_id = auth.uid())
  WITH CHECK (doctor_id = auth.uid());

CREATE POLICY "Doctors can delete own letterheads"
  ON letterheads FOR DELETE
  TO authenticated
  USING (doctor_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_letterheads_doctor_id ON letterheads(doctor_id);
CREATE INDEX IF NOT EXISTS idx_letterheads_is_default ON letterheads(is_default);

CREATE TRIGGER update_letterheads_updated_at
  BEFORE UPDATE ON letterheads
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();