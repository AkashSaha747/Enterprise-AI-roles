import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  UsersIcon, MagnifyingGlassIcon, PencilSquareIcon,
  ShieldCheckIcon, TrashIcon,
} from '@heroicons/react/24/outline';
import api from '../api/axios';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const Users = () => {
  const { hasPermission, user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleModal, setRoleModal] = useState(null);
  const [selectedRole, setSelectedRole] = useState('');
  const [editModal, setEditModal] = useState(null);
  const [editForm, setEditForm] = useState({ full_name: '', department: '' });

  useEffect(() => {
    fetchUsers();
    fetchRoles();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/users');
      setUsers(data.data || []);
    } catch {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const fetchRoles = async () => {
    try {
      const { data } = await api.get('/users/roles');
      setRoles(data.data || []);
    } catch {}
  };

  const handleRoleChange = async () => {
    if (!roleModal || !selectedRole) return;
    try {
      await api.patch(`/users/${roleModal.id}/role`, { role_id: parseInt(selectedRole) });
      toast.success('Role updated');
      setRoleModal(null);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to update role');
    }
  };

  const handleUpdate = async () => {
    if (!editModal) return;
    try {
      await api.put(`/users/${editModal.id}`, editForm);
      toast.success('User updated');
      setEditModal(null);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to update');
    }
  };

  const handleDeactivate = async (userId) => {
    if (!window.confirm('Deactivate this user?')) return;
    try {
      await api.delete(`/users/${userId}`);
      toast.success('User deactivated');
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to deactivate');
    }
  };

  const filtered = users.filter((u) =>
    u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Users</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{users.length} registered user{users.length !== 1 ? 's' : ''}</p>
      </div>

      {/* Search */}
      <div className="glass-card p-4">
        <div className="relative max-w-md">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-10"
            placeholder="Search users..."
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={UsersIcon} title="No users found" description={search ? 'Try a different search term.' : 'No users registered yet.'} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((u, idx) => (
            <motion.div
              key={u.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              className="glass-card p-5"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full gradient-bg flex items-center justify-center">
                    <span className="text-base font-bold text-white">{u.full_name?.charAt(0)?.toUpperCase() || 'U'}</span>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{u.full_name}</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{u.email}</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 mb-4">
                <Badge status={u.role_name} />
                {u.department && (
                  <span className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-dark-700 px-2 py-0.5 rounded-full">
                    {u.department}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 border-t border-gray-100 dark:border-dark-700 pt-3">
                {hasPermission('users:update') && (
                  <button
                    onClick={() => { setEditModal(u); setEditForm({ full_name: u.full_name, department: u.department || '' }); }}
                    className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-700 transition-colors text-gray-500"
                    title="Edit"
                  >
                    <PencilSquareIcon className="w-4 h-4" />
                  </button>
                )}
                {hasPermission('users:manage_roles') && (
                  <button
                    onClick={() => { setRoleModal(u); setSelectedRole(u.role_id?.toString() || ''); }}
                    className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-700 transition-colors text-gray-500"
                    title="Change Role"
                  >
                    <ShieldCheckIcon className="w-4 h-4" />
                  </button>
                )}
                {hasPermission('users:delete') && u.id !== currentUser?.id && (
                  <button
                    onClick={() => handleDeactivate(u.id)}
                    className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-red-500 ml-auto"
                    title="Deactivate"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Role Change Modal */}
      <Modal isOpen={!!roleModal} onClose={() => setRoleModal(null)} title="Change Role">
        {roleModal && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Change role for <strong>{roleModal.full_name}</strong>
            </p>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="input-field"
            >
              <option value="">Select role</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
            <div className="flex justify-end gap-3">
              <button onClick={() => setRoleModal(null)} className="btn-secondary">Cancel</button>
              <button onClick={handleRoleChange} className="btn-primary">Update Role</button>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit User Modal */}
      <Modal isOpen={!!editModal} onClose={() => setEditModal(null)} title="Edit User">
        {editModal && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Full Name</label>
              <input
                type="text"
                value={editForm.full_name}
                onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Department</label>
              <input
                type="text"
                value={editForm.department}
                onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => setEditModal(null)} className="btn-secondary">Cancel</button>
              <button onClick={handleUpdate} className="btn-primary">Save</button>
            </div>
          </div>
        )}
      </Modal>
    </motion.div>
  );
};

export default Users;
