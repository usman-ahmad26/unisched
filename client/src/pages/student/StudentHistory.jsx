import { useState, useEffect } from 'react';
import api from '../../services/api';
import { format } from 'date-fns';
import { History, Star, Loader2, Filter, MessageSquare, X, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const StatusBadge = ({ status }) => (
  <span className={`badge badge-${status}`}>{status.replace('-', ' ')}</span>
);

const STATUSES = ['all', 'pending', 'approved', 'completed', 'cancelled', 'no-show'];

export default function StudentHistory() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [reviewModal, setReviewModal] = useState(null);
  const [reviewData, setReviewData] = useState({ rating: 5, comment: '' });
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [upcoming, history] = await Promise.all([
        api.get('/appointments?limit=50'),
        api.get('/appointments/history')
      ]);
      const all = [...upcoming.data.appointments, ...history.data.appointments];
      // dedupe
      const seen = new Set();
      setAppointments(all.filter(a => { if (seen.has(a._id)) return false; seen.add(a._id); return true; }));
    } catch { toast.error('Failed to load appointments'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const filtered = filter === 'all' ? appointments : appointments.filter(a => a.status === filter);

  const handleCancel = async (id) => {
    if (!confirm('Cancel this appointment?')) return;
    setCancelling(id);
    try {
      await api.delete(`/appointments/${id}`);
      toast.success('Appointment cancelled.');
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to cancel'); }
    finally { setCancelling(null); }
  };

  const handleCheckIn = async (id) => {
    try {
      await api.post(`/appointments/${id}/checkin`);
      toast.success('Checked in successfully!');
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Check-in failed'); }
  };

  const handleReview = async () => {
    setSubmitting(true);
    try {
      await api.post(`/appointments/${reviewModal._id}/review`, reviewData);
      toast.success('Review submitted!');
      setReviewModal(null);
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to submit review'); }
    finally { setSubmitting(false); }
  };

  const hasReviewed = (apt) => apt.reviews?.some(r => r.authorRole === 'student');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Appointment History</h1>
        <p className="text-sm text-gray-500 mt-1">All your past and upcoming appointments</p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {STATUSES.map(s => (
          <button key={s} onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all border
              ${filter === s ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'}`}>
            {s === 'all' ? `All (${appointments.length})` : s.replace('-', ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div>
      ) : filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <History className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No appointments found</p>
          <p className="text-gray-400 text-sm mt-1">
            {filter !== 'all' ? 'Try changing the filter' : 'Book your first appointment'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(apt => (
            <div key={apt._id} className="card p-4 hover:shadow-sm transition-shadow">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                {/* Date block */}
                <div className="w-14 h-14 bg-blue-50 rounded-xl flex flex-col items-center justify-center flex-shrink-0">
                  <span className="text-lg font-bold text-blue-700 leading-none">
                    {format(new Date(apt.date), 'dd')}
                  </span>
                  <span className="text-xs text-blue-500">{format(new Date(apt.date), 'MMM yyyy')}</span>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-gray-900 text-sm">{apt.facultyId?.name}</p>
                    <StatusBadge status={apt.status} />
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">{apt.department} · {apt.startTime} – {apt.endTime}</p>
                  <p className="text-xs text-gray-400 mt-0.5 truncate max-w-xs">{apt.reason}</p>
                </div>

                <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                  {/* Check in */}
                  {apt.status === 'approved' && !apt.checkedIn && (
                    <button onClick={() => handleCheckIn(apt._id)}
                      className="flex items-center gap-1.5 text-xs bg-green-600 text-white px-3 py-1.5 rounded-lg hover:bg-green-700 transition-colors font-medium">
                      <CheckCircle className="w-3.5 h-3.5" /> Check In
                    </button>
                  )}
                  {/* Cancel */}
                  {['pending', 'approved'].includes(apt.status) && (
                    <button onClick={() => handleCancel(apt._id)} disabled={cancelling === apt._id}
                      className="flex items-center gap-1.5 text-xs border border-red-200 text-red-600 px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors font-medium">
                      {cancelling === apt._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
                      Cancel
                    </button>
                  )}
                  {/* Review */}
                  {apt.status === 'completed' && !hasReviewed(apt) && (
                    <button onClick={() => { setReviewModal(apt); setReviewData({ rating: 5, comment: '' }); }}
                      className="flex items-center gap-1.5 text-xs border border-amber-200 text-amber-700 px-3 py-1.5 rounded-lg hover:bg-amber-50 transition-colors font-medium">
                      <Star className="w-3.5 h-3.5" /> Review
                    </button>
                  )}
                  {apt.status === 'completed' && hasReviewed(apt) && (
                    <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium">
                      <Star className="w-3.5 h-3.5 fill-emerald-500" /> Reviewed
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Review Modal */}
      {reviewModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-900">Leave a Review</h3>
              <button onClick={() => setReviewModal(null)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Appointment with <strong>{reviewModal.facultyId?.name}</strong> on {format(new Date(reviewModal.date), 'MMM d, yyyy')}
            </p>
            <div className="mb-4">
              <label className="label">Rating</label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map(n => (
                  <button key={n} onClick={() => setReviewData(p => ({ ...p, rating: n }))}
                    className={`text-2xl transition-transform hover:scale-110 ${n <= reviewData.rating ? 'text-amber-400' : 'text-gray-200'}`}>
                    ★
                  </button>
                ))}
              </div>
            </div>
            <div className="mb-4">
              <label className="label">Comment (optional)</label>
              <textarea className="input" rows={3} placeholder="How was your appointment experience?"
                value={reviewData.comment} onChange={e => setReviewData(p => ({ ...p, comment: e.target.value }))} />
            </div>
            <div className="flex gap-3">
              <button onClick={() => setReviewModal(null)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleReview} disabled={submitting} className="btn-primary flex-1 flex items-center justify-center gap-2">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageSquare className="w-4 h-4" />}
                Submit Review
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
