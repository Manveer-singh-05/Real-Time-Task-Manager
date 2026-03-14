import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const onLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="sidebar">
      <div className="sidebar__role">Role: {user?.role ?? 'member'}</div>
      <nav className="sidebar__nav">
        <NavLink
          to="/dashboard"
          className={({ isActive }) => `sidebar__link${isActive ? ' sidebar__link--active' : ''}`}
        >
          Dashboard
        </NavLink>
      </nav>
      <button className="sidebar__logout" type="button" onClick={onLogout}>
        Logout
      </button>
    </aside>
  );
};

export default Sidebar;
