import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={token ? (role === 'agent' ? '/agent' : '/my-parcels') : '/'} className="navbar-brand">
          SwiftParcel
        </Link>

        <nav className="navbar-links" aria-label="Main navigation">
          {!token && (
            <NavLink to="/" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              Login
            </NavLink>
          )}

          {token && role !== 'agent' && (
            <>
              <NavLink to="/book" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
                Book Parcel
              </NavLink>
              <NavLink to="/my-parcels" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
                My Parcels
              </NavLink>
            </>
          )}

          {token && role === 'agent' && (
            <NavLink to="/agent" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              Agent Panel
            </NavLink>
          )}

          {token && (
            <div className="navbar-user">
              <span className="user-pill">
                {customer?.name || 'User'} ({role})
              </span>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                Logout
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
