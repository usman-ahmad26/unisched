import { useState, useEffect } from 'react';
import api from '../../services/api';
import { format, subDays, subMonths, startOfMonth, endOfMonth } from 'date-fns';
import {
  FileText, Download, Loader2, BarChart3,
  AlertTriangle, Clock, Users, CheckCircle,
  TrendingUp, Calendar, Filter
} from 'lucide-react';
import toast from 'react-hot-toast';

const REPORT_TYPES = [
  {
    id: 'utilization',
    label: 'Utilization Report',
    desc: 'Overall appointment completion, no-show, and cancellation rates',
    icon: TrendingUp,
    color: 'text-blue-600',
    bg: 'bg-blue-50'
  },
  {
    id: 'noshow',
    label: 'No-Show Report',
    desc: 'Faculty-wise no-show rates and penalty statistics',
    icon: AlertTriangle,
    color: 'text-red-600',
    bg: 'bg-red-50'
  },
  {
    id: 'peak',
    label: 'Peak Hours Report',
    desc: 'Busiest office hours across all departments',
    icon: Clock,
    color: 'text-amber-600',
    bg: 'bg-amber-50'
  },
  {
    id: 'department',
    label: 'Department Report',
    desc: 'Booking volume and completion rates by department',
    icon: BarChart3,
    color: 'text-purple-600',
    bg: 'bg-purple-50'
  },
  {
    id: 'students',
    label: 'Student Activity Report',
    desc: 'Most active students, no-show offenders, priority flags',
    icon: Users,
    color: 'text-emerald-600',
    bg: 'bg-emerald-50'
  },
  {
    id: 'full',
    label: 'Full System Report',
    desc: 'All of the above combined into one export',
    icon: FileText,
    color: 'text-indigo-600',
    bg: 'bg-indigo-50'
  }
];

const DATE_PRESETS = [
  { label: 'Last 7 Days', getValue: () => ({ from: format(subDays(new Date(), 7), 'yyyy-MM-dd'), to: format(new Date(), 'yyyy-MM-dd') }) },
  { label: 'Last 30 Days', getValue: () => ({ from: format(subDays(new Date(), 30), 'yyyy-MM-dd'), to: format(new Date(), 'yyyy-MM-dd') }) },
  { label: 'This Month', getValue: () => ({ from: format(startOfMonth(new Date()), 'yyyy-MM-dd'), to: format(endOfMonth(new Date()), 'yyyy-MM-dd') }) },
  { label: 'Last 3 Months', getValue: () => ({ from: format(subMonths(new Date(), 3), 'yyyy-MM-dd'), to: format(new Date(), 'yyyy-MM-dd') }) },
  { label: 'All Time', getValue: () => ({ from: '2024-01-01', to: format(new Date(), 'yyyy-MM-dd') }) },
];

export default function ReportGeneration() {
  const [selectedType, setSelectedType] = useState('full');
  const [dateRange, setDateRange] = useState({
    from: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    to: format(new Date(), 'yyyy-MM-dd')
  });
  const [format_, setFormat_] = useState('csv');
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  // Load preview data
  useEffect(() => {
    loadPreview();
  }, [selectedType, dateRange]);

  const loadPreview = async () => {
    setLoadingPreview(true);
    try {
      const [util, noShow, peak, overview] = await Promise.all([
        api.get(`/analytics/utilization?startDate=${dateRange.from}&endDate=${dateRange.to}`),
        api.get('/analytics/no-show-rates'),
        api.get('/analytics/peak-hours'),
        api.get('/analytics/overview')
      ]);
      setPreview({
        util: util.data.summary,
        noShow: noShow.data.stats,
        peak: peak.data.peakHours,
        dept: overview.data.departmentStats
      });
    } catch {
      toast.error('Failed to load preview');
    } finally {
      setLoadingPreview(false);
    }
  };

  const buildCSV = () => {
    if (!preview) return '';
    const { util, noShow, peak, dept } = preview;
    const lines = [];
    const ts = format(new Date(), 'PPpp');

    lines.push(['UNISCHED SYSTEM REPORT']);
    lines.push([`Generated: ${ts}`]);
    lines.push([`Date Range: ${dateRange.from} to ${dateRange.to}`]);
    lines.push([`Report Type: ${REPORT_TYPES.find(r => r.id === selectedType)?.label}`]);
    lines.push([]);

    if (['utilization', 'full'].includes(selectedType)) {
      lines.push(['── UTILIZATION SUMMARY ──']);
      lines.push(['Metric', 'Value']);
      lines.push(['Total Appointments', util.totalAppointments]);
      lines.push(['Completed', util.completedAppointments]);
      lines.push(['Pending', util.pendingAppointments]);
      lines.push(['Cancelled', util.cancelledAppointments]);
      lines.push(['No-Shows', util.noShowAppointments]);
      lines.push(['Utilization Rate', `${util.utilizationRate}%`]);
      lines.push(['Total Students', util.totalStudents]);
      lines.push(['Total Faculty', util.totalFaculty]);
      lines.push([]);
    }

    if (['noshow', 'full'].includes(selectedType) && noShow.length > 0) {
      lines.push(['── NO-SHOW RATES BY FACULTY ──']);
      lines.push(['Faculty Name', 'Department', 'Total', 'Completed', 'No-Shows', 'No-Show Rate (%)']);
      noShow.forEach(s => {
        lines.push([
          s.facultyName || 'N/A',
          s.department || 'N/A',
          s.total,
          s.completed,
          s.noShows,
          s.noShowRate.toFixed(2)
        ]);
      });
      lines.push([]);
    }

    if (['peak', 'full'].includes(selectedType) && peak.length > 0) {
      lines.push(['── PEAK OFFICE HOURS ──']);
      lines.push(['Hour', 'Appointment Count']);
      [...peak]
        .sort((a, b) => parseInt(a.hour) - parseInt(b.hour))
        .forEach(p => lines.push([`${p.hour}:00`, p.count]));
      lines.push([]);
    }

    if (['department', 'full'].includes(selectedType) && dept?.length > 0) {
      lines.push(['── BOOKINGS BY DEPARTMENT ──']);
      lines.push(['Department', 'Total Bookings']);
      dept.forEach(d => lines.push([d._id, d.count]));
      lines.push([]);
    }

    return lines.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
  };

  const buildHTML = () => {
    if (!preview) return '';
    const { util, noShow, peak, dept } = preview;
    const ts = format(new Date(), 'PPpp');
    const reportLabel = REPORT_TYPES.find(r => r.id === selectedType)?.label;

    return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8"/>
<title>UniSched Report</title>
<style>
  body{font-family:Arial,sans-serif;margin:0;padding:0;color:#1f2937;background:#f9fafb}
  .header{background:#1a56db;color:white;padding:32px 40px}
  .header h1{margin:0;font-size:28px}
  .header p{margin:6px 0 0;opacity:0.8;font-size:14px}
  .content{padding:32px 40px}
  .meta{background:#f0f7ff;border-radius:8px;padding:16px 20px;margin-bottom:24px;font-size:13px;color:#374151}
  .meta span{margin-right:24px}
  .section{margin-bottom:32px}
  .section h2{font-size:16px;font-weight:700;color:#1a56db;border-bottom:2px solid #dbeafe;padding-bottom:8px;margin-bottom:16px}
  .kpi-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:24px}
  .kpi{background:white;border:1px solid #e5e7eb;border-radius:8px;padding:16px;text-align:center}
  .kpi-val{font-size:28px;font-weight:800;color:#1a56db}
  .kpi-label{font-size:12px;color:#6b7280;margin-top:4px}
  table{width:100%;border-collapse:collapse;font-size:13px}
  th{background:#f3f4f6;text-align:left;padding:10px 12px;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#6b7280}
  td{padding:10px 12px;border-bottom:1px solid #f3f4f6}
  tr:hover td{background:#fafafa}
  .rate-high{color:#dc2626;font-weight:700}
  .rate-ok{color:#059669;font-weight:700}
  .footer{background:#f3f4f6;padding:16px 40px;font-size:12px;color:#9ca3af;text-align:center}
</style>
</head>
<body>
<div class="header">
  <h1>UniSched — ${reportLabel}</h1>
  <p>Beaconhouse National University, Lahore · CSC-328 Software Engineering</p>
</div>
<div class="content">
  <div class="meta">
    <span>📅 Generated: ${ts}</span>
    <span>📆 Period: ${dateRange.from} to ${dateRange.to}</span>
    <span>📊 Report: ${reportLabel}</span>
  </div>

  ${['utilization','full'].includes(selectedType) ? `
  <div class="section">
    <h2>Utilization Summary</h2>
    <div class="kpi-grid">
      <div class="kpi"><div class="kpi-val">${util.totalAppointments}</div><div class="kpi-label">Total Appointments</div></div>
      <div class="kpi"><div class="kpi-val" style="color:#059669">${util.completedAppointments}</div><div class="kpi-label">Completed</div></div>
      <div class="kpi"><div class="kpi-val" style="color:#dc2626">${util.noShowAppointments}</div><div class="kpi-label">No-Shows</div></div>
      <div class="kpi"><div class="kpi-val">${util.utilizationRate}%</div><div class="kpi-label">Utilization Rate</div></div>
    </div>
    <table>
      <thead><tr><th>Metric</th><th>Value</th></tr></thead>
      <tbody>
        <tr><td>Pending Appointments</td><td>${util.pendingAppointments}</td></tr>
        <tr><td>Cancelled Appointments</td><td>${util.cancelledAppointments}</td></tr>
        <tr><td>Total Students</td><td>${util.totalStudents}</td></tr>
        <tr><td>Total Faculty</td><td>${util.totalFaculty}</td></tr>
      </tbody>
    </table>
  </div>` : ''}

  ${['noshow','full'].includes(selectedType) && noShow.length > 0 ? `
  <div class="section">
    <h2>No-Show Rates by Faculty</h2>
    <table>
      <thead><tr><th>Faculty</th><th>Department</th><th>Total</th><th>Completed</th><th>No-Shows</th><th>Rate</th></tr></thead>
      <tbody>
        ${noShow.map(s => `
        <tr>
          <td>${s.facultyName || 'N/A'}</td>
          <td>${s.department || '—'}</td>
          <td>${s.total}</td>
          <td>${s.completed}</td>
          <td>${s.noShows}</td>
          <td class="${s.noShowRate > 20 ? 'rate-high' : 'rate-ok'}">${s.noShowRate.toFixed(1)}%</td>
        </tr>`).join('')}
      </tbody>
    </table>
  </div>` : ''}

  ${['peak','full'].includes(selectedType) && peak.length > 0 ? `
  <div class="section">
    <h2>Peak Office Hours</h2>
    <table>
      <thead><tr><th>Hour</th><th>Appointment Count</th></tr></thead>
      <tbody>
        ${[...peak].sort((a,b)=>parseInt(a.hour)-parseInt(b.hour))
          .map(p => `<tr><td>${p.hour}:00</td><td>${p.count}</td></tr>`).join('')}
      </tbody>
    </table>
  </div>` : ''}

  ${['department','full'].includes(selectedType) && dept?.length > 0 ? `
  <div class="section">
    <h2>Bookings by Department</h2>
    <table>
      <thead><tr><th>Department</th><th>Total Bookings</th></tr></thead>
      <tbody>
        ${dept.map(d => `<tr><td>${d._id}</td><td>${d.count}</td></tr>`).join('')}
      </tbody>
    </table>
  </div>` : ''}

</div>
<div class="footer">
  <p>UniSched · Beaconhouse National University, Lahore · CSC-328 Project · Generated ${ts}</p>
</div>
</body>
</html>`;
  };

  const handleGenerate = () => {
    if (!preview) { toast.error('Data not loaded yet'); return; }
    setLoading(true);
    try {
      const reportLabel = REPORT_TYPES.find(r => r.id === selectedType)?.label.replace(/\s+/g, '_');
      const dateStr = format(new Date(), 'yyyy-MM-dd');

      if (format_ === 'csv') {
        const csv = buildCSV();
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `UniSched_${reportLabel}_${dateStr}.csv`;
        a.click();
        toast.success('CSV report downloaded!');
      } else {
        const html = buildHTML();
        const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `UniSched_${reportLabel}_${dateStr}.html`;
        a.click();
        toast.success('HTML report downloaded! Open in browser to print as PDF.');
      }
    } catch (err) {
      toast.error('Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    if (!preview) return;
    const html = buildHTML();
    const win = window.open('', '_blank');
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Report Generation</h1>
        <p className="text-sm text-gray-500 mt-1">
          Generate and export system reports in CSV or HTML format
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left — Configuration */}
        <div className="lg:col-span-1 space-y-4">

          {/* Report Type */}
          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-600" /> Report Type
            </h3>
            <div className="space-y-2">
              {REPORT_TYPES.map(r => (
                <button key={r.id} onClick={() => setSelectedType(r.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all
                    ${selectedType === r.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'}`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 ${r.bg} rounded-lg flex items-center justify-center flex-shrink-0`}>
                      <r.icon className={`w-4 h-4 ${r.color}`} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{r.label}</p>
                      <p className="text-xs text-gray-400">{r.desc}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Date Range */}
          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" /> Date Range
            </h3>
            <div className="flex gap-2 flex-wrap mb-3">
              {DATE_PRESETS.map(p => (
                <button key={p.label} onClick={() => setDateRange(p.getValue())}
                  className="px-2.5 py-1 text-xs font-medium bg-gray-100 hover:bg-blue-100 hover:text-blue-700 rounded-lg transition-colors">
                  {p.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">From</label>
                <input type="date" className="input text-xs"
                  value={dateRange.from}
                  onChange={e => setDateRange(p => ({ ...p, from: e.target.value }))} />
              </div>
              <div>
                <label className="label">To</label>
                <input type="date" className="input text-xs"
                  value={dateRange.to}
                  onChange={e => setDateRange(p => ({ ...p, to: e.target.value }))} />
              </div>
            </div>
          </div>

          {/* Export Format */}
          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Download className="w-4 h-4 text-emerald-600" /> Export Format
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { id: 'csv', label: 'CSV', desc: 'Excel / Sheets', icon: '📊' },
                { id: 'html', label: 'HTML', desc: 'Print as PDF', icon: '🖨️' }
              ].map(f => (
                <button key={f.id} onClick={() => setFormat_(f.id)}
                  className={`p-3 rounded-xl border text-center transition-all
                    ${format_ === f.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-blue-300'}`}>
                  <p className="text-xl">{f.icon}</p>
                  <p className="text-sm font-bold text-gray-900 mt-1">{f.label}</p>
                  <p className="text-xs text-gray-400">{f.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Generate Buttons */}
          <div className="space-y-2">
            <button onClick={handleGenerate} disabled={loading || loadingPreview || !preview}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3">
              {loading
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</>
                : <><Download className="w-4 h-4" /> Download {format_.toUpperCase()} Report</>}
            </button>
            <button onClick={handlePrint} disabled={loadingPreview || !preview}
              className="btn-secondary w-full flex items-center justify-center gap-2 py-2.5">
              🖨️ Open & Print Report
            </button>
          </div>
        </div>

        {/* Right — Preview */}
        <div className="lg:col-span-2 space-y-4">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-purple-600" /> Report Preview
              </h3>
              {loadingPreview && <Loader2 className="w-4 h-4 animate-spin text-blue-600" />}
            </div>

            {/* Report header */}
            <div className="bg-blue-600 text-white rounded-xl p-4 mb-4">
              <h2 className="font-bold text-lg">UniSched — {REPORT_TYPES.find(r => r.id === selectedType)?.label}</h2>
              <p className="text-blue-200 text-xs mt-1">
                Beaconhouse National University, Lahore · {dateRange.from} to {dateRange.to}
              </p>
              <p className="text-blue-200 text-xs">Generated: {format(new Date(), 'PPpp')}</p>
            </div>

            {loadingPreview ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              </div>
            ) : !preview ? (
              <p className="text-center text-gray-400 py-8">No data available</p>
            ) : (
              <div className="space-y-5">

                {/* Utilization */}
                {['utilization', 'full'].includes(selectedType) && (
                  <div>
                    <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wide mb-3 flex items-center gap-2">
                      <TrendingUp className="w-3.5 h-3.5 text-blue-600" /> Utilization Summary
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[
                        { label: 'Total', value: preview.util.totalAppointments, color: 'text-blue-600' },
                        { label: 'Completed', value: preview.util.completedAppointments, color: 'text-emerald-600' },
                        { label: 'No-Shows', value: preview.util.noShowAppointments, color: 'text-red-600' },
                        { label: 'Rate', value: `${preview.util.utilizationRate}%`, color: 'text-purple-600' },
                      ].map(s => (
                        <div key={s.label} className="bg-gray-50 rounded-lg p-3 text-center">
                          <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* No-show table */}
                {['noshow', 'full'].includes(selectedType) && preview.noShow?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wide mb-3 flex items-center gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-red-500" /> No-Show Rates
                    </h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-left text-gray-400 font-semibold uppercase border-b border-gray-100">
                            <th className="pb-2">Faculty</th>
                            <th className="pb-2">Dept</th>
                            <th className="pb-2 text-right">Total</th>
                            <th className="pb-2 text-right">No-Shows</th>
                            <th className="pb-2 text-right">Rate</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {preview.noShow.map((s, i) => (
                            <tr key={i}>
                              <td className="py-2 font-medium">{s.facultyName || 'N/A'}</td>
                              <td className="py-2 text-gray-400">{s.department || '—'}</td>
                              <td className="py-2 text-right">{s.total}</td>
                              <td className="py-2 text-right text-red-600">{s.noShows}</td>
                              <td className="py-2 text-right">
                                <span className={`font-bold ${s.noShowRate > 20 ? 'text-red-600' : 'text-emerald-600'}`}>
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

                {/* Peak hours */}
                {['peak', 'full'].includes(selectedType) && preview.peak?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wide mb-3 flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-amber-500" /> Peak Office Hours
                    </h4>
                    <div className="flex gap-2 flex-wrap">
                      {[...preview.peak]
                        .sort((a, b) => parseInt(a.hour) - parseInt(b.hour))
                        .map(p => (
                          <div key={p.hour} className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-center min-w-[60px]">
                            <p className="text-sm font-bold text-amber-700">{p.count}</p>
                            <p className="text-xs text-amber-500">{p.hour}:00</p>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {/* Department */}
                {['department', 'full'].includes(selectedType) && preview.dept?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wide mb-3 flex items-center gap-2">
                      <BarChart3 className="w-3.5 h-3.5 text-purple-600" /> Bookings by Department
                    </h4>
                    <div className="space-y-2">
                      {preview.dept.map((d, i) => {
                        const max = Math.max(...preview.dept.map(x => x.count));
                        return (
                          <div key={i} className="flex items-center gap-3">
                            <span className="text-xs text-gray-600 w-32 truncate">{d._id}</span>
                            <div className="flex-1 bg-gray-100 rounded-full h-2">
                              <div className="h-2 bg-purple-500 rounded-full"
                                style={{ width: `${(d.count / max) * 100}%` }} />
                            </div>
                            <span className="text-xs font-bold text-gray-700 w-6 text-right">{d.count}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Student activity */}
                {['students', 'full'].includes(selectedType) && (
                  <div>
                    <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wide mb-3 flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-emerald-600" /> System Users
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-blue-50 rounded-lg p-3 text-center">
                        <p className="text-xl font-bold text-blue-600">{preview.util.totalStudents}</p>
                        <p className="text-xs text-gray-500">Active Students</p>
                      </div>
                      <div className="bg-emerald-50 rounded-lg p-3 text-center">
                        <p className="text-xl font-bold text-emerald-600">{preview.util.totalFaculty}</p>
                        <p className="text-xs text-gray-500">Faculty Members</p>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}