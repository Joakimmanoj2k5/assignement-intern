import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { tasksAPI } from '../services/api';
import StatusBadge from '../components/StatusBadge';

const TaskDetail = () => {
  const { id } = useParams();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchTask = async () => {
    try {
      const res = await tasksAPI.get(id);
      setTask(res.data.data);
    } catch (err) {
      setError('Failed to load task details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTask();
  }, [id]);

  // Auto-poll when task is pending or running
  useEffect(() => {
    if (!task || (task.status !== 'pending' && task.status !== 'running')) return;
    const interval = setInterval(fetchTask, 2000);
    return () => clearInterval(interval);
  }, [task?.status]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="loading-container"><div className="spinner"></div></div>
      </div>
    );
  }

  if (error || !task) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <div className="empty-state-icon">❌</div>
          <div className="empty-state-title">{error || 'Task not found'}</div>
          <Link to="/" className="btn btn-primary">Back to Dashboard</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container" style={{ animation: 'fadeIn 0.4s ease-out' }}>
      <div className="page-header" style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <Link to="/" className="btn btn-ghost btn-sm" id="back-btn">← Back</Link>
        <div style={{ flex: 1 }}>
          <h1 className="page-title">{task.title}</h1>
          <p className="page-subtitle">Task ID: {task._id}</p>
        </div>
        <StatusBadge status={task.status} />
      </div>

      <div className="glass-card-static" style={{ marginBottom: 24 }}>
        <h3 style={{ marginBottom: 16 }}>Task Details</h3>
        <div className="detail-grid">
          <div className="detail-item">
            <span className="detail-label">Operation</span>
            <span className="detail-value"><span className="task-card-op">{task.operation}</span></span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Status</span>
            <span className="detail-value"><StatusBadge status={task.status} /></span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Created</span>
            <span className="detail-value">{formatDate(task.createdAt)}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Updated</span>
            <span className="detail-value">{formatDate(task.updatedAt)}</span>
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          <span className="detail-label">Input Text</span>
          <div className="result-box" style={{ background: 'rgba(255,255,255,0.02)', borderColor: 'var(--glass-border)', marginTop: 8 }}>
            {task.inputText}
          </div>
        </div>
      </div>

      {task.result && (
        <div className="glass-card-static" style={{ marginBottom: 24 }}>
          <h3 style={{ marginBottom: 12, color: 'var(--status-success)' }}>✅ Result</h3>
          <div className="result-box">{task.result}</div>
        </div>
      )}

      {task.logs && task.logs.length > 0 && (
        <div className="glass-card-static">
          <h3 style={{ marginBottom: 12 }}>📋 Logs</h3>
          <div className="log-timeline">
            {task.logs.map((log, i) => (
              <div key={i} className={`log-entry log-entry-${log.level}`}>
                <span className="log-time">{formatDate(log.timestamp)}</span>
                <span className="log-message">{log.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskDetail;
