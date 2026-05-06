import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';

const TaskCard = ({ task }) => {
  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  return (
    <Link to={`/tasks/${task._id}`} className="task-card" id={`task-${task._id}`}>
      <div className="task-card-content">
        <div className="task-card-title">{task.title}</div>
        <div className="task-card-meta">
          <span className="task-card-op">{task.operation}</span>
          <span>{formatDate(task.createdAt)}</span>
        </div>
      </div>
      <StatusBadge status={task.status} />
      <span className="task-card-arrow">→</span>
    </Link>
  );
};

export default TaskCard;
