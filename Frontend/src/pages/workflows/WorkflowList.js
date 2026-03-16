import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowPathIcon, PlayIcon, XCircleIcon, EyeIcon,
  ClipboardDocumentListIcon, CheckCircleIcon, ClockIcon,
} from '@heroicons/react/24/outline';
import api from '../../api/axios';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import Modal from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const WorkflowList = () => {
  const { hasPermission } = useAuth();
  const [tab, setTab] = useState('instances');
  const [templates, setTemplates] = useState([]);
  const [instances, setInstances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startModal, setStartModal] = useState(false);
  const [startForm, setStartForm] = useState({ document_id: '', template_id: '' });
  const [detailModal, setDetailModal] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [tRes, iRes] = await Promise.all([
        api.get('/workflows/templates'),
        api.get('/workflows/instances'),
      ]);
      setTemplates(tRes.data.data || []);
      setInstances(iRes.data.data || []);
    } catch {
      toast.error('Failed to load workflows');
    } finally {
      setLoading(false);
    }
  };

  const handleStart = async () => {
    if (!startForm.document_id || !startForm.template_id) {
      return toast.error('Fill all fields');
    }
    try {
      await api.post('/workflows/start', {
        document_id: parseInt(startForm.document_id),
        template_id: parseInt(startForm.template_id),
      });
      toast.success('Workflow started!');
      setStartModal(false);
      setStartForm({ document_id: '', template_id: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to start workflow');
    }
  };

  const handleCancel = async (instanceId) => {
    try {
      await api.post(`/workflows/instances/${instanceId}/cancel`);
      toast.success('Workflow cancelled');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to cancel');
    }
  };

  const fetchDetail = async (instanceId) => {
    try {
      const { data } = await api.get(`/workflows/instances/${instanceId}`);
      setDetailModal(data.data);
    } catch {
      toast.error('Failed to load details');
    }
  };

  if (loading) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Workflows</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Manage approval workflows</p>
        </div>
        {hasPermission('workflows:create') && (
          <button onClick={() => setStartModal(true)} className="btn-primary gap-2">
            <PlayIcon className="w-5 h-5" /> Start Workflow
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 dark:bg-dark-800 p-1 rounded-xl w-fit">
        {['instances', 'templates'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium rounded-lg capitalize transition-all
              ${tab === t ? 'bg-white dark:bg-dark-700 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}
          >
            {t}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {tab === 'instances' ? (
          <motion.div key="instances" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}>
            {instances.length === 0 ? (
              <EmptyState icon={ArrowPathIcon} title="No workflow instances" description="Start a workflow on a document to begin the approval process." />
            ) : (
              <div className="glass-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200/50 dark:border-dark-700">
                        <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Workflow</th>
                        <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Document</th>
                        <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Step</th>
                        <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Status</th>
                        <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Started</th>
                        <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-dark-700/50">
                      {instances.map((inst) => (
                        <tr key={inst.id} className="hover:bg-gray-50/50 dark:hover:bg-dark-800/50 transition-colors">
                          <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">{inst.template_name || `Workflow #${inst.id}`}</td>
                          <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">{inst.document_title || `Doc #${inst.document_id}`}</td>
                          <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">Step {inst.current_step || 1}</td>
                          <td className="px-6 py-4"><Badge status={inst.status} /></td>
                          <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">{new Date(inst.created_at).toLocaleDateString()}</td>
                          <td className="px-6 py-4">
                            <div className="flex justify-end gap-1">
                              <button onClick={() => fetchDetail(inst.id)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-700 transition-colors" title="View">
                                <EyeIcon className="w-4 h-4 text-gray-500" />
                              </button>
                              {hasPermission('workflows:manage') && inst.status === 'in_progress' && (
                                <button onClick={() => handleCancel(inst.id)} className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors" title="Cancel">
                                  <XCircleIcon className="w-4 h-4 text-red-500" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div key="templates" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
            {templates.length === 0 ? (
              <EmptyState icon={ClipboardDocumentListIcon} title="No templates" description="Create workflow templates to define approval processes." />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {templates.map((t) => (
                  <motion.div key={t.id} whileHover={{ scale: 1.02 }} className="glass-card p-6">
                    <div className="flex items-start justify-between mb-3">
                      <div className="w-10 h-10 rounded-xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                        <ArrowPathIcon className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                      </div>
                      <Badge variant={t.is_active ? 'success' : 'neutral'}>{t.is_active ? 'Active' : 'Inactive'}</Badge>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">{t.name}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">{t.description || 'No description'}</p>
                    {t.steps && (
                      <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                        <span>{JSON.parse(typeof t.steps === 'string' ? t.steps : JSON.stringify(t.steps)).length} steps</span>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Start Workflow Modal */}
      <Modal isOpen={startModal} onClose={() => setStartModal(false)} title="Start Workflow">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Document ID</label>
            <input
              type="number"
              value={startForm.document_id}
              onChange={(e) => setStartForm({ ...startForm, document_id: e.target.value })}
              className="input-field"
              placeholder="Enter document ID"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Template</label>
            <select
              value={startForm.template_id}
              onChange={(e) => setStartForm({ ...startForm, template_id: e.target.value })}
              className="input-field"
            >
              <option value="">Select template</option>
              {templates.filter((t) => t.is_active).map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setStartModal(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleStart} className="btn-primary gap-2">
              <PlayIcon className="w-4 h-4" /> Start
            </button>
          </div>
        </div>
      </Modal>

      {/* Detail Modal */}
      <Modal isOpen={!!detailModal} onClose={() => setDetailModal(null)} title="Workflow Details" size="lg">
        {detailModal && (
          <div className="space-y-5">
            {/* Summary */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Document</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">{detailModal.document_title || `Doc #${detailModal.document_id}`}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Template</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">{detailModal.template_name}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Status</p>
                <div className="mt-0.5"><Badge status={detailModal.status} /></div>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Progress</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">Step {detailModal.current_step} of {detailModal.total_steps}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Started By</p>
                <p className="text-sm text-gray-900 dark:text-white">{detailModal.started_by_name || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Started</p>
                <p className="text-sm text-gray-900 dark:text-white">{new Date(detailModal.created_at).toLocaleString()}</p>
              </div>
              {detailModal.completed_at && (
                <div className="col-span-2">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Completed</p>
                  <p className="text-sm text-gray-900 dark:text-white">{new Date(detailModal.completed_at).toLocaleString()}</p>
                </div>
              )}
            </div>

            {/* Approval Steps Timeline */}
            {detailModal.approvals && detailModal.approvals.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Approval Steps</h4>
                <div className="space-y-3">
                  {detailModal.approvals.map((a, idx) => (
                    <div key={a.id} className="relative flex gap-3">
                      {/* Timeline connector */}
                      {idx < detailModal.approvals.length - 1 && (
                        <div className="absolute left-[15px] top-[32px] w-0.5 h-[calc(100%-8px)] bg-gray-200 dark:bg-dark-600" />
                      )}
                      {/* Status dot */}
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                        a.decision === 'approved' ? 'bg-emerald-100 dark:bg-emerald-900/30' :
                        a.decision === 'rejected' ? 'bg-red-100 dark:bg-red-900/30' :
                        a.decision === 'returned' ? 'bg-amber-100 dark:bg-amber-900/30' :
                        'bg-gray-100 dark:bg-dark-700'
                      }`}>
                        {a.decision === 'approved' ? (
                          <CheckCircleIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        ) : a.decision === 'rejected' ? (
                          <XCircleIcon className="w-4 h-4 text-red-600 dark:text-red-400" />
                        ) : a.decision === 'returned' ? (
                          <ArrowPathIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        ) : (
                          <ClockIcon className="w-4 h-4 text-gray-400" />
                        )}
                      </div>
                      {/* Content */}
                      <div className="flex-1 p-3 bg-gray-50 dark:bg-dark-800 rounded-xl">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-sm font-medium text-gray-900 dark:text-white">
                            Step {a.step_number}: {a.step_name || 'Review'}
                          </p>
                          <Badge status={a.decision} />
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                          {a.decided_by_name && <span>By: <span className="text-gray-700 dark:text-gray-300">{a.decided_by_name}</span></span>}
                          {a.decided_at && <span>{new Date(a.decided_at).toLocaleString()}</span>}
                        </div>
                        {a.comments && (
                          <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 bg-white dark:bg-dark-700 p-2 rounded-lg italic">
                            "{a.comments}"
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </motion.div>
  );
};

export default WorkflowList;
