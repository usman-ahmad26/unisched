import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  Clock, Users, AlertTriangle, CheckCircle,
  TrendingUp, ArrowRight, Calendar, Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';

const STATUS_COLORS = {
  pending: '#f59e0b', approved: '#3b82f6',
  completed: '#10b981', cancelled: '#6b7280', 'no-show': '#ef4444'
};

export default function FacultyDashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [stats, setStats] = useState({ today: 0, pending: 0, noShows: 0, completed: 0 });
  const [loading, setLoading] = useState(true);
  const [actioning, setActioning] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/appointments?limit=100');
      const apts = res.data.appointments;
      setAppointments(apts);
      const today = new Date().toDateString();
      setStats({
        today: apts.filter(a => new Date(a.date).toDateString() === today && ['pending','approved'].includes(a.status)).length,
        pending: apts.filter(a => a.status === 'pending').length,
        noShows: apts.filter(a => a.status === 'no-show').length,
        completed: apts.filter(a => a.status === 'completed').length
      });
    } catch { toast.error('Failed to load appointments'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleStatus = async (id, status) => {
    setActioning(id + status);
    try {
      await api.put(`/appointments/${id}`, { status });
      toast.success(`Appointment ${status}.`);
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Action failed'); }
    finally { setActioning(null); }
  };

  const calendarEvents = appointments.map(a => ({
    id: a._id,
    title: `${a.studentId?.name?.split(' ')[0]} — ${a.startTime}`,
    start: `${a.date.split('T')[0]}T${a.startTime}`,
    end: `${a.date.split('T')[0]}T${a.endTime}`,
    backgroundColor: STATUS_COLORS[a.status] || '#3b82f6',
    borderColor: STATUS_COLORS[a.status] || '#3b82f6',
    extendedProps: { appointment: a }
  }));

  const pendingAppointments = appointments.filter(a => a.status === 'pending').slice(0, 8);

  if (loading) return (
    <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Faculty Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">{user?.name} · {user?.department}</p>
        </div>
        <div className="flex gap-3">
          <Link to="/faculty/slots" className="btn-primary flex items-center gap-2 text-sm">
            <Clock className="w-4 h-4" /> Manage Slots
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Today's Appointments", value: stats.today, icon: Calendar, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Pending Approval', value: stats.pending, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Completed', value: stats.completed, icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'No-Shows', value: stats.noShows, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' }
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

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Calendar */}
        <div className="xl:col-span-2 card p-4">
          <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-600" /> Schedule Calendar
          </h2>
          <div className="text-sm">
            <FullCalendar
              plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
              initialView="timeGridWeek"
              headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,timeGridDay' }}
              events={calendarEvents}
              height={420}
              slotMinTime="07:00:00"
              slotMaxTime="20:00:00"
              eventClick={(info) => {
                const apt = info.event.extendedProps.appointment;
                toast(`${apt.studentId?.name} — ${apt.reason}`, { icon: '📋', duration: 4000 });
              }}
            />
          </div>
          {/* Legend */}
          <div className="flex gap-4 mt-3 flex-wrap">
            {Object.entries(STATUS_COLORS).map(([s, c]) => (
              <div key={s} className="flex items-center gap-1.5 text-xs text-gray-500">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: c }} />
                {s.replace('-', ' ')}
              </div>
            ))}
          </div>
        </div>

        {/* Pending Approvals */}
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" /> Pending Requests
            </h2>
            <Link to="/faculty/appointments" className="text-xs text-blue-600 hover:underline flex items-center gap-1">
              All <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {pendingAppointments.length === 0 ? (
            <div className="text-center py-10">
              <CheckCircle className="w-8 h-8 text-gray-200 mx-auto mb-2" />
              <p className="text-gray-400 text-sm">No pending requests</p>
            </div>
          ) : (
            <div className="space-y-3 overflow-y-auto max-h-[380px]">
              {pendingAppointments.map(apt => (
                <div key={apt._id} className="p-3 border border-gray-100 rounded-xl hover:border-gray-200 transition-colors">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{apt.studentId?.name}</p>
                      <p className="text-xs text-gray-500">{apt.studentId?.universityId}</p>
                    </div>
                    <span className={`badge badge-p${apt.queuePriority}`}>
                      P{apt.queuePriority}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mb-1">
                    {new Date(apt.date).toLocaleDateString('en-PK', { weekday: 'short', month: 'short', day: 'numeric' })} · {apt.startTime}
                  </p>
                  <p className="text-xs text-gray-400 truncate mb-2">{apt.reason}</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleStatus(apt._id, 'approved')}
                      disabled={actioning === apt._id + 'approved'}
                      className="flex-1 text-xs bg-emerald-600 text-white px-2 py-1.5 rounded-lg hover:bg-emerald-700 font-medium transition-colors flex items-center justify-center gap-1">
                      {actioning === apt._id + 'approved' ? <Loader2 className="w-3 h-3 animate-spin" /> : '✓'} Approve
                    </button>
                    <button
                      onClick={() => handleStatus(apt._id, 'cancelled')}
                      disabled={actioning === apt._id + 'cancelled'}
                      className="flex-1 text-xs bg-red-50 text-red-600 border border-red-200 px-2 py-1.5 rounded-lg hover:bg-red-100 font-medium transition-colors flex items-center justify-center gap-1">
                      {actioning === apt._id + 'cancelled' ? <Loader2 className="w-3 h-3 animate-spin" /> : '✕'} Reject
                    </button>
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
