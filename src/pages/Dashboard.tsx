import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Patient, Appointment } from '../lib/supabase';
import { Users, Calendar, CheckCircle, Clock } from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalPatients: 0,
    todayAppointments: 0,
    completedToday: 0,
    pendingToday: 0,
  });
  const [todayAppointments, setTodayAppointments] = useState<(Appointment & { patient: Patient })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadDashboardData();
    }
  }, [user]);

  const loadDashboardData = async () => {
    if (!user) return;

    try {
      const today = new Date().toISOString().split('T')[0];

      const [patientsResult, appointmentsResult, todayApptResult] = await Promise.all([
        supabase.from('patients').select('id', { count: 'exact', head: true }).eq('doctor_id', user.id),
        supabase
          .from('appointments')
          .select('status')
          .eq('doctor_id', user.id)
          .eq('appointment_date', today),
        supabase
          .from('appointments')
          .select('*, patient:patients(*)')
          .eq('doctor_id', user.id)
          .eq('appointment_date', today)
          .order('appointment_time', { ascending: true }),
      ]);

      const totalPatients = patientsResult.count || 0;
      const appointments = appointmentsResult.data || [];
      const todayAppts = todayApptResult.data || [];

      const completed = appointments.filter((a) => a.status === 'completed').length;
      const pending = appointments.filter((a) => a.status === 'booked').length;

      setStats({
        totalPatients,
        todayAppointments: appointments.length,
        completedToday: completed,
        pendingToday: pending,
      });

      setTodayAppointments(todayAppts as (Appointment & { patient: Patient })[]);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ icon: Icon, label, value, color }: { icon: typeof Users; label: string; value: number; color: string }) => (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 mb-1">{label}</p>
          <p className="text-3xl font-bold text-gray-800">{value}</p>
        </div>
        <div className={`p-3 rounded-lg ${color}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-48 mb-8"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-gray-200 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-gray-600 mt-1">Welcome back! Here's your clinic overview</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard icon={Users} label="Total Patients" value={stats.totalPatients} color="bg-blue-600" />
        <StatCard icon={Calendar} label="Today's Appointments" value={stats.todayAppointments} color="bg-green-600" />
        <StatCard icon={CheckCircle} label="Completed Today" value={stats.completedToday} color="bg-teal-600" />
        <StatCard icon={Clock} label="Pending Today" value={stats.pendingToday} color="bg-orange-600" />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-800">Today's Appointments</h2>
        </div>
        <div className="p-6">
          {todayAppointments.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No appointments scheduled for today</p>
            </div>
          ) : (
            <div className="space-y-3">
              {todayAppointments.map((appointment) => (
                <div
                  key={appointment.id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 font-semibold">
                        {appointment.patient.full_name.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-800">{appointment.patient.full_name}</p>
                      <p className="text-sm text-gray-500">{appointment.patient.mobile}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <p className="text-sm font-medium text-gray-600">
                      {appointment.appointment_time.slice(0, 5)}
                    </p>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        appointment.status === 'completed'
                          ? 'bg-green-100 text-green-700'
                          : appointment.status === 'cancelled'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {appointment.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
