import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user } = useAuth();

  return (
    <header className="navbar">
      <div className="navbar__brand">
        <Link to="/dashboard">⚡ TaskFlow</Link>
      </div>
      {user && (
        <div className="navbar__profile">
          <div className="navbar__avatar">{user.name.charAt(0).toUpperCase()}</div>
          <span className="navbar__user">{user.name} ({user.role})</span>
        </div>
      )}
    </header>
  );
};

export default Navbar;
