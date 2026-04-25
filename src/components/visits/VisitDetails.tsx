import { useEffect, useState } from 'react';
import { Patient, Visit, Prescription, PrescriptionMedicine, supabase } from '../../lib/supabase';
import { ArrowLeft, FileText, Plus, Activity } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import AddPrescriptionModal from '../prescriptions/AddPrescriptionModal';

type Props = {
  visit: Visit;
  patient: Patient;
  onBack: () => void;
};

export default function VisitDetails({ visit, patient, onBack }: Props) {
  const { user } = useAuth();
  const [prescriptions, setPrescriptions] = useState<(Prescription & { medicines: PrescriptionMedicine[] })[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddPrescription, setShowAddPrescription] = useState(false);

  useEffect(() => {
    if (user) {
      loadPrescriptions();
    }
  }, [user, visit]);

  const loadPrescriptions = async () => {
    if (!user) return;

    try {
      const { data: prescriptionData, error: prescriptionError } = await supabase
        .from('prescriptions')
        .select('*')
        .eq('visit_id', visit.id)
        .order('created_at', { ascending: false });

      if (prescriptionError) throw prescriptionError;

      const prescriptionsWithMedicines = await Promise.all(
        (prescriptionData || []).map(async (prescription) => {
          const { data: medicines, error: medicinesError } = await supabase
            .from('prescription_medicines')
            .select('*')
            .eq('prescription_id', prescription.id);

          if (medicinesError) throw medicinesError;

          return {
            ...prescription,
            medicines: medicines || [],
          };
        })
      );

      setPrescriptions(prescriptionsWithMedicines);
    } catch (error) {
      console.error('Error loading prescriptions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePrescriptionAdded = () => {
    setShowAddPrescription(false);
    loadPrescriptions();
  };

  const vitalSigns = visit.vital_signs as Record<string, string>;

  return (
    <div className="p-8">
      <button
        onClick={onBack}
        className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 mb-6"
      >
        <ArrowLeft className="w-5 h-5" />
        <span>Back to Patient Profile</span>
      </button>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Visit Details</h1>
            <p className="text-gray-600 mt-1">
              {patient.full_name} - {new Date(visit.visit_date).toLocaleDateString('en-IN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          </div>
          <button
            onClick={() => setShowAddPrescription(true)}
            className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            <Plus className="w-5 h-5" />
            <span>Add Prescription</span>
          </button>
        </div>

        {Object.keys(vitalSigns).length > 0 && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center space-x-2 mb-3">
              <Activity className="w-5 h-5 text-blue-600" />
              <h3 className="font-semibold text-blue-900">Vital Signs</h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {vitalSigns.bp && (
                <div>
                  <p className="text-sm text-blue-700">Blood Pressure</p>
                  <p className="font-medium text-blue-900">{vitalSigns.bp} mmHg</p>
                </div>
              )}
              {vitalSigns.temp && (
                <div>
                  <p className="text-sm text-blue-700">Temperature</p>
                  <p className="font-medium text-blue-900">{vitalSigns.temp} °F</p>
                </div>
              )}
              {vitalSigns.pulse && (
                <div>
                  <p className="text-sm text-blue-700">Pulse</p>
                  <p className="font-medium text-blue-900">{vitalSigns.pulse} bpm</p>
                </div>
              )}
              {vitalSigns.weight && (
                <div>
                  <p className="text-sm text-blue-700">Weight</p>
                  <p className="font-medium text-blue-900">{vitalSigns.weight} kg</p>
                </div>
              )}
            </div>
          </div>
        )}

        {visit.symptoms && (
          <div className="mb-4">
            <h3 className="font-semibold text-gray-800 mb-2">Symptoms</h3>
            <p className="text-gray-600">{visit.symptoms}</p>
          </div>
        )}

        {visit.diagnosis && (
          <div className="mb-4">
            <h3 className="font-semibold text-gray-800 mb-2">Diagnosis</h3>
            <p className="text-gray-600">{visit.diagnosis}</p>
          </div>
        )}

        {visit.notes && (
          <div>
            <h3 className="font-semibold text-gray-800 mb-2">Notes</h3>
            <p className="text-gray-600">{visit.notes}</p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-800">Prescriptions</h2>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="space-y-3">
              <div className="h-32 bg-gray-100 rounded-lg animate-pulse"></div>
            </div>
          ) : prescriptions.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No prescriptions added yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {prescriptions.map((prescription) => (
                <div key={prescription.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm text-gray-600">
                      {new Date(prescription.prescription_date).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  <div className="space-y-2">
                    {prescription.medicines.map((medicine) => (
                      <div key={medicine.id} className="bg-gray-50 p-3 rounded-lg">
                        <p className="font-medium text-gray-800">{medicine.medicine_name}</p>
                        <div className="grid grid-cols-3 gap-2 mt-1 text-sm text-gray-600">
                          <p>Dosage: {medicine.dosage}</p>
                          <p>Frequency: {medicine.frequency}</p>
                          <p>Duration: {medicine.duration}</p>
                        </div>
                        {medicine.instructions && (
                          <p className="text-sm text-gray-600 mt-1">
                            Instructions: {medicine.instructions}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                  {prescription.notes && (
                    <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                      <p className="text-sm text-gray-700">{prescription.notes}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showAddPrescription && (
        <AddPrescriptionModal
          visit={visit}
          patient={patient}
          onClose={() => setShowAddPrescription(false)}
          onSuccess={handlePrescriptionAdded}
        />
      )}
    </div>
  );
}
