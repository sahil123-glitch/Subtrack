import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const linkClass = ({ isActive }) =>
  `rounded-md px-3 py-2 text-sm font-medium ${
    isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
        <Link to="/" className="mr-4 text-lg font-bold text-indigo-700">
          SubTrack
        </Link>
        <NavLink to="/" end className={linkClass}>
          Dashboard
        </NavLink>
        <NavLink to="/subscriptions" end className={linkClass}>
          Subscriptions
        </NavLink>

        <div className="ml-auto flex items-center gap-3">
          <Link to="/subscriptions/new" className="btn-primary">
            + Add subscription
          </Link>
          <span className="hidden text-sm text-slate-500 sm:inline">{user?.name}</span>
          <button type="button" onClick={handleLogout} className="btn-secondary">
            Log out
          </button>
        </div>
      </nav>
    </header>
  );
}
