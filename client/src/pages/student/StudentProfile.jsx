import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { User, Mail, Hash, BookOpen, Phone, Shield, Loader2, Save } from 'lucide-react';
import toast from 'react-hot-toast';

const DEPARTMENTS = [
  'Computer Science','Information Technology','Software Engineering',
  'Electrical Engineering','Business Administration','Mathematics',
  'Physics','English','Social Sciences','Media Studies','Law'
];

export default function StudentProfile() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', department: user?.department || '' });
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/auth/me', form);
      updateUser(res.data.user);
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Update failed');
    } finally { setSaving(false); }
  };

  const priorityLabels = { 1: 'Critical', 2: 'High', 3: 'Elevated', 4: 'Standard' };
  const priority = user?.scholarshipDeadline ? 1 : user?.finalYearStatus ? 2 : user?.academicProbation ? 3 : 4;

  const infoItems = [
    { icon: Mail, label: 'Email', value: user?.email },
    { icon: Hash, label: 'University ID', value: user?.universityId },
    { icon: BookOpen, label: 'Department', value: user?.department },
    { icon: Shield, label: 'Role', value: user?.role?.charAt(0).toUpperCase() + user?.role?.slice(1) },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
        <p className="text-sm text-gray-500 mt-1">Manage your account information</p>
      </div>

      {/* Profile header card */}
      <div className="card p-6 flex items-center gap-5">
        <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white text-xl font-bold flex-shrink-0">
          {user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-bold text-gray-900">{user?.name}</h2>
          <p className="text-sm text-gray-500">{user?.email}</p>
          <div className="flex gap-2 mt-2 flex-wrap">
            <span className="badge bg-blue-100 text-blue-800">Student</span>
            {user?.finalYearStatus && <span className="badge bg-orange-100 text-orange-800">Final Year</span>}
            {user?.academicProbation && <span className="badge bg-red-100 text-red-800">Academic Probation</span>}
            <span className={`badge ${priority <= 2 ? 'badge-p1' : priority === 3 ? 'badge-p3' : 'badge-p4'}`}>
              Priority: {priorityLabels[priority]}
            </span>
          </div>
        </div>
      </div>

      {/* Read-only info */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Account Information</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {infoItems.map(item => (
            <div key={item.label} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <item.icon className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <div>
                <p className="text-xs text-gray-400">{item.label}</p>
                <p className="text-sm font-medium text-gray-800">{item.value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Editable info */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Edit Profile</h3>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label">Full Name</label>
            <input className="input" value={form.name} onChange={e => set('name', e.target.value)} required />
          </div>
          <div>
            <label className="label">Phone Number</label>
            <input className="input" placeholder="+923001234567" value={form.phone} onChange={e => set('phone', e.target.value)} />
          </div>
          <div>
            <label className="label">Department</label>
            <select className="input" value={form.department} onChange={e => set('department', e.target.value)} required>
              {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Changes
          </button>
        </form>
      </div>

      {/* Stats */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Account Stats</h3>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="p-3 bg-red-50 rounded-xl">
            <p className="text-2xl font-bold text-red-700">{user?.noShowCount || 0}</p>
            <p className="text-xs text-red-600 mt-1">No-Shows</p>
          </div>
          <div className="p-3 bg-blue-50 rounded-xl">
            <p className="text-2xl font-bold text-blue-700">P{priority}</p>
            <p className="text-xs text-blue-600 mt-1">Queue Priority</p>
          </div>
          <div className="p-3 bg-emerald-50 rounded-xl">
            <p className="text-2xl font-bold text-emerald-700">
              {user?.finalYearStatus ? 'Yes' : 'No'}
            </p>
            <p className="text-xs text-emerald-600 mt-1">Final Year</p>
          </div>
        </div>
      </div>
    </div>
  );
}
