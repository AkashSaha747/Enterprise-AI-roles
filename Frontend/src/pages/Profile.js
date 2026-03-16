import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  UserCircleIcon, EnvelopeIcon, BuildingOfficeIcon, ShieldCheckIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';
import Badge from '../components/ui/Badge';
import toast from 'react-hot-toast';
import api from '../api/axios';

const Profile = () => {
  const { user, fetchProfile } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    department: user?.department || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/users/${user.id}`, form);
      await fetchProfile();
      toast.success('Profile updated');
      setEditing(false);
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Profile</h1>

      {/* Avatar & Name */}
      <div className="glass-card p-8 text-center">
        <div className="w-20 h-20 rounded-full gradient-bg flex items-center justify-center mx-auto mb-4">
          <span className="text-3xl font-bold text-white">{user?.full_name?.charAt(0)?.toUpperCase() || 'U'}</span>
        </div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">{user?.full_name}</h2>
        <p className="text-gray-500 dark:text-gray-400 mt-1">{user?.email}</p>
        <div className="flex items-center justify-center gap-2 mt-3">
          <Badge status={user?.role_name} />
          {user?.department && (
            <span className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-dark-700 px-2.5 py-1 rounded-full">
              {user.department}
            </span>
          )}
        </div>
      </div>

      {/* Info / Edit */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Account Details</h3>
          <button
            onClick={() => {
              if (editing) {
                setForm({ full_name: user?.full_name || '', department: user?.department || '' });
              }
              setEditing(!editing);
            }}
            className="btn-secondary text-sm"
          >
            {editing ? 'Cancel' : 'Edit'}
          </button>
        </div>

        <div className="space-y-4">
          <InfoField
            icon={UserCircleIcon}
            label="Full Name"
            value={form.full_name}
            editing={editing}
            onChange={(v) => setForm({ ...form, full_name: v })}
          />
          <InfoField
            icon={EnvelopeIcon}
            label="Email"
            value={user?.email}
            editing={false}
          />
          <InfoField
            icon={BuildingOfficeIcon}
            label="Department"
            value={form.department}
            editing={editing}
            onChange={(v) => setForm({ ...form, department: v })}
          />
          <InfoField
            icon={ShieldCheckIcon}
            label="Role"
            value={user?.role_name}
            editing={false}
          />
        </div>

        {editing && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-6 flex justify-end">
            <button onClick={handleSave} disabled={saving} className="btn-primary gap-2 disabled:opacity-50">
              {saving ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                'Save Changes'
              )}
            </button>
          </motion.div>
        )}
      </div>

      {/* Permissions */}
      {user?.permissions && (
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Permissions</h3>
          <div className="flex flex-wrap gap-2">
            {user.permissions.map((p) => (
              <span key={p} className="text-xs bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400 px-2.5 py-1 rounded-lg font-medium">
                {p}
              </span>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
};

const InfoField = ({ icon: Icon, label, value, editing, onChange }) => (
  <div className="flex items-center gap-4 py-2">
    <Icon className="w-5 h-5 text-gray-400 flex-shrink-0" />
    <div className="flex-1">
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">{label}</p>
      {editing && onChange ? (
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className="input-field py-1.5 text-sm"
        />
      ) : (
        <p className="text-sm font-medium text-gray-900 dark:text-white capitalize">{value || '-'}</p>
      )}
    </div>
  </div>
);

export default Profile;
