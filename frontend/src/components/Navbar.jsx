import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) return null;

  const isActive = (path) => location.pathname === path ? 'navbar-link active' : 'navbar-link';

  return (
    <nav className="navbar" id="main-navbar">
      <Link to="/" className="navbar-brand">
        <div className="navbar-brand-icon">⚡</div>
        TaskForge AI
      </Link>

      <div className="navbar-links">
        <Link to="/" className={isActive('/')} id="nav-dashboard">Dashboard</Link>
        <Link to="/tasks/new" className={isActive('/tasks/new')} id="nav-new-task">New Task</Link>
      </div>

      <div className="navbar-user">
        <div className="navbar-avatar">
          {user?.name?.charAt(0)?.toUpperCase() || 'U'}
        </div>
        <button className="btn btn-ghost btn-sm" onClick={logout} id="nav-logout">
          Logout
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
