import { useState, useEffect } from 'react';
import api from '../../services/api';
import { format } from 'date-fns';
import { Shield, Search, ChevronLeft, ChevronRight, Loader2, Filter } from 'lucide-react';
import toast from 'react-hot-toast';

const ACTION_COLORS = {
  USER_LOGIN:'bg-blue-100 text-blue-700', USER_REGISTER:'bg-emerald-100 text-emerald-700',
  USER_LOGOUT:'bg-gray-100 text-gray-600', USER_DEACTIVATE:'bg-red-100 text-red-700',
  USER_ACTIVATE:'bg-green-100 text-green-700', USER_UPDATE:'bg-sky-100 text-sky-700',
  APPOINTMENT_BOOK:'bg-indigo-100 text-indigo-700', APPOINTMENT_CANCEL:'bg-red-100 text-red-700',
  APPOINTMENT_APPROVE:'bg-emerald-100 text-emerald-700', APPOINTMENT_REJECT:'bg-orange-100 text-orange-700',
  APPOINTMENT_COMPLETE:'bg-teal-100 text-teal-700', APPOINTMENT_NO_SHOW:'bg-red-100 text-red-700',
  APPOINTMENT_CHECKIN:'bg-cyan-100 text-cyan-700', SLOT_CREATE:'bg-purple-100 text-purple-700',
  SLOT_BLOCK:'bg-amber-100 text-amber-700', SLOT_DELETE:'bg-red-100 text-red-700',
  REVIEW_SUBMIT:'bg-yellow-100 text-yellow-700', REPORT_EXPORT:'bg-slate-100 text-slate-700',
};

const ACTIONS = ['all','USER_LOGIN','USER_REGISTER','APPOINTMENT_BOOK','APPOINTMENT_CANCEL','APPOINTMENT_APPROVE','APPOINTMENT_NO_SHOW','SLOT_CREATE','SLOT_BLOCK'];

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [actionFilter, setActionFilter] = useState('all');
  const [expanded, setExpanded] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 20 });
      if (actionFilter !== 'all') params.append('action', actionFilter);
      const res = await api.get(`/analytics/audit-logs?${params}`);
      setLogs(res.data.logs);
      setPages(res.data.pages);
      setTotal(res.data.total);
    } catch { toast.error('Failed to load audit logs'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [page, actionFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Shield className="w-6 h-6 text-slate-700" /> Audit Logs
        </h1>
        <p className="text-sm text-gray-500 mt-1">{total} total log entries — all system activity</p>
      </div>

      {/* Action filter */}
      <div className="flex gap-2 flex-wrap">
        {ACTIONS.map(a => (
          <button key={a} onClick={() => { setActionFilter(a); setPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border
              ${actionFilter===a ? 'bg-slate-700 text-white border-slate-700' : 'bg-white text-gray-600 border-gray-200 hover:border-slate-400'}`}>
            {a==='all' ? 'All Actions' : a.replace('_',' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div>
      ) : logs.length === 0 ? (
        <div className="card p-12 text-center">
          <Shield className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400">No audit logs found</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="divide-y divide-gray-50">
            {logs.map(log => (
              <div key={log._id} className="px-4 py-3 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between gap-3 cursor-pointer"
                  onClick={() => setExpanded(expanded===log._id ? null : log._id)}>
                  <div className="flex items-center gap-3 min-w-0">
                    {/* User avatar */}
                    <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center text-slate-600 font-bold text-xs flex-shrink-0">
                      {log.userId?.name?.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase() || '?'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium text-gray-900">{log.userId?.name || 'Unknown'}</p>
                        <span className={`badge text-xs ${ACTION_COLORS[log.action] || 'bg-gray-100 text-gray-600'}`}>
                          {log.action.replace(/_/g,' ')}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400">{log.userId?.email} · {log.entity}</p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs text-gray-400 whitespace-nowrap">
                      {format(new Date(log.createdAt), 'MMM d, yyyy')}
                    </p>
                    <p className="text-xs text-gray-300">
                      {format(new Date(log.createdAt), 'HH:mm:ss')}
                    </p>
                  </div>
                </div>

                {/* Expanded details */}
                {expanded === log._id && log.details && Object.keys(log.details).length > 0 && (
                  <div className="mt-2 ml-11 bg-gray-50 rounded-lg p-3">
                    <p className="text-xs text-gray-400 mb-1 font-semibold uppercase tracking-wide">Details</p>
                    <pre className="text-xs text-gray-600 whitespace-pre-wrap font-mono">
                      {JSON.stringify(log.details, null, 2)}
                    </pre>
                    {log.ipAddress && (
                      <p className="text-xs text-gray-400 mt-1">IP: {log.ipAddress}</p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Pagination */}
          {pages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 bg-gray-50">
              <p className="text-xs text-gray-500">Page {page} of {pages} · {total} entries</p>
              <div className="flex gap-2">
                <button onClick={() => setPage(p=>Math.max(1,p-1))} disabled={page===1}
                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 hover:bg-white disabled:opacity-40">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button onClick={() => setPage(p=>Math.min(pages,p+1))} disabled={page===pages}
                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 hover:bg-white disabled:opacity-40">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
