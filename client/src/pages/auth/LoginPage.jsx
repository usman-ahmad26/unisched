import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Calendar, Eye, EyeOff, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      const map = { student: '/student', faculty: '/faculty', staff: '/admin', admin: '/admin' };
      navigate(map[user.role] || '/student');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Demo accounts for quick testing
  const demoAccounts = [
    { label: 'Student', email: 'student@bnu.edu.pk', password: 'demo123', color: 'bg-blue-50 text-blue-700 border-blue-200' },
    { label: 'Faculty', email: 'faculty@bnu.edu.pk', password: 'demo123', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    { label: 'Admin', email: 'admin@bnu.edu.pk', password: 'demo123', color: 'bg-purple-50 text-purple-700 border-purple-200' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-blue-600 rounded-2xl mb-4 shadow-lg shadow-blue-900/40">
            <Calendar className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">UniSched</h1>
          <p className="text-blue-300 text-sm mt-1">Smart University Appointment System</p>
          <p className="text-slate-400 text-xs mt-0.5">Beaconhouse National University, Lahore</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl shadow-black/30 p-8">
          <h2 className="text-xl font-bold text-gray-900 mb-1">Sign in</h2>
          <p className="text-sm text-gray-500 mb-6">Enter your university credentials</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Email Address</label>
              <input
                type="email" className="input" placeholder="your.email@bnu.edu.pk"
                value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                required autoComplete="email"
              />
            </div>
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'} className="input pr-10"
                  placeholder="••••••••" value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  required autoComplete="current-password"
                />
                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  onClick={() => setShowPass(p => !p)}>
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 py-2.5 mt-2">
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Signing in...</> : 'Sign In'}
            </button>
          </form>

          {/* Demo accounts */}
          <div className="mt-6">
            <p className="text-xs text-gray-400 text-center mb-3">Quick demo access</p>
            <div className="grid grid-cols-3 gap-2">
              {demoAccounts.map(acc => (
                <button key={acc.label} type="button"
                  className={`text-xs font-medium py-1.5 px-2 rounded-lg border ${acc.color} transition-opacity hover:opacity-80`}
                  onClick={() => setForm({ email: acc.email, password: acc.password })}>
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-center text-sm text-gray-500 mt-6">
            Don't have an account?{' '}
            <Link to="/register" className="text-blue-600 font-medium hover:underline">Register</Link>
          </p>
        </div>

        <p className="text-center text-xs text-slate-500 mt-6">
          CSC-328 Software Engineering · Group: Usman Ahmad, Muhammad Arsal, Mustafa Ali, Ahmed Hunbal, Daniyal Khan
        </p>
      </div>
    </div>
  );
}
