import { useState, useEffect } from 'react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  ArcElement, PointElement, LineElement, Title, Tooltip, Legend
} from 'chart.js';
import api from '../../services/api';
import { BarChart3, TrendingUp, AlertTriangle, Clock, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, PointElement, LineElement, Title, Tooltip, Legend);

const CHART_OPTS = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: { x: { grid: { display: false } }, y: { beginAtZero: true, grid: { color: '#f1f5f9' } } }
};

export default function FacultyAnalytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [overview, peak, noShow, util] = await Promise.all([
          api.get('/analytics/overview'),
          api.get('/analytics/peak-hours'),
          api.get('/analytics/no-show-rates'),
          api.get('/analytics/utilization')
        ]);
        setData({ overview: overview.data, peak: peak.data.peakHours, noShow: noShow.data.stats, util: util.data.summary });
      } catch { toast.error('Failed to load analytics'); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div>;
  if (!data) return null;

  const { overview, peak, noShow, util } = data;

  const peakChart = {
    labels: peak.sort((a,b)=>parseInt(a.hour)-parseInt(b.hour)).map(p => `${p.hour}:00`),
    datasets: [{ data: peak.sort((a,b)=>parseInt(a.hour)-parseInt(b.hour)).map(p=>p.count),
      backgroundColor: '#3b82f6', borderRadius: 6 }]
  };

  const statusChart = {
    labels: ['Completed','Pending','No-Show','Cancelled'],
    datasets: [{ data: [util.completedAppointments, util.pendingAppointments, util.noShowAppointments, util.cancelledAppointments],
      backgroundColor: ['#10b981','#f59e0b','#ef4444','#6b7280'], borderWidth: 0 }]
  };

  const myNoShow = noShow[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <p className="text-sm text-gray-500 mt-1">Your appointment performance overview</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total This Week', value: overview.thisWeek?.total || 0, icon: BarChart3, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Completed', value: util.completedAppointments || 0, icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'No-Show Rate', value: `${myNoShow ? myNoShow.noShowRate.toFixed(1) : 0}%`, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Utilization', value: `${util.utilizationRate || 0}%`, icon: Clock, color: 'text-purple-600', bg: 'bg-purple-50' }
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Peak Hours */}
        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-600" /> Peak Office Hours
          </h3>
          {peak.length === 0
            ? <p className="text-center text-gray-400 py-8 text-sm">No data yet</p>
            : <div style={{height:220}}><Bar data={peakChart} options={CHART_OPTS} /></div>
          }
        </div>

        {/* Status breakdown */}
        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-purple-600" /> Appointment Status Breakdown
          </h3>
          <div style={{height:220}} className="flex items-center justify-center">
            <Doughnut data={statusChart} options={{ ...CHART_OPTS, plugins: { legend: { display: true, position:'bottom' } } }} />
          </div>
        </div>
      </div>

      {/* No-show table */}
      {noShow.length > 0 && (
        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-500" /> No-Show Statistics
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-400 font-semibold uppercase tracking-wide">
                  <th className="pb-3">Faculty</th>
                  <th className="pb-3">Department</th>
                  <th className="pb-3 text-right">Total</th>
                  <th className="pb-3 text-right">Completed</th>
                  <th className="pb-3 text-right">No-Shows</th>
                  <th className="pb-3 text-right">No-Show Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {noShow.map((s, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="py-2.5 font-medium">{s.facultyName || 'N/A'}</td>
                    <td className="py-2.5 text-gray-500">{s.department || '—'}</td>
                    <td className="py-2.5 text-right">{s.total}</td>
                    <td className="py-2.5 text-right text-emerald-600">{s.completed}</td>
                    <td className="py-2.5 text-right text-red-600">{s.noShows}</td>
                    <td className="py-2.5 text-right">
                      <span className={`badge ${s.noShowRate > 20 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                        {s.noShowRate.toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
