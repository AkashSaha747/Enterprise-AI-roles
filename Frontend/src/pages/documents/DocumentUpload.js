import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useDropzone } from 'react-dropzone';
import {
  CloudArrowUpIcon, DocumentTextIcon, XMarkIcon, SparklesIcon,
} from '@heroicons/react/24/outline';
import api from '../../api/axios';
import toast from 'react-hot-toast';

const DocumentUpload = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [docType, setDocType] = useState('general');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles[0]) {
      setFile(acceptedFiles[0]);
      if (!title) setTitle(acceptedFiles[0].name.replace(/\.[^.]+$/, ''));
    }
  }, [title]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/*': ['.png', '.jpg', '.jpeg'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
      'text/csv': ['.csv'],
    },
    maxFiles: 1,
    maxSize: 25 * 1024 * 1024,
  });

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return toast.error('Please select a file');

    setUploading(true);
    setProgress(0);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', title);
      formData.append('document_type', docType);

      const { data } = await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
          setProgress(Math.round((e.loaded * 100) / e.total));
        },
      });

      toast.success('Document uploaded successfully!');
      navigate(`/documents/${data.data?.id || data.data?.document?.id}`);
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Upload Document</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Upload a document for AI-powered data extraction</p>
      </div>

      <form onSubmit={handleUpload} className="space-y-6">
        {/* Dropzone */}
        <div
          {...getRootProps()}
          className={`glass-card p-8 border-2 border-dashed transition-all duration-300 cursor-pointer
            ${isDragActive
              ? 'border-primary-500 bg-primary-50/50 dark:bg-primary-900/10'
              : file
                ? 'border-emerald-400 bg-emerald-50/50 dark:bg-emerald-900/10'
                : 'border-gray-300 dark:border-dark-600 hover:border-primary-400'
            }`}
        >
          <input {...getInputProps()} />
          <div className="flex flex-col items-center text-center">
            {file ? (
              <>
                <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mb-3">
                  <DocumentTextIcon className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
                </div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">{file.name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{formatSize(file.size)}</p>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setFile(null); }}
                  className="mt-3 text-xs text-red-500 hover:text-red-600 flex items-center gap-1"
                >
                  <XMarkIcon className="w-4 h-4" /> Remove
                </button>
              </>
            ) : (
              <>
                <div className="w-14 h-14 rounded-2xl bg-gray-100 dark:bg-dark-800 flex items-center justify-center mb-3">
                  <CloudArrowUpIcon className="w-7 h-7 text-gray-400" />
                </div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {isDragActive ? 'Drop your file here' : 'Drag & drop or click to browse'}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">PDF, DOC, DOCX, XLSX, CSV, PNG, JPG up to 25MB</p>
              </>
            )}
          </div>
        </div>

        {/* Form Fields */}
        <div className="glass-card p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-field"
              placeholder="Document title"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Document Type</label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="input-field"
            >
              <option value="general">General</option>
              <option value="invoice">Invoice</option>
              <option value="contract">Contract</option>
              <option value="receipt">Receipt</option>
              <option value="report">Report / Spreadsheet</option>
            </select>
          </div>
        </div>

        {/* Upload Progress */}
        {uploading && (
          <div className="glass-card p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Uploading...</span>
              <span className="text-sm text-primary-600">{progress}%</span>
            </div>
            <div className="w-full h-2 bg-gray-200 dark:bg-dark-700 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-primary-500 to-primary-600 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <button type="button" onClick={() => navigate('/documents')} className="btn-secondary flex-1">
            Cancel
          </button>
          <button type="submit" disabled={!file || uploading} className="btn-primary flex-1 gap-2 disabled:opacity-50">
            {uploading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <><SparklesIcon className="w-5 h-5" /> Upload & Process</>
            )}
          </button>
        </div>
      </form>
    </motion.div>
  );
};

export default DocumentUpload;
