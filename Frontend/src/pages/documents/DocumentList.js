import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DocumentTextIcon, MagnifyingGlassIcon, FunnelIcon,
  ArrowUpTrayIcon, EyeIcon, TrashIcon, CloudArrowDownIcon,
  EllipsisVerticalIcon, SparklesIcon, ArrowPathIcon,
} from '@heroicons/react/24/outline';
import api from '../../api/axios';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import Modal from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const ActionMenu = ({ doc, onView, onDownload, onExtract, onStartWorkflow, onDelete }) => {
  const { hasPermission } = useAuth();
  const [open, setOpen] = useState(false);
  const btnRef = useRef(null);
  const menuRef = useRef(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  useEffect(() => {
    const handleClick = (e) => {
      if (
        btnRef.current && !btnRef.current.contains(e.target) &&
        menuRef.current && !menuRef.current.contains(e.target)
      ) setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const toggleMenu = () => {
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setPos({ top: rect.bottom + 4, left: rect.right - 192 });
    }
    setOpen(!open);
  };

  const actions = [];

  if (hasPermission('documents:read')) {
    actions.push({ label: 'View Details', icon: EyeIcon, onClick: () => onView(doc), color: 'text-gray-700 dark:text-gray-300' });
    actions.push({ label: 'Download', icon: CloudArrowDownIcon, onClick: () => onDownload(doc), color: 'text-gray-700 dark:text-gray-300' });
  }

  if (hasPermission('documents:create') && ['uploaded', 'extraction_failed'].includes(doc.status)) {
    actions.push({ label: 'AI Extract', icon: SparklesIcon, onClick: () => onExtract(doc), color: 'text-primary-600 dark:text-primary-400' });
  }

  if (hasPermission('workflows:create') && ['parsed'].includes(doc.status)) {
    actions.push({ label: 'Start Workflow', icon: ArrowPathIcon, onClick: () => onStartWorkflow(doc), color: 'text-cyan-600 dark:text-cyan-400' });
  }

  if (hasPermission('documents:delete')) {
    actions.push({ label: 'Delete', icon: TrashIcon, onClick: () => onDelete(doc), color: 'text-red-600 dark:text-red-400', divider: true });
  }

  if (actions.length === 0) return null;

  return (
    <>
      <button
        ref={btnRef}
        onClick={toggleMenu}
        className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-700 transition-colors"
      >
        <EllipsisVerticalIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
      </button>

      {open && createPortal(
        <AnimatePresence>
          <motion.div
            ref={menuRef}
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.12 }}
            style={{ position: 'fixed', top: pos.top, left: pos.left, zIndex: 9999 }}
            className="w-48 bg-white dark:bg-dark-800 rounded-xl shadow-2xl border border-gray-200/50 dark:border-dark-700 py-1"
          >
            {actions.map((action, i) => (
              <div key={action.label}>
                {action.divider && i > 0 && (
                  <div className="my-1 border-t border-gray-100 dark:border-dark-700" />
                )}
                <button
                  onClick={() => { setOpen(false); action.onClick(); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-gray-50 dark:hover:bg-dark-700 transition-colors"
                >
                  <action.icon className={`w-4 h-4 ${action.color}`} />
                  <span className={action.color}>{action.label}</span>
                </button>
              </div>
            ))}
          </motion.div>
        </AnimatePresence>,
        document.body
      )}
    </>
  );
};

const DocumentList = () => {
  const { hasPermission } = useAuth();
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [deleteModal, setDeleteModal] = useState(null);
  const limit = 10;

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get('/documents', { params });
      setDocuments(data.data?.documents || data.data || []);
      setTotal(data.data?.total || 0);
    } catch (err) {
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleDelete = async () => {
    if (!deleteModal) return;
    try {
      await api.delete(`/documents/${deleteModal.id}`);
      toast.success('Document deleted');
      setDeleteModal(null);
      fetchDocuments();
    } catch (err) {
      toast.error('Failed to delete document');
    }
  };

  const handleDownload = async (doc) => {
    try {
      const response = await api.get(`/documents/${doc.id}/download`, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.original_filename || doc.title || 'download';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Download failed');
    }
  };

  const handleExtract = async (doc) => {
    try {
      await api.post(`/documents/${doc.id}/extract`, { document_type: doc.document_type || 'general' });
      toast.success('AI extraction started!');
      setTimeout(() => fetchDocuments(), 3000);
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Extraction failed');
    }
  };

  const handleStartWorkflow = (doc) => {
    navigate('/workflows', { state: { documentId: doc.id } });
  };

  const statuses = ['uploaded', 'parsing', 'parsed', 'in_review', 'approved', 'rejected', 'extraction_failed', 'archived'];
  const totalPages = Math.ceil(total / limit);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Documents</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{total} document{total !== 1 ? 's' : ''} total</p>
        </div>
        {hasPermission('documents:create') && (
          <Link to="/documents/upload" className="btn-primary gap-2">
            <ArrowUpTrayIcon className="w-5 h-5" /> Upload Document
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="glass-card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="input-field pl-10"
              placeholder="Search documents..."
            />
          </div>
          <div className="relative">
            <FunnelIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="input-field pl-10 pr-8 appearance-none"
            >
              <option value="">All Statuses</option>
              {statuses.map((s) => (
                <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : documents.length === 0 ? (
        <EmptyState
          icon={DocumentTextIcon}
          title="No documents found"
          description={search || statusFilter ? 'Try adjusting your filters.' : 'Upload your first document to get started.'}
          action={
            hasPermission('documents:create') && !search && !statusFilter ? (
              <Link to="/documents/upload" className="btn-primary gap-2">
                <ArrowUpTrayIcon className="w-4 h-4" /> Upload Document
              </Link>
            ) : null
          }
        />
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200/50 dark:border-dark-700">
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Document</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Type</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Uploaded</th>
                  <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-dark-700/50">
                {documents.map((doc, idx) => (
                  <motion.tr
                    key={doc.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.03 }}
                    className="hover:bg-gray-50/50 dark:hover:bg-dark-800/50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                          <DocumentTextIcon className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white truncate max-w-[200px]">{doc.title || doc.original_filename}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{doc.original_filename}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300 capitalize">{doc.document_type || 'general'}</td>
                    <td className="px-6 py-4"><Badge status={doc.status} /></td>
                    <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                      {new Date(doc.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end">
                        <ActionMenu
                          doc={doc}
                          onView={(d) => navigate(`/documents/${d.id}`)}
                          onDownload={handleDownload}
                          onExtract={handleExtract}
                          onStartWorkflow={handleStartWorkflow}
                          onDelete={(d) => setDeleteModal(d)}
                        />
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200/50 dark:border-dark-700">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="btn-secondary text-sm py-1.5 px-3 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="btn-secondary text-sm py-1.5 px-3 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Delete Confirm Modal */}
      <Modal isOpen={!!deleteModal} onClose={() => setDeleteModal(null)} title="Delete Document">
        <p className="text-gray-600 dark:text-gray-300 mb-6">
          Are you sure you want to delete <strong>{deleteModal?.title || deleteModal?.original_filename}</strong>? This action cannot be undone.
        </p>
        <div className="flex justify-end gap-3">
          <button onClick={() => setDeleteModal(null)} className="btn-secondary">Cancel</button>
          <button onClick={handleDelete} className="btn-danger">Delete</button>
        </div>
      </Modal>
    </motion.div>
  );
};

export default DocumentList;
