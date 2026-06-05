import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Student
import StudentDashboard from './pages/student/StudentDashboard';
import BookAppointment from './pages/student/BookAppointment';
import StudentHistory from './pages/student/StudentHistory';
import StudentProfile from './pages/student/StudentProfile';

// Faculty
import FacultyDashboard from './pages/faculty/FacultyDashboard';
import ManageSlots from './pages/faculty/ManageSlots';
import FacultyAppointments from './pages/faculty/FacultyAppointments';
import FacultyAnalytics from './pages/faculty/FacultyAnalytics';

// Admin
import AdminDashboard from './pages/admin/AdminDashboard';
import UserManagement from './pages/admin/UserManagement';
import SystemAnalytics from './pages/admin/SystemAnalytics';
import AuditLogs from './pages/admin/AuditLogs';
import ReportGeneration from './pages/admin/ReportGeneration';

// Layout
import DashboardLayout from './components/shared/DashboardLayout';

const ProtectedRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-gray-500 font-medium">Loading UniSched...</p>
      </div>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
};

const RoleRedirect = () => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  const map = { student: '/student', faculty: '/faculty', staff: '/admin', admin: '/admin' };
  return <Navigate to={map[user.role] || '/student'} replace />;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: { fontFamily: 'Inter, sans-serif', fontSize: '14px' }
          }}
        />
        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<ProtectedRoute><RoleRedirect /></ProtectedRoute>} />

          {/* Student Routes */}
          <Route path="/student" element={
            <ProtectedRoute roles={['student']}>
              <DashboardLayout role="student" />
            </ProtectedRoute>
          }>
            <Route index element={<StudentDashboard />} />
            <Route path="book" element={<BookAppointment />} />
            <Route path="history" element={<StudentHistory />} />
            <Route path="profile" element={<StudentProfile />} />
          </Route>

          {/* Faculty Routes — faculty only, staff goes to admin */}
          <Route path="/faculty" element={
            <ProtectedRoute roles={['faculty']}>
              <DashboardLayout role="faculty" />
            </ProtectedRoute>
          }>
            <Route index element={<FacultyDashboard />} />
            <Route path="slots" element={<ManageSlots />} />
            <Route path="appointments" element={<FacultyAppointments />} />
            <Route path="analytics" element={<FacultyAnalytics />} />
          </Route>

          {/* Admin + Staff Routes */}
          <Route path="/admin" element={
            <ProtectedRoute roles={['admin', 'staff']}>
              <DashboardLayout role="admin" />
            </ProtectedRoute>
          }>
            <Route index element={<AdminDashboard />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="analytics" element={<SystemAnalytics />} />
            <Route path="audit" element={<AuditLogs />} />
            <Route path="reports" element={<ReportGeneration />} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
