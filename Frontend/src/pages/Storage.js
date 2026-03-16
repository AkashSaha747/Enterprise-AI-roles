import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  CloudIcon, TrashIcon, ArrowPathIcon,
  ServerStackIcon, DocumentIcon, ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import api from '../api/axios';
import Spinner from '../components/ui/Spinner';
import Modal from '../components/ui/Modal';
import toast from 'react-hot-toast';

const formatBytes = (bytes) => {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

const Storage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [purging, setPurging] = useState(false);
  const [confirmModal, setConfirmModal] = useState(false);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/storage/stats');
      setStats(data.data);
    } catch {
      toast.error('Failed to load storage stats');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handlePurge = async () => {
    setPurging(true);
    try {
      const { data } = await api.delete('/storage/purge');
      toast.success(data.message || 'Storage cleared successfully');
      setConfirmModal(false);
      fetchStats();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Purge failed');
    } finally {
      setPurging(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  const cloud = stats?.cloud || {};
  const db = stats?.database || {};

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Storage Manager</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Manage cloud storage and free up space
          </p>
        </div>
        <div className="flex gap-3">
          <button onClick={fetchStats} className="btn-secondary gap-2">
            <ArrowPathIcon className="w-4 h-4" /> Refresh
          </button>
          <button onClick={() => setConfirmModal(true)} className="btn-danger gap-2">
            <TrashIcon className="w-4 h-4" /> Clear All Storage
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="glass-card p-6"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
              <CloudIcon className="w-6 h-6 text-primary-600 dark:text-primary-400" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Cloud Files</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{cloud.fileCount || 0}</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-6"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-cyan-100 dark:bg-cyan-900/30 flex items-center justify-center">
              <ServerStackIcon className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Storage Used</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatBytes(cloud.totalSizeBytes)}</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="glass-card p-6"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
              <DocumentIcon className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">DB Documents</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{db.documentCount || 0}</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Files Table */}
      {cloud.files && cloud.files.length > 0 ? (
        <div className="glass-card overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200/50 dark:border-dark-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Files in Cloud</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200/50 dark:border-dark-700">
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">File</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Type</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Size</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-dark-700/50">
                {cloud.files.map((file, idx) => (
                  <motion.tr
                    key={file.name}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.02 }}
                    className="hover:bg-gray-50/50 dark:hover:bg-dark-800/50 transition-colors"
                  >
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-dark-700 flex items-center justify-center">
                          <DocumentIcon className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                        </div>
                        <span className="text-sm text-gray-900 dark:text-white font-medium truncate max-w-[250px]">{file.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-500 dark:text-gray-400">{file.mimetype || '—'}</td>
                    <td className="px-6 py-3 text-sm text-gray-500 dark:text-gray-400">{formatBytes(file.size)}</td>
                    <td className="px-6 py-3 text-sm text-gray-500 dark:text-gray-400">
                      {file.created ? new Date(file.created).toLocaleDateString() : '—'}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="glass-card p-12 text-center">
          <CloudIcon className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
          <p className="text-gray-500 dark:text-gray-400">No files in cloud storage</p>
        </div>
      )}

      {/* Purge Confirm Modal */}
      <Modal isOpen={confirmModal} onClose={() => setConfirmModal(false)} title="Clear All Storage">
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/20 rounded-xl">
            <ExclamationTriangleIcon className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-red-800 dark:text-red-300">This action cannot be undone</p>
              <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                This will permanently delete <strong>{cloud.fileCount || 0} files</strong> ({formatBytes(cloud.totalSizeBytes)}) from cloud storage
                and remove all <strong>{db.documentCount || 0} documents</strong> from the database, along with their workflows and approvals.
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setConfirmModal(false)} className="btn-secondary" disabled={purging}>
              Cancel
            </button>
            <button onClick={handlePurge} className="btn-danger gap-2" disabled={purging}>
              {purging ? <><Spinner size="sm" /> Clearing...</> : <><TrashIcon className="w-4 h-4" /> Clear Everything</>}
            </button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
};

export default Storage;
