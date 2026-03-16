import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  HomeIcon, DocumentTextIcon, ArrowPathIcon, CheckCircleIcon,
  UsersIcon, ClipboardDocumentListIcon, ChevronLeftIcon,
  SparklesIcon, CloudIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { path: '/', icon: HomeIcon, label: 'Dashboard', permission: 'dashboard:read' },
  { path: '/documents', icon: DocumentTextIcon, label: 'Documents', permission: 'documents:read' },
  { path: '/workflows', icon: ArrowPathIcon, label: 'Workflows', permission: 'workflows:read' },
  { path: '/approvals', icon: CheckCircleIcon, label: 'Approvals', permission: 'approvals:read' },
  { path: '/users', icon: UsersIcon, label: 'Users', permission: 'users:read' },
  { path: '/audit', icon: ClipboardDocumentListIcon, label: 'Audit Log', permission: 'audit:read' },
  { path: '/storage', icon: CloudIcon, label: 'Storage', roleOnly: 'admin' },
];

const Sidebar = ({ collapsed, setCollapsed }) => {
  const { hasPermission, user } = useAuth();
  const location = useLocation();

  const filteredNav = navItems.filter((item) => {
    if (item.roleOnly) return user?.role_name === item.roleOnly;
    return hasPermission(item.permission);
  });

  return (
    <motion.aside
      animate={{ width: collapsed ? 80 : 260 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
      className="fixed left-0 top-0 bottom-0 z-40 flex flex-col gradient-bg"
    >
      {/* Logo */}
      <div className="flex items-center h-16 px-4">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
            <SparklesIcon className="w-6 h-6 text-white" />
          </div>
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-xl font-bold text-white whitespace-nowrap"
            >
              DocFlow AI
            </motion.span>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {filteredNav.map((item) => {
          const isActive = location.pathname === item.path ||
            (item.path !== '/' && location.pathname.startsWith(item.path));

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200
                ${isActive
                  ? 'bg-white/20 text-white shadow-lg shadow-black/10'
                  : 'text-white/70 hover:text-white hover:bg-white/10'
                }`}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {collapsed && (
                <span className="absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-gray-900 text-white text-xs font-medium whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 pointer-events-none z-50 shadow-lg">
                  {item.label}
                </span>
              )}
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-sm font-medium whitespace-nowrap"
                >
                  {item.label}
                </motion.span>
              )}
              {isActive && !collapsed && (
                <motion.div
                  layoutId="activeNav"
                  className="ml-auto w-1.5 h-1.5 rounded-full bg-white"
                />
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Collapse button */}
      <div className="p-3">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-all"
        >
          <motion.div animate={{ rotate: collapsed ? 180 : 0 }}>
            <ChevronLeftIcon className="w-5 h-5" />
          </motion.div>
        </button>
      </div>
    </motion.aside>
  );
};

export default Sidebar;
