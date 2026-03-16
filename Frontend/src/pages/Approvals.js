import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircleIcon, XCircleIcon, ArrowUturnLeftIcon,
  ClockIcon, CheckIcon,
} from '@heroicons/react/24/outline';
import api from '../api/axios';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import toast from 'react-hot-toast';

const Approvals = () => {
  const [tab, setTab] = useState('pending');
  const [pending, setPending] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionModal, setActionModal] = useState(null);
  const [comments, setComments] = useState('');
  const [acting, setActing] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, hRes] = await Promise.all([
        api.get('/approvals/pending'),
        api.get('/approvals/history'),
      ]);
      setPending(pRes.data.data || []);
      setHistory(hRes.data.data || []);
    } catch {
      toast.error('Failed to load approvals');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAction = async (action) => {
    if (!actionModal) return;
    setActing(true);
    try {
      await api.post(`/approvals/${actionModal.id}/${action}`, { comments });
      toast.success(`${action.charAt(0).toUpperCase() + action.slice(1)}ed successfully`);
      setActionModal(null);
      setComments('');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || `Failed to ${action}`);
    } finally {
      setActing(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Approvals</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Review and approve document workflows</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 dark:bg-dark-800 p-1 rounded-xl w-fit">
        <button
          onClick={() => setTab('pending')}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all
            ${tab === 'pending' ? 'bg-white dark:bg-dark-700 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}
        >
          <ClockIcon className="w-4 h-4" /> Pending
          {pending.length > 0 && (
            <span className="bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-xs font-bold px-1.5 py-0.5 rounded-full">
              {pending.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setTab('history')}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all
            ${tab === 'history' ? 'bg-white dark:bg-dark-700 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}
        >
          <CheckIcon className="w-4 h-4" /> History
        </button>
      </div>

      <AnimatePresence mode="wait">
        {tab === 'pending' ? (
          <motion.div key="pending" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {pending.length === 0 ? (
              <EmptyState icon={CheckCircleIcon} title="All caught up!" description="You have no pending approvals." />
            ) : (
              <div className="space-y-3">
                {pending.map((item, idx) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="glass-card p-5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center flex-shrink-0">
                          <ClockIcon className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                            {item.document_title || `Document #${item.document_id}`}
                          </h3>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            Step {item.step_number} &middot; {item.workflow_name || 'Workflow'} &middot; {new Date(item.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setActionModal({ ...item, action: 'approve' })}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 transition-colors"
                        >
                          <CheckCircleIcon className="w-4 h-4" /> Approve
                        </button>
                        <button
                          onClick={() => setActionModal({ ...item, action: 'reject' })}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                        >
                          <XCircleIcon className="w-4 h-4" /> Reject
                        </button>
                        <button
                          onClick={() => setActionModal({ ...item, action: 'return' })}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-dark-700 hover:bg-gray-200 dark:hover:bg-dark-600 transition-colors"
                        >
                          <ArrowUturnLeftIcon className="w-4 h-4" /> Return
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div key="history" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {history.length === 0 ? (
              <EmptyState icon={ClockIcon} title="No history" description="Your approval decisions will appear here." />
            ) : (
              <div className="glass-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200/50 dark:border-dark-700">
                        <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Document</th>
                        <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Step</th>
                        <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Decision</th>
                        <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Decided By</th>
                        <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Comments</th>
                        <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-dark-700/50">
                      {history.map((item) => (
                        <tr key={item.id} className="hover:bg-gray-50/50 dark:hover:bg-dark-800/50 transition-colors">
                          <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">{item.document_title || `Doc #${item.document_id}`}</td>
                          <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">{item.step_name || `Step ${item.step_number}`}</td>
                          <td className="px-6 py-4"><Badge status={item.decision} /></td>
                          <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">{item.decided_by_name || '-'}</td>
                          <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400 max-w-xs truncate">{item.comments || '-'}</td>
                          <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">{item.decided_at ? new Date(item.decided_at).toLocaleString() : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Action Modal */}
      <Modal isOpen={!!actionModal} onClose={() => { setActionModal(null); setComments(''); }} title={actionModal ? `${actionModal.action.charAt(0).toUpperCase() + actionModal.action.slice(1)} Document` : ''}>
        {actionModal && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {actionModal.action === 'approve' && 'This will approve the document and advance the workflow.'}
              {actionModal.action === 'reject' && 'This will reject the document. The workflow will be terminated.'}
              {actionModal.action === 'return' && 'This will return the document for revision.'}
            </p>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Comments</label>
              <textarea
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                className="input-field min-h-[100px] resize-none"
                placeholder={`Add ${actionModal.action === 'approve' ? 'optional' : 'required'} comments...`}
              />
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => { setActionModal(null); setComments(''); }} className="btn-secondary">Cancel</button>
              <button
                onClick={() => handleAction(actionModal.action)}
                disabled={acting}
                className={`${actionModal.action === 'reject' ? 'btn-danger' : 'btn-primary'} gap-2 disabled:opacity-50`}
              >
                {acting ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  actionModal.action.charAt(0).toUpperCase() + actionModal.action.slice(1)
                )}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </motion.div>
  );
};

export default Approvals;
