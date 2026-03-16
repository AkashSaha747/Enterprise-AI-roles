import { motion } from 'framer-motion';
import { SunIcon, MoonIcon } from '@heroicons/react/24/outline';
import { useTheme } from '../../context/ThemeContext';

const ThemeToggle = () => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="relative w-14 h-7 rounded-full bg-gray-200 dark:bg-dark-700 transition-colors duration-300 focus:outline-none"
    >
      <motion.div
        className="absolute top-0.5 w-6 h-6 rounded-full bg-white dark:bg-primary-500 shadow-md flex items-center justify-center"
        animate={{ left: isDark ? '1.75rem' : '0.125rem' }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      >
        {isDark ? (
          <MoonIcon className="w-3.5 h-3.5 text-white" />
        ) : (
          <SunIcon className="w-3.5 h-3.5 text-amber-500" />
        )}
      </motion.div>
    </button>
  );
};

export default ThemeToggle;
