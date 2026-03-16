import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeftIcon, SparklesIcon, CloudArrowDownIcon, ArrowPathIcon,
  DocumentTextIcon, ClockIcon, CheckCircleIcon, ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import api from '../../api/axios';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const DocumentDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const [doc, setDoc] = useState(null);
  const [extractedData, setExtractedData] = useState(null);
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [extracting, setExtracting] = useState(false);
  const [activeTab, setActiveTab] = useState('details');

  useEffect(() => {
    const fetchDoc = async () => {
      try {
        const [docRes, versionsRes] = await Promise.all([
          api.get(`/documents/${id}`),
          api.get(`/documents/${id}/versions`).catch(() => ({ data: { data: [] } })),
        ]);
        setDoc(docRes.data.data);
        setVersions(versionsRes.data.data || []);

        // Fetch extracted data if available
        if (['parsed', 'in_review', 'approved'].includes(docRes.data.data?.status)) {
          try {
            const extRes = await api.get(`/documents/${id}/extracted-data`);
            setExtractedData(extRes.data.data);
          } catch {}
        }
      } catch {
        toast.error('Failed to load document');
        navigate('/documents');
      } finally {
        setLoading(false);
      }
    };
    fetchDoc();
  }, [id, navigate]);

  const handleExtract = async () => {
    setExtracting(true);
    try {
      await api.post(`/documents/${id}/extract`, { document_type: doc.document_type || 'general' });
      toast.success('AI extraction started!');
      // Re-fetch after a short delay
      setTimeout(async () => {
        const { data } = await api.get(`/documents/${id}`);
        setDoc(data.data);
        try {
          const extRes = await api.get(`/documents/${id}/extracted-data`);
          setExtractedData(extRes.data.data);
        } catch {}
        setExtracting(false);
      }, 3000);
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Extraction failed');
      setExtracting(false);
    }
  };

  const handleDownload = async () => {
    try {
      const { data } = await api.get(`/documents/${id}/download`);
      if (data.data?.url) window.open(data.data.url, '_blank');
    } catch {
      toast.error('Download failed');
    }
  };

  if (loading) {
    return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  }

  if (!doc) return null;

  const tabs = ['details', 'extracted', 'versions'];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex items-start gap-4">
          <button onClick={() => navigate('/documents')} className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-dark-700 transition-colors mt-0.5">
            <ArrowLeftIcon className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{doc.title || doc.original_name}</h1>
            <div className="flex items-center gap-3 mt-2">
              <Badge status={doc.status} />
              <span className="text-sm text-gray-500 dark:text-gray-400">{doc.document_type || 'general'}</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={handleDownload} className="btn-secondary gap-2 text-sm">
            <CloudArrowDownIcon className="w-4 h-4" /> Download
          </button>
          {hasPermission('documents:create') && ['uploaded', 'extraction_failed'].includes(doc.status) && (
            <button onClick={handleExtract} disabled={extracting} className="btn-primary gap-2 text-sm disabled:opacity-50">
              {extracting ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <SparklesIcon className="w-4 h-4" />
              )}
              {extracting ? 'Extracting...' : 'AI Extract'}
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="glass-card">
        <div className="flex border-b border-gray-200/50 dark:border-dark-700 px-2">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`relative px-4 py-3 text-sm font-medium capitalize transition-colors
                ${activeTab === tab
                  ? 'text-primary-600 dark:text-primary-400'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                }`}
            >
              {tab === 'extracted' ? 'Extracted Data' : tab}
              {activeTab === tab && (
                <motion.div
                  layoutId="docTab"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600 dark:bg-primary-400"
                />
              )}
            </button>
          ))}
        </div>

        <div className="p-6">
          {activeTab === 'details' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              <InfoRow icon={DocumentTextIcon} label="Filename" value={doc.original_filename || doc.original_name} />
              <InfoRow icon={ClockIcon} label="Uploaded" value={new Date(doc.created_at).toLocaleString()} />
              <InfoRow icon={CheckCircleIcon} label="Status" value={<Badge status={doc.status} />} />
              {(doc.uploaded_by_name || doc.uploader_name) && (
                <InfoRow icon={CheckCircleIcon} label="Uploaded By" value={doc.uploaded_by_name || doc.uploader_name} />
              )}
              {(doc.file_size || doc.file_size_bytes) && (
                <InfoRow icon={DocumentTextIcon} label="File Size" value={formatSize(doc.file_size || doc.file_size_bytes)} />
              )}
              {doc.parsed_text && (
                <div>
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Parsed Text</h4>
                  <div className="bg-gray-50 dark:bg-dark-800 rounded-xl p-4 text-sm text-gray-600 dark:text-gray-300 max-h-64 overflow-y-auto whitespace-pre-wrap">
                    {doc.parsed_text}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'extracted' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              {extractedData ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-4">
                    <SparklesIcon className="w-5 h-5 text-primary-500" />
                    <h3 className="font-semibold text-gray-900 dark:text-white">AI-Extracted Data</h3>
                  </div>
                  <div className="bg-gray-50 dark:bg-dark-800 rounded-xl p-4 overflow-x-auto">
                    <pre className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                      {typeof extractedData === 'string'
                        ? extractedData
                        : JSON.stringify(extractedData, null, 2)}
                    </pre>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <ExclamationTriangleIcon className="w-12 h-12 text-gray-300 dark:text-dark-600 mx-auto mb-3" />
                  <p className="text-gray-500 dark:text-gray-400">No extracted data available</p>
                  {hasPermission('documents:create') && (
                    <button onClick={handleExtract} disabled={extracting} className="btn-primary gap-2 mt-4 text-sm">
                      <SparklesIcon className="w-4 h-4" /> Run AI Extraction
                    </button>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'versions' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              {versions.length > 0 ? (
                <div className="space-y-3">
                  {versions.map((v, idx) => (
                    <div key={v.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-dark-800 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                          <span className="text-xs font-bold text-primary-600">v{v.version_number || versions.length - idx}</span>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{v.original_name || `Version ${v.version_number}`}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{new Date(v.created_at).toLocaleString()}</p>
                        </div>
                      </div>
                      <ArrowPathIcon className="w-4 h-4 text-gray-400" />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center py-8 text-gray-500 dark:text-gray-400">No version history</p>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

const InfoRow = ({ icon: Icon, label, value }) => (
  <div className="flex items-center gap-4 py-2">
    <Icon className="w-5 h-5 text-gray-400 flex-shrink-0" />
    <div>
      <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
      <div className="text-sm font-medium text-gray-900 dark:text-white">{value}</div>
    </div>
  </div>
);

const formatSize = (bytes) => {
  if (!bytes) return 'Unknown';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
};

export default DocumentDetail;
