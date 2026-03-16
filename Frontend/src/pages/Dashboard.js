import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  DocumentTextIcon, ArrowPathIcon, CheckCircleIcon, ClockIcon,
  ArrowTrendingUpIcon, ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import {
  PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, Legend,
} from 'recharts';
import api from '../api/axios';
import Spinner from '../components/ui/Spinner';

const COLORS = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#64748b'];

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
};
const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [docsByStatus, setDocsByStatus] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [statsRes, docsRes, timelineRes, activityRes] = await Promise.all([
          api.get('/dashboard/stats'),
          api.get('/dashboard/documents-by-status'),
          api.get('/dashboard/approvals-timeline'),
          api.get('/dashboard/user-activity'),
        ]);
        setStats(statsRes.data.data);
        setDocsByStatus(docsRes.data.data);
        setTimeline(timelineRes.data.data);
        setActivity(activityRes.data.data);
      } catch (err) {
        console.error('Dashboard fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Spinner size="lg" />
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Documents',
      value: stats?.documents?.total_documents || 0,
      icon: DocumentTextIcon,
      color: 'from-primary-500 to-primary-600',
      shadow: 'shadow-primary-500/20',
    },
    {
      label: 'Active Workflows',
      value: stats?.workflows?.active_workflows || 0,
      icon: ArrowPathIcon,
      color: 'from-cyan-500 to-cyan-600',
      shadow: 'shadow-cyan-500/20',
    },
    {
      label: 'Pending Approvals',
      value: stats?.pendingApprovals || 0,
      icon: ClockIcon,
      color: 'from-amber-500 to-amber-600',
      shadow: 'shadow-amber-500/20',
    },
    {
      label: 'Approved',
      value: stats?.documents?.approved || 0,
      icon: CheckCircleIcon,
      color: 'from-emerald-500 to-emerald-600',
      shadow: 'shadow-emerald-500/20',
    },
    {
      label: 'In Review',
      value: stats?.documents?.in_review || 0,
      icon: ArrowTrendingUpIcon,
      color: 'from-purple-500 to-purple-600',
      shadow: 'shadow-purple-500/20',
    },
    {
      label: 'Failed',
      value: stats?.documents?.extraction_failed || 0,
      icon: ExclamationTriangleIcon,
      color: 'from-red-500 to-red-600',
      shadow: 'shadow-red-500/20',
    },
  ];

  const pieData = docsByStatus.map((d) => ({
    name: d.status?.replace(/_/g, ' '),
    value: parseInt(d.count),
  }));

  // Group timeline data by date for chart
  const timelineMap = {};
  timeline.forEach(({ date, decision, count }) => {
    if (!timelineMap[date]) timelineMap[date] = { date };
    timelineMap[date][decision] = parseInt(count);
  });
  const timelineData = Object.values(timelineMap);

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map((card) => (
          <motion.div key={card.label} variants={item} className="stat-card">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.color} ${card.shadow} shadow-lg flex items-center justify-center mb-3`}>
              <card.icon className="w-5 h-5 text-white" />
            </div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{card.value}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{card.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Documents by Status - Pie Chart */}
        <motion.div variants={item} className="glass-card p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Documents by Status</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {pieData.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: 'rgba(255,255,255,0.95)',
                    border: 'none',
                    borderRadius: '12px',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-400">No data yet</div>
          )}
        </motion.div>

        {/* Approvals Timeline - Line Chart */}
        <motion.div variants={item} className="glass-card p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Approvals Timeline</h3>
          {timelineData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={timelineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    background: 'rgba(255,255,255,0.95)',
                    border: 'none',
                    borderRadius: '12px',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                  }}
                />
                <Legend />
                <Line type="monotone" dataKey="approved" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="rejected" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="returned" stroke="#f59e0b" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-400">No data yet</div>
          )}
        </motion.div>
      </div>

      {/* User Activity - Bar Chart */}
      <motion.div variants={item} className="glass-card p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Top Reviewers (Last 30 Days)</h3>
        {activity.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={activity}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="full_name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  background: 'rgba(255,255,255,0.95)',
                  border: 'none',
                  borderRadius: '12px',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                }}
              />
              <Legend />
              <Bar dataKey="approved_count" name="Approved" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="rejected_count" name="Rejected" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center h-64 text-gray-400">No reviewer activity yet</div>
        )}
      </motion.div>
    </motion.div>
  );
};

export default Dashboard;
