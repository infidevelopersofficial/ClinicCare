import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Patient, Prescription, PrescriptionMedicine, Letterhead } from '../lib/supabase';
import { FileText, Download, Plus, Printer } from 'lucide-react';

type PrescriptionWithDetails = Prescription & {
  patient: Patient;
  medicines: PrescriptionMedicine[];
};

export default function Prescriptions() {
  const { user } = useAuth();
  const [prescriptions, setPrescriptions] = useState<PrescriptionWithDetails[]>([]);
  const [letterheads, setLetterheads] = useState<Letterhead[]>([]);
  const [selectedLetterhead, setSelectedLetterhead] = useState<Letterhead | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPrescription, setSelectedPrescription] = useState<PrescriptionWithDetails | null>(null);

  useEffect(() => {
    if (user) {
      loadPrescriptions();
      loadLetterheads();
    }
  }, [user]);

  const loadLetterheads = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('letterheads')
        .select('*')
        .eq('doctor_id', user.id)
        .order('is_default', { ascending: false });

      if (error) throw error;
      setLetterheads(data || []);
      const defaultLetterhead = data?.find((l) => l.is_default) || data?.[0];
      setSelectedLetterhead(defaultLetterhead || null);
    } catch (error) {
      console.error('Error loading letterheads:', error);
    }
  };

  const loadPrescriptions = async () => {
    if (!user) return;

    try {
      const { data: prescriptionData, error: prescriptionError } = await supabase
        .from('prescriptions')
        .select('*')
        .eq('doctor_id', user.id)
        .order('prescription_date', { ascending: false });

      if (prescriptionError) throw prescriptionError;

      const prescriptionsWithDetails = await Promise.all(
        (prescriptionData || []).map(async (prescription) => {
          const [{ data: patient }, { data: medicines }] = await Promise.all([
            supabase.from('patients').select('*').eq('id', prescription.patient_id).maybeSingle(),
            supabase.from('prescription_medicines').select('*').eq('prescription_id', prescription.id),
          ]);

          return {
            ...prescription,
            patient: patient as Patient,
            medicines: medicines || [],
          };
        })
      );

      setPrescriptions(prescriptionsWithDetails);
    } catch (error) {
      console.error('Error loading prescriptions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = (prescription: PrescriptionWithDetails) => {
    const printWindow = window.open('', '', 'height=600,width=800');
    if (!printWindow) return;

    const letterhead = selectedLetterhead;
    const logoHTML = letterhead?.logo_url
      ? `<div style="text-align: center; margin-bottom: 10px;"><img src="${letterhead.logo_url}" style="max-height: 80px;" alt="Clinic Logo"></div>`
      : '';

    const letterheadHTML = letterhead
      ? `
        <div style="border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 20px;">
          ${logoHTML}
          <h2 style="text-align: center; margin: 5px 0;">${letterhead.clinic_name}</h2>
          <p style="text-align: center; margin: 3px 0; font-weight: bold;">Dr. ${letterhead.doctor_name}</p>
          ${letterhead.specialization ? `<p style="text-align: center; margin: 3px 0;">${letterhead.specialization}</p>` : ''}
          ${letterhead.registration_number ? `<p style="text-align: center; margin: 3px 0; font-size: 0.9em;">Reg. No.: ${letterhead.registration_number}</p>` : ''}
          ${letterhead.phone ? `<p style="text-align: center; margin: 3px 0; font-size: 0.9em;">Phone: ${letterhead.phone}</p>` : ''}
          ${letterhead.email ? `<p style="text-align: center; margin: 3px 0; font-size: 0.9em;">Email: ${letterhead.email}</p>` : ''}
          ${letterhead.address ? `<p style="text-align: center; margin: 3px 0; font-size: 0.9em;">${letterhead.address}</p>` : ''}
        </div>
      `
      : '';

    const prescriptionHTML = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Prescription</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          .header { border-bottom: 2px solid #333; padding-bottom: 10px; margin-bottom: 20px; }
          .patient-info { margin-bottom: 20px; }
          .patient-info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
          .medicine-table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          .medicine-table th, .medicine-table td { border: 1px solid #999; padding: 10px; text-align: left; }
          .medicine-table th { background-color: #f0f0f0; font-weight: bold; }
          .notes { margin-top: 20px; padding: 10px; background-color: #f9f9f9; border-left: 3px solid #0066cc; }
          .footer { margin-top: 40px; border-top: 1px solid #999; padding-top: 10px; }
          .signature-line { margin-top: 30px; }
          .date-line { margin-top: 10px; }
          @media print { body { margin: 0; } }
        </style>
      </head>
      <body>
        ${letterheadHTML}

        <h3 style="text-align: center; margin-top: 20px; margin-bottom: 5px;">PRESCRIPTION</h3>
        <p style="text-align: center; margin: 0; font-size: 0.9em;">Date: ${new Date(prescription.prescription_date).toLocaleDateString('en-IN')}</p>

        <div class="patient-info" style="margin-top: 20px;">
          <div class="patient-info-grid">
            <div><strong>Patient Name:</strong> ${prescription.patient.full_name}</div>
            <div><strong>Age:</strong> ${prescription.patient.age || 'N/A'} years</div>
            <div><strong>Gender:</strong> ${prescription.patient.gender}</div>
            <div><strong>Mobile:</strong> ${prescription.patient.mobile}</div>
            ${prescription.patient.blood_group ? `<div><strong>Blood Group:</strong> ${prescription.patient.blood_group}</div>` : ''}
            <div><strong>Patient ID:</strong> ${prescription.patient.patient_number}</div>
          </div>
        </div>

        <h4 style="margin-top: 20px; margin-bottom: 10px;">MEDICATIONS</h4>
        <table class="medicine-table">
          <tr>
            <th>Medicine Name</th>
            <th>Dosage</th>
            <th>Frequency</th>
            <th>Duration</th>
            <th>Instructions</th>
          </tr>
          ${prescription.medicines.map((m) => `
            <tr>
              <td>${m.medicine_name}</td>
              <td>${m.dosage}</td>
              <td>${m.frequency}</td>
              <td>${m.duration}</td>
              <td>${m.instructions || '-'}</td>
            </tr>
          `).join('')}
        </table>

        ${prescription.notes ? `<div class="notes"><strong>Notes/Instructions:</strong> ${prescription.notes}</div>` : ''}

        <div class="footer">
          <div class="signature-line">
            <p>Authorized by</p>
            <br>
            <br>
            <p><strong>Dr. ${letterhead?.doctor_name || 'Doctor Name'}</strong></p>
            ${letterhead?.registration_number ? `<p style="font-size: 0.9em;">Reg. No.: ${letterhead.registration_number}</p>` : ''}
          </div>
          <div class="date-line">
            <p style="font-size: 0.9em;">Date: ___________________</p>
          </div>
        </div>
      </body>
      </html>
    `;

    printWindow.document.write(prescriptionHTML);
    printWindow.document.close();
    setTimeout(() => {
      printWindow.print();
    }, 250);
  };

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-48 mb-8"></div>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 bg-gray-200 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (selectedPrescription) {
    return (
      <div className="p-8">
        <button
          onClick={() => setSelectedPrescription(null)}
          className="mb-6 text-gray-600 hover:text-gray-800"
        >
          ← Back
        </button>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Prescription Details</h1>
              <p className="text-gray-600 mt-1">
                {selectedPrescription.patient.full_name} - {new Date(
                  selectedPrescription.prescription_date
                ).toLocaleDateString('en-IN')}
              </p>
            </div>
            <div className="flex items-center space-x-3">
              {letterheads.length > 1 && (
                <select
                  value={selectedLetterhead?.id || ''}
                  onChange={(e) => {
                    const letterhead = letterheads.find((l) => l.id === e.target.value);
                    setSelectedLetterhead(letterhead || null);
                  }}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {letterheads.map((letterhead) => (
                    <option key={letterhead.id} value={letterhead.id}>
                      {letterhead.clinic_name}
                    </option>
                  ))}
                </select>
              )}
              <button
                onClick={() => handlePrint(selectedPrescription)}
                className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
              >
                <Printer className="w-5 h-5" />
                <span>Print</span>
              </button>
            </div>
          </div>

          <div className="mb-6 p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">
              <strong>Patient:</strong> {selectedPrescription.patient.full_name}
            </p>
            <p className="text-sm text-gray-600">
              <strong>Age:</strong> {selectedPrescription.patient.age || 'N/A'} | <strong>Gender:</strong>{' '}
              {selectedPrescription.patient.gender}
            </p>
            <p className="text-sm text-gray-600">
              <strong>Mobile:</strong> {selectedPrescription.patient.mobile}
            </p>
          </div>

          <div className="mb-6">
            <h3 className="font-semibold text-gray-800 mb-3">Medicines</h3>
            <div className="space-y-3">
              {selectedPrescription.medicines.map((medicine) => (
                <div key={medicine.id} className="p-4 border border-gray-200 rounded-lg">
                  <p className="font-medium text-gray-800">{medicine.medicine_name}</p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-2 text-sm text-gray-600">
                    <div>
                      <span className="text-gray-500">Dosage:</span> {medicine.dosage}
                    </div>
                    <div>
                      <span className="text-gray-500">Frequency:</span> {medicine.frequency}
                    </div>
                    <div>
                      <span className="text-gray-500">Duration:</span> {medicine.duration}
                    </div>
                    {medicine.instructions && (
                      <div>
                        <span className="text-gray-500">Instructions:</span> {medicine.instructions}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {selectedPrescription.notes && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-gray-700">{selectedPrescription.notes}</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Prescriptions</h1>
        <p className="text-gray-600 mt-1">Manage your patient prescriptions</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        {prescriptions.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No prescriptions yet</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {prescriptions.map((prescription) => (
              <div
                key={prescription.id}
                onClick={() => setSelectedPrescription(prescription)}
                className="p-6 hover:bg-gray-50 cursor-pointer transition"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-800">{prescription.patient.full_name}</h3>
                    <p className="text-sm text-gray-600 mt-1">
                      {new Date(prescription.prescription_date).toLocaleDateString('en-IN')} • {prescription.medicines.length} medicines
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePrint(prescription);
                    }}
                    className="flex items-center space-x-2 text-blue-600 hover:text-blue-700"
                  >
                    <Download className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
