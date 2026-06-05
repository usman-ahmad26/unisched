import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  BarElement, ArcElement, Tooltip, Legend
} from 'chart.js';
import {
  Users, Calendar, TrendingUp, AlertTriangle, ArrowRight,
  Shield, BarChart3, Loader2, BookOpen, Clock,
  CheckCircle, XCircle, Activity, UserCheck, UserX, Hash
} from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

const StatusBadge = ({ status }) => (
  <span className={`badge badge-${status}`}>{status.replace('-', ' ')}</span>
);

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [users, setUsers] = useState([]);
  const [noShowStats, setNoShowStats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [overviewRes, utilRes, usersRes, noShowRes] = await Promise.all([
          api.get('/analytics/overview'),
          api.get('/analytics/utilization'),
          api.get('/users?limit=5&role=student'),
          api.get('/analytics/no-show-rates')
        ]);
        setData({ overview: overviewRes.data, util: utilRes.data.summary });
        setUsers(usersRes.data.users);
        setNoShowStats(noShowRes.data.stats.slice(0, 5));
      } catch (err) {
        toast.error('Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return (
    <div className="flex justify-center py-16">
      <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
    </div>
  );
  if (!data) return null;

  const { overview, util } = data;

  const deptChart = {
    labels: overview.departmentStats?.map(d => d._id) || [],
    datasets: [{
      data: overview.departmentStats?.map(d => d.count) || [],
      backgroundColor: ['#6366f1','#10b981','#f59e0b','#3b82f6','#ef4444','#8b5cf6'],
      borderWidth: 0
    }]
  };

  const statusChart = {
    labels: ['Completed', 'Pending', 'No-Show', 'Cancelled'],
    datasets: [{
      data: [
        util.completedAppointments,
        util.pendingAppointments,
        util.noShowAppointments,
        util.cancelledAppointments
      ],
      backgroundColor: ['#10b981', '#f59e0b', '#ef4444', '#94a3b8'],
      borderRadius: 6,
      borderWidth: 0
    }]
  };

  const utilizationPct = parseFloat(util.utilizationRate) || 0;

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Control Panel</h1>
          <p className="text-sm text-gray-500 mt-1">
            UniSched · Beaconhouse National University, Lahore ·{' '}
            {format(new Date(), 'EEEE, MMMM d, yyyy')}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/users" className="btn-secondary text-sm flex items-center gap-2">
            <Users className="w-4 h-4" /> Manage Users
          </Link>
          <Link to="/admin/audit" className="btn-primary text-sm flex items-center gap-2"
            style={{ background: '#7c3aed', borderColor: '#7c3aed' }}>
            <Shield className="w-4 h-4" /> Audit Logs
          </Link>
        </div>
      </div>

      {/* ── System Health Banner ── */}
      <div className="rounded-xl border border-purple-200 bg-gradient-to-r from-purple-50 to-indigo-50 p-4 flex flex-wrap gap-6 items-center">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-sm font-semibold text-gray-800">System Online</span>
        </div>
        <div className="text-sm text-gray-600">
          <span className="font-bold text-gray-900">{util.totalStudents + util.totalFaculty}</span> active users
        </div>
        <div className="text-sm text-gray-600">
          <span className="font-bold text-gray-900">{util.pendingAppointments}</span> pending approvals
        </div>
        <div className="text-sm text-gray-600">
          Utilization: <span className={`font-bold ${utilizationPct >= 70 ? 'text-emerald-600' : utilizationPct >= 40 ? 'text-amber-600' : 'text-red-600'}`}>
            {utilizationPct}%
          </span>
        </div>
        <div className="text-sm text-gray-600">
          No-show rate: <span className="font-bold text-red-600">
            {util.totalAppointments > 0
              ? ((util.noShowAppointments / util.totalAppointments) * 100).toFixed(1)
              : 0}%
          </span>
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Students', value: util.totalStudents, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50', to: '/admin/users?role=student' },
          { label: 'Faculty Members', value: util.totalFaculty, icon: UserCheck, color: 'text-emerald-600', bg: 'bg-emerald-50', to: '/admin/users?role=faculty' },
          { label: 'Total Appointments', value: util.totalAppointments, icon: BookOpen, color: 'text-purple-600', bg: 'bg-purple-50', to: '/admin/analytics' },
          { label: "Today's Bookings", value: overview.upcomingToday, icon: Calendar, color: 'text-indigo-600', bg: 'bg-indigo-50', to: '/admin/analytics' },
          { label: 'Completed', value: util.completedAppointments, icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50', to: '/admin/analytics' },
          { label: 'Cancelled', value: util.cancelledAppointments, icon: XCircle, color: 'text-gray-500', bg: 'bg-gray-50', to: '/admin/analytics' },
          { label: 'No-Shows', value: util.noShowAppointments, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50', to: '/admin/analytics' },
          { label: 'Pending Approvals', value: util.pendingAppointments, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50', to: '/admin/analytics' },
        ].map(k => (
          <Link key={k.label} to={k.to} className="stat-card hover:shadow-md transition-shadow group">
            <div className={`w-9 h-9 ${k.bg} rounded-lg flex items-center justify-center`}>
              <k.icon className={`w-4 h-4 ${k.color}`} />
            </div>
            <p className="text-2xl font-bold text-gray-900 mt-2">{k.value ?? '—'}</p>
            <p className="text-xs text-gray-500">{k.label}</p>
            <ArrowRight className="w-3.5 h-3.5 text-gray-300 mt-1 group-hover:translate-x-1 transition-transform" />
          </Link>
        ))}
      </div>

      {/* ── Utilization Progress Bar ── */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            <Activity className="w-4 h-4 text-purple-600" /> System Utilization Rate
          </h3>
          <span className={`text-lg font-bold ${utilizationPct >= 70 ? 'text-emerald-600' : utilizationPct >= 40 ? 'text-amber-600' : 'text-red-600'}`}>
            {utilizationPct}%
          </span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-3">
          <div
            className={`h-3 rounded-full transition-all duration-700 ${utilizationPct >= 70 ? 'bg-emerald-500' : utilizationPct >= 40 ? 'bg-amber-500' : 'bg-red-500'}`}
            style={{ width: `${Math.min(utilizationPct, 100)}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-gray-400 mt-1.5">
          <span>0%</span>
          <span className="text-amber-500">40% — Acceptable</span>
          <span className="text-emerald-500">70% — Good</span>
          <span>100%</span>
        </div>
      </div>

      {/* ── Charts Row ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-600" /> Bookings by Department
          </h3>
          {deptChart.labels.length === 0
            ? <p className="text-center text-gray-400 py-8 text-sm">No department data yet</p>
            : <div style={{ height: 220 }} className="flex items-center justify-center">
                <Doughnut data={deptChart} options={{
                  responsive: true, maintainAspectRatio: false,
                  plugins: { legend: { position: 'bottom', labels: { font: { size: 11 }, padding: 12 } } }
                }} />
              </div>
          }
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-blue-600" /> Appointment Status Breakdown
          </h3>
          <div style={{ height: 220 }}>
            <Bar data={statusChart} options={{
              responsive: true, maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: {
                x: { grid: { display: false } },
                y: { beginAtZero: true, grid: { color: '#f1f5f9' } }
              }
            }} />
          </div>
        </div>
      </div>

      {/* ── No-show Leaders + Recent Bookings ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* No-show ranking */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500" /> No-Show Rate by Faculty
            </h3>
            <Link to="/admin/analytics" className="text-xs text-blue-600 hover:underline">Full report →</Link>
          </div>
          {noShowStats.length === 0
            ? <p className="text-center text-gray-400 py-6 text-sm">No data yet</p>
            : <div className="space-y-3">
                {noShowStats.map((s, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500 flex-shrink-0">
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between mb-1">
                        <span className="text-xs font-semibold text-gray-800 truncate">{s.facultyName || 'N/A'}</span>
                        <span className={`text-xs font-bold ml-2 ${s.noShowRate > 20 ? 'text-red-600' : 'text-emerald-600'}`}>
                          {s.noShowRate.toFixed(1)}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-1.5">
                        <div
                          className={`h-1.5 rounded-full ${s.noShowRate > 20 ? 'bg-red-500' : 'bg-emerald-500'}`}
                          style={{ width: `${Math.min(s.noShowRate, 100)}%` }}
                        />
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">{s.department} · {s.total} total · {s.noShows} no-shows</p>
                    </div>
                  </div>
                ))}
              </div>
          }
        </div>

        {/* Recent bookings */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-600" /> Recent Bookings
            </h3>
            <Link to="/admin/analytics" className="text-xs text-blue-600 hover:underline">See all →</Link>
          </div>
          {!overview.recentBookings?.length
            ? <p className="text-center text-gray-400 py-6 text-sm">No bookings yet</p>
            : <div className="divide-y divide-gray-50">
                {overview.recentBookings.map(b => (
                  <div key={b._id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{b.studentId?.name}</p>
                      <p className="text-xs text-gray-400 truncate">
                        {b.facultyId?.name} · {b.reason?.substring(0, 40)}{b.reason?.length > 40 ? '…' : ''}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <StatusBadge status={b.status} />
                      <p className="text-xs text-gray-400 mt-1">{format(new Date(b.createdAt), 'MMM d, HH:mm')}</p>
                    </div>
                  </div>
                ))}
              </div>
          }
        </div>
      </div>

      {/* ── Recently Registered Students ── */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-600" /> Recently Registered Students
          </h3>
          <Link to="/admin/users" className="text-xs text-blue-600 hover:underline flex items-center gap-1">
            Manage all <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        {users.length === 0
          ? <p className="text-center text-gray-400 py-4 text-sm">No students registered yet</p>
          : <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-400 font-semibold uppercase tracking-wide border-b border-gray-100">
                    <th className="pb-2 pr-4">Name</th>
                    <th className="pb-2 pr-4">University ID</th>
                    <th className="pb-2 pr-4">Department</th>
                    <th className="pb-2 pr-4">Flags</th>
                    <th className="pb-2">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {users.map(u => (
                    <tr key={u._id} className="hover:bg-gray-50">
                      <td className="py-2.5 pr-4">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 font-bold text-xs flex-shrink-0">
                            {u.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                          </div>
                          <span className="font-medium text-gray-900">{u.name}</span>
                        </div>
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs text-gray-500">{u.universityId}</td>
                      <td className="py-2.5 pr-4 text-gray-500 text-xs">{u.department}</td>
                      <td className="py-2.5 pr-4">
                        <div className="flex gap-1 flex-wrap">
                          {u.finalYearStatus && <span className="badge bg-orange-100 text-orange-700">Final Yr</span>}
                          {u.academicProbation && <span className="badge bg-red-100 text-red-700">Probation</span>}
                          {u.scholarshipDeadline && <span className="badge bg-yellow-100 text-yellow-700">Scholarship</span>}
                          {u.noShowCount > 0 && <span className="badge bg-red-50 text-red-500">{u.noShowCount} NS</span>}
                          {!u.finalYearStatus && !u.academicProbation && !u.scholarshipDeadline && u.noShowCount === 0 &&
                            <span className="text-xs text-gray-300">—</span>}
                        </div>
                      </td>
                      <td className="py-2.5 text-xs text-gray-400">
                        {format(new Date(u.createdAt), 'MMM d, yyyy')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
        }
      </div>

      {/* ── Quick Navigation ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { to: '/admin/users', label: 'User Management', desc: 'Edit roles, flags, activate/deactivate accounts', icon: Users, color: 'bg-blue-600' },
          { to: '/admin/analytics', label: 'System Analytics', desc: 'Peak hours, no-show rates, CSV export', icon: BarChart3, color: 'bg-purple-600' },
          { to: '/admin/audit', label: 'Audit Logs', desc: 'Full timestamped trail of every system action', icon: Shield, color: 'bg-slate-700' },
        ].map(l => (
          <Link key={l.to} to={l.to} className="card p-5 flex items-center gap-4 hover:shadow-md transition-shadow group">
            <div className={`w-10 h-10 ${l.color} rounded-lg flex items-center justify-center flex-shrink-0`}>
              <l.icon className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm text-gray-900">{l.label}</p>
              <p className="text-xs text-gray-400">{l.desc}</p>
            </div>
            <ArrowRight className="w-4 h-4 text-gray-300 ml-auto group-hover:translate-x-1 transition-transform" />
          </Link>
        ))}
      </div>

    </div>
  );
}