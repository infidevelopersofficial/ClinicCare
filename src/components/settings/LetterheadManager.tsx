import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase, Letterhead } from '../../lib/supabase';
import { Plus, CreditCard as Edit2, Trash2, CheckCircle } from 'lucide-react';
import EditLetterheadModal from './EditLetterheadModal';

export default function LetterheadManager() {
  const { user } = useAuth();
  const [letterheads, setLetterheads] = useState<Letterhead[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingLetterhead, setEditingLetterhead] = useState<Letterhead | null>(null);

  useEffect(() => {
    if (user) {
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
    } catch (error) {
      console.error('Error loading letterheads:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSetDefault = async (letterheadId: string) => {
    if (!user) return;

    try {
      await supabase
        .from('letterheads')
        .update({ is_default: false })
        .eq('doctor_id', user.id);

      await supabase
        .from('letterheads')
        .update({ is_default: true })
        .eq('id', letterheadId);

      loadLetterheads();
    } catch (error) {
      console.error('Error setting default letterhead:', error);
    }
  };

  const handleDelete = async (letterheadId: string) => {
    try {
      await supabase.from('letterheads').delete().eq('id', letterheadId);
      loadLetterheads();
    } catch (error) {
      console.error('Error deleting letterhead:', error);
    }
  };

  const handleModalClose = () => {
    setShowAddModal(false);
    setEditingLetterhead(null);
  };

  const handleModalSuccess = () => {
    handleModalClose();
    loadLetterheads();
  };

  if (loading) {
    return <div className="animate-pulse h-32 bg-gray-200 rounded-lg"></div>;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-800">Prescription Letterheads</h3>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center space-x-2 text-blue-600 hover:text-blue-700"
        >
          <Plus className="w-5 h-5" />
          <span>Add Letterhead</span>
        </button>
      </div>

      {letterheads.length === 0 ? (
        <div className="text-center py-6 bg-gray-50 rounded-lg border border-gray-200">
          <p className="text-gray-500">No letterheads yet. Create your first one!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {letterheads.map((letterhead) => (
            <div key={letterhead.id} className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <h4 className="font-medium text-gray-800">{letterhead.clinic_name}</h4>
                    {letterhead.is_default && (
                      <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-medium flex items-center space-x-1">
                        <CheckCircle className="w-3 h-3" />
                        <span>Default</span>
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mt-1">{letterhead.doctor_name}</p>
                  {letterhead.specialization && (
                    <p className="text-sm text-gray-500">{letterhead.specialization}</p>
                  )}
                  {letterhead.phone && (
                    <p className="text-sm text-gray-500">{letterhead.phone}</p>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  {!letterhead.is_default && (
                    <button
                      onClick={() => handleSetDefault(letterhead.id)}
                      className="px-3 py-1 text-sm text-blue-600 hover:bg-blue-50 rounded transition"
                    >
                      Set Default
                    </button>
                  )}
                  <button
                    onClick={() => setEditingLetterhead(letterhead)}
                    className="p-2 text-gray-500 hover:text-blue-600 transition"
                  >
                    <Edit2 className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => handleDelete(letterhead.id)}
                    className="p-2 text-gray-500 hover:text-red-600 transition"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {(showAddModal || editingLetterhead) && (
        <EditLetterheadModal
          letterhead={editingLetterhead}
          onClose={handleModalClose}
          onSuccess={handleModalSuccess}
        />
      )}
    </div>
  );
}
