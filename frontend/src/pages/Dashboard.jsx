import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { tasksAPI } from '../services/api';
import TaskCard from '../components/TaskCard';

const Dashboard = () => {
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, running: 0, success: 0, failed: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [tasksRes, statsRes] = await Promise.all([
          tasksAPI.list({ limit: 20 }),
          tasksAPI.getStats(),
        ]);
        setTasks(tasksRes.data.data);
        setStats(statsRes.data.data);
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <div className="loading-container"><div className="spinner"></div></div>
      </div>
    );
  }

  const successRate = stats.total > 0 ? Math.round((stats.success / stats.total) * 100) : 0;

  return (
    <div className="page-container" style={{ animation: 'fadeIn 0.4s ease-out' }}>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Monitor your AI task processing pipeline</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card" id="stat-total">
          <div className="stat-icon" style={{ background: 'rgba(139,92,246,0.1)', color: 'var(--accent-start)' }}>📊</div>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-label">Total Tasks</div>
        </div>
        <div className="stat-card" id="stat-success">
          <div className="stat-icon" style={{ background: 'var(--status-success-bg)', color: 'var(--status-success)' }}>✅</div>
          <div className="stat-value" style={{ color: 'var(--status-success)' }}>{successRate}%</div>
          <div className="stat-label">Success Rate</div>
        </div>
        <div className="stat-card" id="stat-pending">
          <div className="stat-icon" style={{ background: 'var(--status-pending-bg)', color: 'var(--status-pending)' }}>⏳</div>
          <div className="stat-value" style={{ color: 'var(--status-pending)' }}>{stats.pending}</div>
          <div className="stat-label">Pending</div>
        </div>
        <div className="stat-card" id="stat-running">
          <div className="stat-icon" style={{ background: 'var(--status-running-bg)', color: 'var(--status-running)' }}>🔄</div>
          <div className="stat-value" style={{ color: 'var(--status-running)' }}>{stats.running}</div>
          <div className="stat-label">Running</div>
        </div>
      </div>

      <div className="task-list-header">
        <h3>Recent Tasks</h3>
        <Link to="/tasks/new" className="btn btn-primary btn-sm" id="dashboard-new-task">
          + New Task
        </Link>
      </div>

      {tasks.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🚀</div>
          <div className="empty-state-title">No tasks yet</div>
          <div className="empty-state-desc">Create your first AI processing task to get started</div>
          <Link to="/tasks/new" className="btn btn-primary" id="empty-new-task">Create Task</Link>
        </div>
      ) : (
        <div className="task-list">
          {tasks.map((task) => (
            <TaskCard key={task._id} task={task} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
