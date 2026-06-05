import { useState, useEffect } from 'react';
import api from '../../services/api';
import { format } from 'date-fns';
import { CheckCircle, XCircle, Filter, Loader2, Search, User, AlertTriangle, Star } from 'lucide-react';
import toast from 'react-hot-toast';

const StatusBadge = ({ s }) => <span className={`badge badge-${s}`}>{s.replace('-', ' ')}</span>;
const PBadge = ({ p }) => {
  const labels = { 1: 'Critical', 2: 'High', 3: 'Elevated', 4: 'Standard' };
  return <span className={`badge badge-p${p}`}>{labels[p]}</span>;
};

const STATUSES = ['all', 'pending', 'approved', 'completed', 'cancelled', 'no-show'];

// ── Faculty Review Form Component ──
function FacultyReviewForm({ appointmentId, onSubmitted }) {
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!rating) { toast.error('Please select a star rating'); return; }
    setSubmitting(true);
    try {
      await api.post(`/appointments/${appointmentId}/review`, { rating, comment });
      toast.success('Review submitted!');
      onSubmitted();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="border border-amber-200 bg-amber-50 rounded-xl p-3">
      <p className="text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1">
        <Star className="w-3.5 h-3.5 text-amber-500" /> Leave a Review
      </p>
      <div className="flex gap-0.5 mb-2">
        {[1, 2, 3, 4, 5].map(n => (
          <button
            key={n}
            onMouseEnter={() => setHovered(n)}
            onMouseLeave={() => setHovered(0)}
            onClick={() => setRating(n)}
            className="text-2xl transition-transform hover:scale-110 focus:outline-none"
          >
            <span className={(hovered || rating) >= n ? 'text-amber-400' : 'text-gray-300'}>★</span>
          </button>
        ))}
        {rating > 0 && (
          <span className="text-xs text-gray-400 ml-2 self-center">
            {['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'][rating]}
          </span>
        )}
      </div>
      <textarea
        className="input text-xs mb-2"
        rows={2}
        placeholder="Optional comment about how the appointment went..."
        value={comment}
        onChange={e => setComment(e.target.value)}
      />
      <button
        onClick={handleSubmit}
        disabled={submitting || !rating}
        className="w-full text-xs bg-amber-500 hover:bg-amber-600 text-white py-1.5 rounded-lg font-medium transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {submitting
          ? <Loader2 className="w-3 h-3 animate-spin" />
          : <Star className="w-3 h-3" />}
        Submit Review
      </button>
    </div>
  );
}

// ── Main Component ──
export default function FacultyAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [actioning, setActioning] = useState(null);
  const [selected, setSelected] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [upRes, histRes] = await Promise.all([
        api.get('/appointments?limit=100'),
        api.get('/appointments/history')
      ]);
      const all = [...upRes.data.appointments, ...histRes.data.appointments];
      const seen = new Set();
      const deduped = all.filter(a => {
        if (seen.has(a._id)) return false;
        seen.add(a._id);
        return true;
      });
      setAppointments(deduped.sort((a, b) => {
        if (a.queuePriority !== b.queuePriority) return a.queuePriority - b.queuePriority;
        return new Date(a.date) - new Date(b.date);
      }));
    } catch {
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const act = async (id, status) => {
    setActioning(id + status);
    try {
      await api.put(`/appointments/${id}`, { status });
      toast.success(`Appointment marked as ${status}`);
      if (selected?._id === id) setSelected(p => ({ ...p, status }));
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Action failed');
    } finally {
      setActioning(null);
    }
  };

  const filtered = appointments
    .filter(a => filter === 'all' || a.status === filter)
    .filter(a => !search ||
      a.studentId?.name?.toLowerCase().includes(search.toLowerCase()) ||
      a.studentId?.universityId?.toLowerCase().includes(search.toLowerCase())
    );

  const counts = STATUSES.reduce((acc, s) => {
    acc[s] = s === 'all'
      ? appointments.length
      : appointments.filter(a => a.status === s).length;
    return acc;
  }, {});

  const hasReviewed = (apt, role) => apt.reviews?.some(r => r.authorRole === role);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
        <p className="text-sm text-gray-500 mt-1">Sorted by queue priority, then date</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            className="input pl-9"
            placeholder="Search by name or ID…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {STATUSES.map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all border
                ${filter === s
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'}`}>
              {s === 'all' ? 'All' : s.replace('-', ' ')} ({counts[s] || 0})
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <User className="w-10 h-10 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No appointments found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

          {/* Appointment List */}
          <div className="lg:col-span-2 space-y-2">
            {filtered.map(apt => (
              <div
                key={apt._id}
                onClick={() => setSelected(apt)}
                className={`card p-4 cursor-pointer hover:shadow-md transition-all
                  ${selected?._id === apt._id ? 'ring-2 ring-blue-500' : ''}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 font-bold text-xs flex-shrink-0">
                      {apt.studentId?.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-gray-900">{apt.studentId?.name}</p>
                      <p className="text-xs text-gray-400">{apt.studentId?.universityId}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <StatusBadge s={apt.status} />
                    <PBadge p={apt.queuePriority} />
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
                  <span>{format(new Date(apt.date), 'MMM d, yyyy')} · {apt.startTime}–{apt.endTime}</span>
                  <div className="flex items-center gap-2">
                    {apt.checkedIn && <span className="text-emerald-600 font-medium">✓ Checked in</span>}
                    {apt.reviews?.length > 0 && (
                      <span className="text-amber-500 font-medium flex items-center gap-0.5">
                        <Star className="w-3 h-3 fill-amber-400" /> {apt.reviews.length} review{apt.reviews.length > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Detail Panel */}
          <div className="card p-5 h-fit lg:sticky lg:top-4 overflow-y-auto max-h-[85vh]">
            {!selected ? (
              <div className="text-center py-10">
                <Filter className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                <p className="text-gray-400 text-sm">Click an appointment to view details</p>
              </div>
            ) : (
              <div className="space-y-4">

                {/* Student info */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    {selected.studentId?.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-bold text-gray-900">{selected.studentId?.name}</p>
                    <p className="text-xs text-gray-500">{selected.studentId?.universityId}</p>
                  </div>
                </div>

                {/* Details */}
                <div className="space-y-0 text-sm">
                  {[
                    ['Date', format(new Date(selected.date), 'EEEE, MMM d, yyyy')],
                    ['Time', `${selected.startTime} – ${selected.endTime}`],
                    ['Status', selected.status],
                    ['Priority', `P${selected.queuePriority}`],
                    ['Department', selected.department],
                    ['Checked In', selected.checkedIn ? 'Yes ✓' : 'No'],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between py-1.5 border-b border-gray-50">
                      <span className="text-gray-500">{k}</span>
                      <span className="font-medium text-gray-800 capitalize">{v}</span>
                    </div>
                  ))}
                </div>

                {/* Reason */}
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-400 mb-1">Reason for Visit</p>
                  <p className="text-sm text-gray-800">{selected.reason}</p>
                </div>

                {/* Existing Reviews */}
                {selected.reviews?.length > 0 && (
                  <div className="bg-amber-50 border border-amber-100 rounded-lg p-3">
                    <p className="text-xs font-semibold text-gray-600 mb-2">
                      Reviews ({selected.reviews.length})
                    </p>
                    {selected.reviews.map((r, i) => (
                      <div key={i} className="text-xs mb-2 last:mb-0 pb-2 last:pb-0 border-b border-amber-100 last:border-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold capitalize text-gray-700">{r.authorRole}</span>
                          <span className="text-amber-400">
                            {'★'.repeat(r.rating)}
                            <span className="text-gray-200">{'★'.repeat(5 - r.rating)}</span>
                          </span>
                        </div>
                        {r.comment && <p className="text-gray-600 mt-0.5">{r.comment}</p>}
                      </div>
                    ))}
                  </div>
                )}

                {/* Faculty Review Form — only if completed and faculty hasn't reviewed yet */}
                {selected.status === 'completed' && !hasReviewed(selected, 'faculty') && (
                  <FacultyReviewForm
                    appointmentId={selected._id}
                    onSubmitted={() => { load(); setSelected(null); }}
                  />
                )}

                {/* Already reviewed by faculty */}
                {selected.status === 'completed' && hasReviewed(selected, 'faculty') && (
                  <div className="flex items-center gap-2 text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
                    <CheckCircle className="w-3.5 h-3.5" />
                    You have already reviewed this appointment
                  </div>
                )}

                {/* Action Buttons */}
                {selected.status === 'pending' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => act(selected._id, 'approved')}
                      disabled={!!actioning}
                      className="flex-1 btn-primary text-sm flex items-center justify-center gap-1.5 py-2"
                    >
                      {actioning === selected._id + 'approved'
                        ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        : <CheckCircle className="w-3.5 h-3.5" />}
                      Approve
                    </button>
                    <button
                      onClick={() => act(selected._id, 'cancelled')}
                      disabled={!!actioning}
                      className="flex-1 btn-danger text-sm flex items-center justify-center gap-1.5 py-2"
                    >
                      {actioning === selected._id + 'cancelled'
                        ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        : <XCircle className="w-3.5 h-3.5" />}
                      Reject
                    </button>
                  </div>
                )}

                {selected.status === 'approved' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => act(selected._id, 'completed')}
                      disabled={!!actioning}
                      className="flex-1 btn-primary text-sm flex items-center justify-center gap-1.5 py-2"
                    >
                      {actioning === selected._id + 'completed'
                        ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        : <CheckCircle className="w-3.5 h-3.5" />}
                      Complete
                    </button>
                    <button
                      onClick={() => act(selected._id, 'no-show')}
                      disabled={!!actioning}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 text-sm border border-orange-200 text-orange-700 bg-orange-50 rounded-lg hover:bg-orange-100 font-medium transition-colors"
                    >
                      {actioning === selected._id + 'no-show'
                        ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        : <AlertTriangle className="w-3.5 h-3.5" />}
                      No-Show
                    </button>
                  </div>
                )}

              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
                   