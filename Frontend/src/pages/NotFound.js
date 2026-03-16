import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HomeIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';

const NotFound = () => (
  <div className="min-h-screen flex items-center justify-center p-8 bg-gray-50 dark:bg-dark-950 bg-mesh">
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="text-center max-w-md"
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', delay: 0.2 }}
        className="text-8xl font-black gradient-text mb-4"
      >
        404
      </motion.div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Page not found</h1>
      <p className="text-gray-500 dark:text-gray-400 mb-8">
        The page you're looking for doesn't exist or has been moved.
      </p>
      <div className="flex items-center justify-center gap-3">
        <button onClick={() => window.history.back()} className="btn-secondary gap-2">
          <ArrowLeftIcon className="w-4 h-4" /> Go Back
        </button>
        <Link to="/" className="btn-primary gap-2">
          <HomeIcon className="w-4 h-4" /> Dashboard
        </Link>
      </div>
    </motion.div>
  </div>
);

export default NotFound;
