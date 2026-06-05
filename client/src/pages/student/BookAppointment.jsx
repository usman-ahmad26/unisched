import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { Calendar, ChevronRight, Loader2, User, Clock, Hash, CheckCircle } from 'lucide-react';
import { format, addDays, startOfDay } from 'date-fns';
import toast from 'react-hot-toast';

const STEPS = ['Select Faculty', 'Choose Slot', 'Confirm'];

export default function BookAppointment() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [faculty, setFaculty] = useState([]);
  const [slots, setSlots] = useState([]);
  const [selectedFaculty, setSelectedFaculty] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [selectedDate, setSelectedDate] = useState(format(addDays(new Date(), 1), 'yyyy-MM-dd'));
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [department, setDepartment] = useState('');

  useEffect(() => {
    api.get('/users/faculty').then(r => setFaculty(r.data.faculty)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedFaculty || !selectedDate) return;
    setLoadingSlots(true);
    setSelectedSlot(null);
    api.get(`/slots?facultyId=${selectedFaculty._id}&date=${selectedDate}&available=true`)
      .then(r => setSlots(r.data.slots))
      .catch(() => toast.error('Failed to load slots'))
      .finally(() => setLoadingSlots(false));
  }, [selectedFaculty, selectedDate]);

  const handleBook = async () => {
    if (!reason.trim()) { toast.error('Please enter a reason for the appointment.'); return; }
    setLoading(true);
    try {
      await api.post('/appointments', { slotId: selectedSlot._id, reason, notes });
      toast.success('Appointment booked! A confirmation email has been sent.');
      navigate('/student');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Booking failed.');
    } finally {
      setLoading(false);
    }
  };

  const filteredFaculty = department ? faculty.filter(f => f.department === department) : faculty;
  const departments = [...new Set(faculty.map(f => f.department))].sort();

  // Generate date options (next 14 days, skip weekends)
  const dateOptions = Array.from({ length: 14 }, (_, i) => addDays(new Date(), i + 1))
    .filter(d => d.getDay() !== 0 && d.getDay() !== 6);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Book Appointment</h1>
        <p className="text-gray-500 text-sm mt-1">Schedule a meeting with a faculty member</p>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`flex items-center gap-2 ${i <= step ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold
                ${i < step ? 'bg-blue-600 text-white' : i === step ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-400'}`}>
                {i < step ? <CheckCircle className="w-4 h-4" /> : i + 1}
              </div>
              <span className={`text-sm font-medium hidden sm:block ${i === step ? 'text-blue-600' : i < step ? 'text-gray-600' : 'text-gray-400'}`}>{s}</span>
            </div>
            {i < STEPS.length - 1 && <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0" />}
          </div>
        ))}
      </div>

      {/* Step 0: Select Faculty */}
      {step === 0 && (
        <div className="card p-6 space-y-4">
          <h2 className="font-semibold text-gray-900">Choose a Faculty Member</h2>
          <div>
            <label className="label">Filter by Department</label>
            <select className="input" value={department} onChange={e => setDepartment(e.target.value)}>
              <option value="">All Departments</option>
              {departments.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {filteredFaculty.length === 0 ? (
              <p className="text-center text-gray-400 py-8 text-sm">No faculty members found</p>
            ) : filteredFaculty.map(f => (
              <button key={f._id} onClick={() => { setSelectedFaculty(f); setStep(1); }}
                className={`w-full text-left p-3.5 rounded-lg border transition-all
                  ${selectedFaculty?._id === f._id
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'}`}>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-700 font-bold text-sm flex-shrink-0">
                    {f.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{f.name}</p>
                    <p className="text-xs text-gray-500">{f.department}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400 ml-auto" />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 1: Choose Slot */}
      {step === 1 && (
        <div className="card p-6 space-y-4">
          <div className="flex items-center gap-3">
            <button onClick={() => setStep(0)} className="text-sm text-blue-600 hover:underline">← Back</button>
            <h2 className="font-semibold text-gray-900">
              Choose a Slot with {selectedFaculty?.name}
            </h2>
          </div>

          <div>
            <label className="label">Select Date</label>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {dateOptions.map(d => {
                const val = format(d, 'yyyy-MM-dd');
                return (
                  <button key={val} onClick={() => setSelectedDate(val)}
                    className={`flex-shrink-0 flex flex-col items-center p-3 rounded-xl border transition-all min-w-[60px]
                      ${selectedDate === val ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 hover:border-blue-300'}`}>
                    <span className="text-xs font-medium">{format(d, 'EEE')}</span>
                    <span className="text-lg font-bold leading-none mt-0.5">{format(d, 'd')}</span>
                    <span className="text-xs">{format(d, 'MMM')}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {loadingSlots ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
            </div>
          ) : slots.length === 0 ? (
            <div className="text-center py-8">
              <Clock className="w-8 h-8 text-gray-200 mx-auto mb-2" />
              <p className="text-gray-500 text-sm">No available slots on this date</p>
              <p className="text-gray-400 text-xs">Try another date</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {slots.map(slot => (
                <button key={slot._id} onClick={() => { setSelectedSlot(slot); setStep(2); }}
                  className={`p-3 rounded-xl border text-left transition-all
                    ${selectedSlot?._id === slot._id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'}`}>
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-blue-600" />
                    <span className="text-sm font-semibold text-gray-900">{slot.startTime}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">to {slot.endTime}</p>
                  <p className="text-xs text-emerald-600 mt-0.5 font-medium">Available</p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Step 2: Confirm */}
      {step === 2 && (
        <div className="card p-6 space-y-4">
          <div className="flex items-center gap-3">
            <button onClick={() => setStep(1)} className="text-sm text-blue-600 hover:underline">← Back</button>
            <h2 className="font-semibold text-gray-900">Confirm Booking</h2>
          </div>

          {/* Summary */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Faculty</span>
              <span className="font-semibold">{selectedFaculty?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Department</span>
              <span className="font-semibold">{selectedFaculty?.department}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Date</span>
              <span className="font-semibold">{format(new Date(selectedDate), 'EEEE, MMMM d, yyyy')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Time</span>
              <span className="font-semibold">{selectedSlot?.startTime} – {selectedSlot?.endTime}</span>
            </div>
          </div>

          <div>
            <label className="label">Reason for Visit <span className="text-red-500">*</span></label>
            <textarea className="input" rows={3} placeholder="Describe the purpose of your appointment..."
              value={reason} onChange={e => setReason(e.target.value)} required />
          </div>
          <div>
            <label className="label">Additional Notes (optional)</label>
            <textarea className="input" rows={2} placeholder="Any additional information..."
              value={notes} onChange={e => setNotes(e.target.value)} />
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-700">
            <strong>Important:</strong> You will receive a confirmation email. If you cannot attend, please cancel at least 1 hour before to avoid a no-show penalty.
          </div>

          <button onClick={handleBook} disabled={loading || !reason.trim()}
            className="btn-primary w-full flex items-center justify-center gap-2 py-2.5">
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Booking...</> : <><Calendar className="w-4 h-4" /> Confirm Booking</>}
          </button>
        </div>
      )}
    </div>
  );
}
