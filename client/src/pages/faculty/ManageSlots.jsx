import { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Plus, Trash2, Lock, Unlock, Loader2, Clock, Calendar, RefreshCw } from 'lucide-react';
import { format, addDays } from 'date-fns';
import toast from 'react-hot-toast';

const TIME_SLOTS = [
  '08:00','08:30','09:00','09:30','10:00','10:30','11:00','11:30',
  '12:00','12:30','13:00','13:30','14:00','14:30','15:00','15:30',
  '16:00','16:30','17:00','17:30','18:00'
];

export default function ManageSlots() {
  const { user } = useAuth();
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [actioning, setActioning] = useState(null);
  const [form, setForm] = useState({ date: format(addDays(new Date(),1),'yyyy-MM-dd'), startTime:'09:00', endTime:'09:30', maxBookings:1 });

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/slots');
      setSlots(res.data.slots);
    } catch { toast.error('Failed to load slots'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (form.startTime >= form.endTime) { toast.error('End time must be after start time.'); return; }
    try {
      await api.post('/slots', { slots: [form] });
      toast.success('Slot created!');
      setShowForm(false);
      setForm({ date: format(addDays(new Date(),1),'yyyy-MM-dd'), startTime:'09:00', endTime:'09:30', maxBookings:1 });
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to create slot'); }
  };

  const handleBulkCreate = async () => {
    // Create a full week of slots Mon-Fri 9-12
    const slots = [];
    for (let i = 1; i <= 5; i++) {
      const d = format(addDays(new Date(), i), 'yyyy-MM-dd');
      const day = addDays(new Date(), i).getDay();
      if (day === 0 || day === 6) continue;
      ['09:00','09:30','10:00','10:30','11:00','11:30'].forEach((t, idx) => {
        const times = ['09:00','09:30','10:00','10:30','11:00','11:30'];
        slots.push({ date: d, startTime: t, endTime: times[idx+1] || '12:00', maxBookings: 1 });
      });
    }
    try {
      await api.post('/slots', { slots });
      toast.success(`${slots.length} office-hour slots created for the week!`);
      load();
    } catch (err) { toast.error('Bulk create failed'); }
  };

  const handleBlock = async (id) => {
    setActioning(id + 'block');
    try {
      await api.put(`/slots/block/${id}`, { reason: 'Blocked by faculty' });
      toast.success('Slot toggled.');
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
    finally { setActioning(null); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this slot?')) return;
    setActioning(id + 'del');
    try {
      await api.delete(`/slots/${id}`);
      toast.success('Slot deleted.');
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Cannot delete slot with bookings'); }
    finally { setActioning(null); }
  };

  // Group slots by date
  const grouped = slots.reduce((acc, s) => {
    const d = s.date.split('T')[0];
    if (!acc[d]) acc[d] = [];
    acc[d].push(s);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manage Slots</h1>
          <p className="text-sm text-gray-500 mt-1">Set your office hours and availability</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleBulkCreate} className="btn-secondary flex items-center gap-2 text-sm">
            <RefreshCw className="w-4 h-4" /> Create Week
          </button>
          <button onClick={() => setShowForm(p => !p)} className="btn-primary flex items-center gap-2 text-sm">
            <Plus className="w-4 h-4" /> Add Slot
          </button>
        </div>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4">New Office Hour Slot</h3>
          <form onSubmit={handleCreate} className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="label">Date</label>
              <input type="date" className="input" value={form.date} min={format(new Date(),'yyyy-MM-dd')}
                onChange={e => setForm(p => ({...p, date: e.target.value}))} required />
            </div>
            <div>
              <label className="label">Start Time</label>
              <select className="input" value={form.startTime} onChange={e => setForm(p => ({...p, startTime: e.target.value}))}>
                {TIME_SLOTS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="label">End Time</label>
              <select className="input" value={form.endTime} onChange={e => setForm(p => ({...p, endTime: e.target.value}))}>
                {TIME_SLOTS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Max Bookings</label>
              <input type="number" className="input" min={1} max={5} value={form.maxBookings}
                onChange={e => setForm(p => ({...p, maxBookings: parseInt(e.target.value)}))} />
            </div>
            <div className="col-span-2 sm:col-span-4 flex gap-3">
              <button type="submit" className="btn-primary flex items-center gap-2">
                <Plus className="w-4 h-4" /> Create Slot
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Info tip */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-700 flex gap-2">
        <Clock className="w-4 h-4 flex-shrink-0 mt-0.5" />
        <span><strong>Tip:</strong> Click "Create Week" to auto-generate Mon–Fri morning slots for the next 5 days. You can block individual slots for research or meetings without deleting them.</span>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="card p-12 text-center">
          <Calendar className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No slots created yet</p>
          <p className="text-gray-400 text-sm mt-1">Add individual slots or click "Create Week"</p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).sort(([a],[b]) => a.localeCompare(b)).map(([date, daySlots]) => (
            <div key={date} className="card overflow-hidden">
              <div className="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-600" />
                <span className="font-semibold text-sm text-gray-800">
                  {format(new Date(date + 'T12:00:00'), 'EEEE, MMMM d, yyyy')}
                </span>
                <span className="ml-auto text-xs text-gray-400">{daySlots.length} slot{daySlots.length>1?'s':''}</span>
              </div>
              <div className="divide-y divide-gray-50">
                {daySlots.sort((a,b) => a.startTime.localeCompare(b.startTime)).map(slot => (
                  <div key={slot._id} className={`flex items-center gap-4 px-4 py-3 ${slot.isBlocked ? 'bg-red-50' : ''}`}>
                    <div className="flex items-center gap-2 min-w-[100px]">
                      <Clock className="w-3.5 h-3.5 text-gray-400" />
                      <span className="text-sm font-medium text-gray-800">{slot.startTime} – {slot.endTime}</span>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      {slot.isBlocked
                        ? <span className="badge bg-red-100 text-red-700">Blocked</span>
                        : slot.currentBookings >= slot.maxBookings
                        ? <span className="badge bg-gray-100 text-gray-600">Full ({slot.currentBookings}/{slot.maxBookings})</span>
                        : <span className="badge bg-emerald-100 text-emerald-700">Available ({slot.currentBookings}/{slot.maxBookings})</span>
                      }
                    </div>
                    <div className="ml-auto flex gap-2">
                      <button onClick={() => handleBlock(slot._id)} disabled={actioning === slot._id+'block'}
                        title={slot.isBlocked ? 'Unblock' : 'Block'}
                        className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 hover:border-amber-300 hover:bg-amber-50 text-gray-400 hover:text-amber-600 transition-all">
                        {actioning === slot._id+'block' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : slot.isBlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                      </button>
                      <button onClick={() => handleDelete(slot._id)} disabled={actioning === slot._id+'del' || slot.currentBookings > 0}
                        title={slot.currentBookings > 0 ? 'Cannot delete — has bookings' : 'Delete slot'}
                        className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 hover:border-red-300 hover:bg-red-50 text-gray-400 hover:text-red-600 transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                        {actioning === slot._id+'del' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
