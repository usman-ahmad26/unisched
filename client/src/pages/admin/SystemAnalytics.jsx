import { useState, useEffect } from 'react';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import api from '../../services/api';
import { BarChart3, TrendingUp, AlertTriangle, Clock, Users, Download, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Title, Tooltip, Legend, Filler);

const OPT = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } }, y: { beginAtZero: true, grid: { color: '#f1f5f9' } } } };

export default function SystemAnalytics() {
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

  const handleExport = () => {
    if (!data) return;
    const rows = [
      ['Metric', 'Value'],
      ['Total Appointments', data.util.totalAppointments],
      ['Completed', data.util.completedAppointments],
      ['Cancelled', data.util.cancelledAppointments],
      ['No-Shows', data.util.noShowAppointments],
      ['Pending', data.util.pendingAppointments],
      ['Utilization Rate', `${data.util.utilizationRate}%`],
      ['Total Students', data.util.totalStudents],
      ['Total Faculty', data.util.totalFaculty],
      [],
      ['Peak Hours', ''],
      ...data.peak.map(p => [`${p.hour}:00`, p.count]),
      [],
      ['Department Stats', ''],
      ...data.overview.departmentStats?.map(d => [d._id, d.count]) || []
    ];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `unisched-analytics-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    toast.success('Analytics exported as CSV!');
  };

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div>;
  if (!data) return null;
  const { overview, peak, noShow, util } = data;

  const peakSorted = [...peak].sort((a,b) => parseInt(a.hour)-parseInt(b.hour));
  const peakChart = {
    labels: peakSorted.map(p => `${p.hour}:00`),
    datasets: [{ data: peakSorted.map(p => p.count), backgroundColor: '#3b82f6', borderRadius: 6 }]
  };

  const statusChart = {
    labels: ['Completed','Pending','No-Show','Cancelled'],
    datasets: [{ data: [util.completedAppointments,util.pendingAppointments,util.noShowAppointments,util.cancelledAppointments],
      backgroundColor: ['#10b981','#f59e0b','#ef4444','#94a3b8'], borderWidth: 0 }]
  };

  const deptChart = {
    labels: overview.departmentStats?.map(d => d._id) || [],
    datasets: [{ data: overview.departmentStats?.map(d => d.count) || [],
      backgroundColor: '#8b5cf6', borderRadius: 6, borderSkipped: false }]
  };

  const kpis = [
    { label: 'Total Appointments', value: util.totalAppointments, icon: BarChart3, color:'text-blue-600', bg:'bg-blue-50' },
    { label: 'Utilization Rate', value: `${util.utilizationRate}%`, icon: TrendingUp, color:'text-emerald-600', bg:'bg-emerald-50' },
    { label: 'No-Show Rate', value: util.totalAppointments>0?`${((util.noShowAppointments/util.totalAppointments)*100).toFixed(1)}%`:'0%', icon: AlertTriangle, color:'text-red-600', bg:'bg-red-50' },
    { label: 'Active Users', value: util.totalStudents+util.totalFaculty, icon: Users, color:'text-purple-600', bg:'bg-purple-50' },
    { label: "Today's Bookings", value: overview.upcomingToday, icon: Clock, color:'text-orange-600', bg:'bg-orange-50' },
    { label: 'This Week', value: overview.thisWeek?.total||0, icon: BarChart3, color:'text-indigo-600', bg:'bg-indigo-50' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">System Analytics</h1>
          <p className="text-sm text-gray-500 mt-1">Full platform performance overview</p>
        </div>
        <button onClick={handleExport} className="btn-secondary flex items-center gap-2 text-sm">
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map(k => (
          <div key={k.label} className="stat-card">
            <div className={`w-9 h-9 ${k.bg} rounded-lg flex items-center justify-center`}>
              <k.icon className={`w-4 h-4 ${k.color}`} />
            </div>
            <p className="text-2xl font-bold text-gray-900 mt-2">{k.value}</p>
            <p className="text-xs text-gray-500">{k.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Clock className="w-4 h-4 text-blue-600" /> Peak Office Hours</h3>
          {peakSorted.length===0 ? <p className="text-center text-gray-400 py-8 text-sm">No data yet</p>
            : <div style={{height:220}}><Bar data={peakChart} options={OPT} /></div>}
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><BarChart3 className="w-4 h-4 text-purple-600" /> Status Breakdown</h3>
          <div style={{height:220}} className="flex items-center justify-center">
            <Doughnut data={statusChart} options={{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'bottom',labels:{font:{size:11}}}}}} />
          </div>
        </div>

        <div className="card p-5 lg:col-span-2">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-emerald-600" /> Bookings by Department</h3>
          {deptChart.labels.length===0 ? <p className="text-center text-gray-400 py-8 text-sm">No data yet</p>
            : <div style={{height:220}}><Bar data={deptChart} options={OPT} /></div>}
        </div>
      </div>

      {/* No-show table */}
      {noShow.length > 0 && (
        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-500" /> No-Show Rates by Faculty
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-400 font-semibold uppercase tracking-wide border-b border-gray-100">
                  <th className="pb-3 px-2">Faculty</th>
                  <th className="pb-3 px-2">Department</th>
                  <th className="pb-3 px-2 text-right">Total</th>
                  <th className="pb-3 px-2 text-right">Completed</th>
                  <th className="pb-3 px-2 text-right">No-Shows</th>
                  <th className="pb-3 px-2 text-right">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {noShow.map((s,i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="py-2.5 px-2 font-medium">{s.facultyName||'N/A'}</td>
                    <td className="py-2.5 px-2 text-gray-500 text-xs">{s.department||'—'}</td>
                    <td className="py-2.5 px-2 text-right">{s.total}</td>
                    <td className="py-2.5 px-2 text-right text-emerald-600">{s.completed}</td>
                    <td className="py-2.5 px-2 text-right text-red-600">{s.noShows}</td>
                    <td className="py-2.5 px-2 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-20 bg-gray-100 rounded-full h-1.5">
                          <div className={`h-1.5 rounded-full ${s.noShowRate>20?'bg-red-500':'bg-emerald-500'}`}
                            style={{width:`${Math.min(s.noShowRate,100)}%`}} />
                        </div>
                        <span className={`text-xs font-semibold ${s.noShowRate>20?'text-red-600':'text-emerald-600'}`}>
                          {s.noShowRate.toFixed(1)}%
                        </span>
                      </div>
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
