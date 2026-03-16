const variants = {
  success: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  warning: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  danger: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  info: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  neutral: 'bg-gray-100 text-gray-700 dark:bg-dark-700 dark:text-gray-400',
  primary: 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400',
};

const statusMap = {
  uploaded: 'info', parsing: 'warning', parsed: 'success', extraction_failed: 'danger',
  in_review: 'warning', approved: 'success', rejected: 'danger', archived: 'neutral',
  pending: 'warning', in_progress: 'info', cancelled: 'neutral', returned: 'warning',
  admin: 'primary', manager: 'info', reviewer: 'warning', uploader: 'success', viewer: 'neutral',
};

const Badge = ({ children, variant, status, className = '' }) => {
  const v = variant || statusMap[status] || 'neutral';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${variants[v]} ${className}`}>
      {children || status?.replace(/_/g, ' ')}
    </span>
  );
};

export default Badge;
