import { useEffect, useState } from 'react';
import { Patient, Visit, Prescription, supabase } from '../../lib/supabase';
import { ArrowLeft, Calendar, FileText, Plus, Phone, Mail, MapPin, Droplet, AlertCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import AddVisitModal from '../visits/AddVisitModal';
import VisitDetails from '../visits/VisitDetails';

type Props = {
  patient: Patient;
  onBack: () => void;
  onUpdate: () => void;
};

export default function PatientProfile({ patient, onBack }: Props) {
  const { user } = useAuth();
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddVisit, setShowAddVisit] = useState(false);
  const [selectedVisit, setSelectedVisit] = useState<Visit | null>(null);

  useEffect(() => {
    if (user) {
      loadVisits();
    }
  }, [user, patient]);

  const loadVisits = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('visits')
        .select('*')
        .eq('doctor_id', user.id)
        .eq('patient_id', patient.id)
        .order('visit_date', { ascending: false });

      if (error) throw error;
      setVisits(data || []);
    } catch (error) {
      console.error('Error loading visits:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVisitAdded = () => {
    setShowAddVisit(false);
    loadVisits();
  };

  if (selectedVisit) {
    return (
      <VisitDetails
        visit={selectedVisit}
        patient={patient}
        onBack={() => setSelectedVisit(null)}
      />
    );
  }

  return (
    <div className="p-8">
      <button
        onClick={onBack}
        className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 mb-6"
      >
        <ArrowLeft className="w-5 h-5" />
        <span>Back to Patients</span>
      </button>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
              <span className="text-blue-600 font-bold text-2xl">
                {patient.full_name.charAt(0)}
              </span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-800">{patient.full_name}</h1>
              <p className="text-gray-500">Patient ID: {patient.patient_number}</p>
            </div>
          </div>
          <button
            onClick={() => setShowAddVisit(true)}
            className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            <Plus className="w-5 h-5" />
            <span>Add Visit</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="flex items-start space-x-3">
            <Phone className="w-5 h-5 text-gray-400 mt-1" />
            <div>
              <p className="text-sm text-gray-500">Mobile</p>
              <p className="font-medium text-gray-800">{patient.mobile}</p>
            </div>
          </div>

          {patient.email && (
            <div className="flex items-start space-x-3">
              <Mail className="w-5 h-5 text-gray-400 mt-1" />
              <div>
                <p className="text-sm text-gray-500">Email</p>
                <p className="font-medium text-gray-800">{patient.email}</p>
              </div>
            </div>
          )}

          <div className="flex items-start space-x-3">
            <Calendar className="w-5 h-5 text-gray-400 mt-1" />
            <div>
              <p className="text-sm text-gray-500">Age / Gender</p>
              <p className="font-medium text-gray-800">
                {patient.age ? `${patient.age} years` : 'N/A'} / {patient.gender}
              </p>
            </div>
          </div>

          {patient.blood_group && (
            <div className="flex items-start space-x-3">
              <Droplet className="w-5 h-5 text-gray-400 mt-1" />
              <div>
                <p className="text-sm text-gray-500">Blood Group</p>
                <p className="font-medium text-gray-800">{patient.blood_group}</p>
              </div>
            </div>
          )}
        </div>

        {patient.address && (
          <div className="mt-4 flex items-start space-x-3">
            <MapPin className="w-5 h-5 text-gray-400 mt-1" />
            <div>
              <p className="text-sm text-gray-500">Address</p>
              <p className="font-medium text-gray-800">{patient.address}</p>
            </div>
          </div>
        )}

        {patient.allergies && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-red-800">Known Allergies</p>
              <p className="text-sm text-red-700 mt-1">{patient.allergies}</p>
            </div>
          </div>
        )}

        {patient.chronic_conditions && patient.chronic_conditions.length > 0 && (
          <div className="mt-4">
            <p className="text-sm text-gray-500 mb-2">Chronic Conditions</p>
            <div className="flex flex-wrap gap-2">
              {patient.chronic_conditions.map((condition, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-sm font-medium"
                >
                  {condition}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-800">Visit History</h2>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 bg-gray-100 rounded-lg animate-pulse"></div>
              ))}
            </div>
          ) : visits.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No visits recorded yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {visits.map((visit) => (
                <div
                  key={visit.id}
                  onClick={() => setSelectedVisit(visit)}
                  className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 cursor-pointer transition"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-800">
                        {new Date(visit.visit_date).toLocaleDateString('en-IN', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </p>
                      {visit.diagnosis && (
                        <p className="text-sm text-gray-600 mt-1">{visit.diagnosis}</p>
                      )}
                    </div>
                    <FileText className="w-5 h-5 text-gray-400" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showAddVisit && (
        <AddVisitModal
          patient={patient}
          onClose={() => setShowAddVisit(false)}
          onSuccess={handleVisitAdded}
        />
      )}
    </div>
  );
}
