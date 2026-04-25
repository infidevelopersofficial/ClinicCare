import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Profile = {
  id: string;
  full_name: string;
  clinic_name: string | null;
  specialization: string | null;
  registration_number: string | null;
  phone: string | null;
  address: string | null;
  subscription_tier: string;
  subscription_expires_at: string;
  created_at: string;
};

export type Patient = {
  id: string;
  doctor_id: string;
  patient_number: string;
  full_name: string;
  date_of_birth: string | null;
  age: number | null;
  gender: string;
  mobile: string;
  email: string | null;
  address: string | null;
  blood_group: string | null;
  allergies: string | null;
  chronic_conditions: string[];
  emergency_contact: string | null;
  created_at: string;
  updated_at: string;
};

export type Appointment = {
  id: string;
  doctor_id: string;
  patient_id: string;
  appointment_date: string;
  appointment_time: string;
  status: 'booked' | 'completed' | 'cancelled';
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type Visit = {
  id: string;
  doctor_id: string;
  patient_id: string;
  appointment_id: string | null;
  visit_date: string;
  symptoms: string | null;
  diagnosis: string | null;
  notes: string | null;
  vital_signs: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type Prescription = {
  id: string;
  doctor_id: string;
  patient_id: string;
  visit_id: string | null;
  prescription_date: string;
  notes: string | null;
  created_at: string;
};

export type PrescriptionMedicine = {
  id: string;
  prescription_id: string;
  medicine_name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string | null;
  created_at: string;
};

export type PrescriptionTemplate = {
  id: string;
  doctor_id: string;
  template_name: string;
  medicines: Array<{
    medicine_name: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions: string;
  }>;
  notes: string | null;
  created_at: string;
};

export type Letterhead = {
  id: string;
  doctor_id: string;
  clinic_name: string;
  doctor_name: string;
  specialization: string | null;
  registration_number: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  logo_url: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
};
