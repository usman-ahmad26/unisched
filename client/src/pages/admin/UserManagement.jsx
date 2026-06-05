import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Search, Users, Loader2, ChevronLeft, ChevronRight, Edit2, ToggleLeft, ToggleRight, X, Save } from 'lucide-react';
import toast from 'react-hot-toast';

const ROLES = ['all','student','faculty','staff','admin'];
const DEPTS = ['Computer Science','Information Technology','Software Engineering','Electrical Engineering','Business Administration','Mathematics','Physics','English','Social Sciences','Media Studies','Law'];

const RoleBadge = ({ role }) => {
  const colors = { student:'bg-blue-100 text-blue-800', faculty:'bg-emerald-100 text-emerald-800', staff:'bg-amber-100 text-amber-800', admin:'bg-purple-100 text-purple-800' };
  return <span className={`badge ${colors[role]||'bg-gray-100 text-gray-700'}`}>{role}</span>;
};

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [editUser, setEditUser] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 15 });
      if (search) params.append('search', search);
      if (roleFilter !== 'all') params.append('role', roleFilter);
      const res = await api.get(`/users?${params}`);
      setUsers(res.data.users);
      setPages(res.data.pages);
      setTotal(res.data.total);
    } catch { toast.error('Failed to load users'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [page, roleFilter]);
  useEffect(() => { const t = setTimeout(load, 400); return () => clearTimeout(t); }, [search]);

  const handleToggleActive = async (u) => {
    try {
      await api.put(`/users/${u._id}`, { isActive: !u.isActive });
      toast.success(`User ${u.isActive ? 'deactivated' : 'activated'}.`);
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const handleSaveEdit = async () => {
    setSaving(true);
    try {
      await api.put(`/users/${editUser._id}`, {
        role: editUser.role, department: editUser.department,
        finalYearStatus: editUser.finalYearStatus,
        academicProbation: editUser.academicProbation,
        scholarshipDeadline: editUser.scholarshipDeadline,
        isActive: editUser.isActive
      });
      toast.success('User updated.');
      setEditUser(null);
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
        <p className="text-sm text-gray-500 mt-1">{total} total users in the system</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input className="input pl-9" placeholder="Search name, email, or ID…"
            value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <div className="flex gap-2 flex-wrap">
          {ROLES.map(r => (
            <button key={r} onClick={() => { setRoleFilter(r); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize border transition-all
                ${roleFilter===r ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'}`}>
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr className="text-left text-xs text-gray-400 font-semibold uppercase tracking-wide">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">University ID</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3 hidden md:table-cell">Department</th>
                  <th className="px-4 py-3 hidden lg:table-cell">Flags</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {users.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-10 text-gray-400">No users found</td></tr>
                ) : users.map(u => (
                  <tr key={u._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-xs flex-shrink-0">
                          {u.name.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{u.name}</p>
                          <p className="text-xs text-gray-400">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-600">{u.universityId}</td>
                    <td className="px-4 py-3"><RoleBadge role={u.role} /></td>
                    <td className="px-4 py-3 text-gray-500 hidden md:table-cell text-xs">{u.department}</td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <div className="flex gap-1 flex-wrap">
                        {u.finalYearStatus && <span className="badge bg-orange-100 text-orange-700">Final Yr</span>}
                        {u.academicProbation && <span className="badge bg-red-100 text-red-700">Probation</span>}
                        {u.scholarshipDeadline && <span className="badge bg-yellow-100 text-yellow-700">Scholarship</span>}
                        {u.noShowCount > 0 && <span className="badge bg-red-50 text-red-600">{u.noShowCount} NS</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${u.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button onClick={() => setEditUser({...u})}
                          className="w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 text-gray-400 hover:text-blue-600 transition-all">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleToggleActive(u)}
                          className={`w-7 h-7 flex items-center justify-center rounded-lg border transition-all
                            ${u.isActive ? 'border-gray-200 hover:border-red-300 hover:bg-red-50 text-gray-400 hover:text-red-600' : 'border-gray-200 hover:border-green-300 hover:bg-green-50 text-gray-400 hover:text-green-600'}`}>
                          {u.isActive ? <ToggleRight className="w-3.5 h-3.5" /> : <ToggleLeft className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 bg-gray-50">
              <p className="text-xs text-gray-500">Page {page} of {pages}</p>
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

      {/* Edit Modal */}
      {editUser && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-gray-900">Edit User</h3>
              <button onClick={() => setEditUser(null)}><X className="w-5 h-5 text-gray-400 hover:text-gray-600" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-sm font-semibold text-gray-900">{editUser.name}</p>
                <p className="text-xs text-gray-500">{editUser.email} · {editUser.universityId}</p>
              </div>
              <div>
                <label className="label">Role</label>
                <select className="input" value={editUser.role} onChange={e => setEditUser(p=>({...p,role:e.target.value}))}>
                  {['student','faculty','staff','admin'].map(r => <option key={r} value={r} className="capitalize">{r}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Department</label>
                <select className="input" value={editUser.department} onChange={e => setEditUser(p=>({...p,department:e.target.value}))}>
                  {DEPTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="label">Priority Flags</label>
                {[
                  ['finalYearStatus','Final Year Student'],
                  ['academicProbation','Academic Probation'],
                  ['scholarshipDeadline','Scholarship Deadline'],
                  ['isActive','Account Active']
                ].map(([key,label]) => (
                  <label key={key} className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" className="rounded border-gray-300 text-blue-600"
                      checked={!!editUser[key]} onChange={e => setEditUser(p=>({...p,[key]:e.target.checked}))} />
                    <span className="text-sm text-gray-700">{label}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setEditUser(null)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleSaveEdit} disabled={saving} className="btn-primary flex-1 flex items-center justify-center gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
