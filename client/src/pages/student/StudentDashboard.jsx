import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import {
  Calendar, Clock, CheckCircle, XCircle, AlertTriangle,
  Plus, ArrowRight, Bell, TrendingUp, Hash
} from 'lucide-react';
import { format } from 'date-fns';

const StatusBadge = ({ status }) => (
  <span className={`badge badge-${status}`}>{status.replace('-', ' ')}</span>
);

const PriorityBadge = ({ priority }) => {
  const labels = { 1: 'Critical', 2: 'High', 3: 'Elevated', 4: 'Standard' };
  return <span className={`badge badge-p${priority}`}>{labels[priority]}</span>;
};

export default function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState({ upcoming: [], queue: null, noShowCount: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [aptsRes] = await Promise.all([
          api.get('/appointments?status=pending&status=approved&limit=5')
        ]);
        setData(p => ({ ...p, upcoming: aptsRes.data.appointments }));
      } catch {}
      finally { setLoading(false); }
    };
    load();
  }, []);

  const priority = user?.finalYearStatus ? 2 : user?.academicProbation ? 3 : 4;
  const priorityLabels = { 1: 'Critical', 2: 'High', 3: 'Elevated', 4: 'Standard' };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'},{' '}
            {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-gray-500 text-sm mt-1">{user?.department} · {user?.universityId}</p>
        </div>
        <Link to="/student/book" className="btn-primary flex items-center gap-2 self-start sm:self-auto">
          <Plus className="w-4 h-4" /> Book Appointment
        </Link>
      </div>

      {/* Priority banner */}
      {user?.finalYearStatus && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <TrendingUp className="w-4 h-4 text-orange-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-orange-800">Final Year Priority Active</p>
            <p className="text-xs text-orange-600">You have elevated queue priority (P2 — High) for all bookings.</p>
          </div>
        </div>
      )}

      {user?.noShowCount > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-red-800">No-show Warning</p>
            <p className="text-xs text-red-600">You have {user.noShowCount} recorded no-show(s). Repeated no-shows will reduce your queue priority.</p>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Upcoming', value: data.upcoming.length, icon: Calendar, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'My Priority', value: priorityLabels[priority], icon: Hash, color: 'text-orange-600', bg: 'bg-orange-50' },
          { label: 'No-Shows', value: user?.noShowCount || 0, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Department', value: user?.department?.split(' ')[0], icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50' }
        ].map(s => (
          <div key={s.label} className="stat-card">
            <div className={`w-9 h-9 ${s.bg} rounded-lg flex items-center justify-center`}>
              <s.icon className={`w-4 h-4 ${s.color}`} />
            </div>
            <p className="text-2xl font-bold text-gray-900 mt-2">{s.value}</p>
            <p className="text-xs text-gray-500">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Upcoming Appointments */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-600" /> Upcoming Appointments
          </h2>
          <Link to="/student/history" className="text-xs text-blue-600 hover:underline flex items-center gap-1">
            View all <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {data.upcoming.length === 0 ? (
          <div className="text-center py-10">
            <Calendar className="w-10 h-10 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-500 text-sm font-medium">No upcoming appointments</p>
            <p className="text-gray-400 text-xs mt-1">Book an appointment with a faculty member</p>
            <Link to="/student/book" className="btn-primary mt-4 inline-flex items-center gap-2 text-sm">
              <Plus className="w-4 h-4" /> Book Now
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {data.upcoming.map(apt => (
              <div key={apt._id} className="flex items-center gap-4 p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex flex-col items-center justify-center flex-shrink-0">
                  <span className="text-xs font-bold text-blue-700 leading-none">
                    {format(new Date(apt.date), 'dd')}
                  </span>
                  <span className="text-xs text-blue-500 leading-none">
                    {format(new Date(apt.date), 'MMM')}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{apt.facultyId?.name}</p>
                  <p className="text-xs text-gray-500">{apt.startTime} – {apt.endTime} · {apt.department}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusBadge status={apt.status} />
                  <PriorityBadge priority={apt.queuePriority} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link to="/student/book" className="card p-5 hover:shadow-md transition-shadow flex items-center gap-4 group">
          <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center group-hover:bg-blue-700 transition-colors">
            <Calendar className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-semibold text-gray-900 text-sm">Book Appointment</p>
            <p className="text-xs text-gray-500">Browse available faculty slots</p>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400 ml-auto group-hover:translate-x-1 transition-transform" />
        </Link>
        <Link to="/student/history" className="card p-5 hover:shadow-md transition-shadow flex items-center gap-4 group">
          <div className="w-10 h-10 bg-emerald-600 rounded-lg flex items-center justify-center group-hover:bg-emerald-700 transition-colors">
            <CheckCircle className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-semibold text-gray-900 text-sm">Appointment History</p>
            <p className="text-xs text-gray-500">View past & cancelled appointments</p>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400 ml-auto group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>
    </div>
  );
}
