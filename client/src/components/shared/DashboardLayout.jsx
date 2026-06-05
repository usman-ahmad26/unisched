import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Calendar, Clock, History, User, LogOut, Menu, X,
  LayoutDashboard, Users, BarChart3, Shield,
  BookOpen, FileText
} from 'lucide-react';
import toast from 'react-hot-toast';


const navConfigs = {
  student: [
    { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/student/book', label: 'Book Appointment', icon: Calendar },
    { to: '/student/history', label: 'History', icon: History },
    { to: '/student/profile', label: 'My Profile', icon: User }
  ],
  faculty: [
    { to: '/faculty', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/faculty/appointments', label: 'Appointments', icon: BookOpen },
    { to: '/faculty/slots', label: 'Manage Slots', icon: Clock },
    { to: '/faculty/analytics', label: 'Analytics', icon: BarChart3 }
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/users', label: 'User Management', icon: Users },
    { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/admin/reports', label: 'Reports', icon: FileText },
    { to: '/admin/audit', label: 'Audit Logs', icon: Shield }
  ]
};

const roleColors = {
  student: 'bg-blue-600',
  faculty: 'bg-emerald-600',
  staff: 'bg-emerald-600',
  admin: 'bg-purple-600'
};

const roleLabels = { student: 'Student', faculty: 'Faculty', staff: 'Staff', admin: 'Administrator' };

export default function DashboardLayout({ role }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navItems = navConfigs[role] || navConfigs.student;

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'US';

  const Sidebar = () => (
    <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-100 flex flex-col
      transform transition-transform duration-300 ease-in-out
      ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:flex`}>

      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-100">
        <div className={`w-8 h-8 ${roleColors[user?.role] || 'bg-blue-600'} rounded-lg flex items-center justify-center`}>
          <Calendar className="w-4 h-4 text-white" />
        </div>
        <div>
          <h1 className="font-bold text-gray-900 text-sm leading-none">UniSched</h1>
          <p className="text-xs text-gray-400 mt-0.5">BNU Lahore</p>
        </div>
        <button className="ml-auto lg:hidden" onClick={() => setSidebarOpen(false)}>
          <X className="w-5 h-5 text-gray-400" />
        </button>
      </div>

      {/* User info */}
      <div className="px-4 py-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 ${roleColors[user?.role] || 'bg-blue-600'} rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0`}>
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">{user?.name}</p>
            <p className="text-xs text-gray-400 truncate">{user?.universityId}</p>
          </div>
        </div>
        <div className="mt-2">
          <span className={`badge ${user?.role === 'admin' ? 'bg-purple-100 text-purple-800' : user?.role === 'faculty' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}`}>
            {roleLabels[user?.role]}
          </span>
          {user?.finalYearStatus && (
            <span className="badge bg-orange-100 text-orange-800 ml-1">Final Year</span>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={() => setSidebarOpen(false)}
          >
            <item.icon className="w-4 h-4 flex-shrink-0" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="px-3 py-4 border-t border-gray-100">
        <button
          onClick={handleLogout}
          className="sidebar-link w-full text-red-500 hover:bg-red-50 hover:text-red-600"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <Sidebar />

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="bg-white border-b border-gray-100 px-4 lg:px-6 py-3.5 flex items-center gap-4">
          <button className="lg:hidden" onClick={() => setSidebarOpen(true)}>
            <Menu className="w-5 h-5 text-gray-600" />
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Clock className="w-4 h-4" />
            {new Date().toLocaleDateString('en-PK', { weekday: 'short', month: 'short', day: 'numeric' })}
          </div>
          <div className={`w-8 h-8 ${roleColors[user?.role] || 'bg-blue-600'} rounded-full flex items-center justify-center text-white font-semibold text-xs`}>
            {initials}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <div className="p-4 lg:p-6 page-enter">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
