const Spinner = ({ size = 'md', className = '' }) => {
  const sizes = { sm: 'w-4 h-4', md: 'w-8 h-8', lg: 'w-12 h-12' };
  return (
    <div className={`${sizes[size]} ${className}`}>
      <div className="w-full h-full border-2 border-primary-200 dark:border-primary-800 border-t-primary-600 rounded-full animate-spin" />
    </div>
  );
};

export default Spinner;
