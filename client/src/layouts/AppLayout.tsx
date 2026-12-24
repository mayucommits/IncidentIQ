import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Radio,
  ListChecks,
  FileText,
  BookOpen,
  LogOut,
  Search,
  Menu,
  X,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { Brand } from '../components/ui';
import { useAuth } from '../context/AuthContext';

const navigation = [
  { path: '/', label: 'Overview', icon: LayoutDashboard },
  { path: '/incidents', label: 'Incidents', icon: Radio },
  { path: '/actions', label: 'Action items', icon: ListChecks },
  { path: '/postmortems', label: 'Postmortems', icon: FileText },
];
export function AppLayout() {
  const { user, logout } = useAuth(),
    navigate = useNavigate(),
    location = useLocation();
  const [open, setOpen] = useState(false),
    [search, setSearch] = useState('');
  const title = location.pathname.startsWith('/incidents')
    ? 'Incidents'
    : navigation.find((item) => item.path === location.pathname)?.label || 'Workspace guide';
  return (
    <div className="app-shell">
      {open && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        />
      )}
      <aside className={'sidebar ' + (open ? 'is-open' : '')}>
        <NavLink to="/" className="brand-link" onClick={() => setOpen(false)}>
          <Brand />
        </NavLink>
        <button
          className="mobile-close icon-button"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        >
          <X />
        </button>
        <div className="workspace-label">
          <span className="workspace-avatar">{user?.name.slice(0, 1)}</span>
          <div>
            <strong>Personal workspace</strong>
            <small>Your incident command center</small>
          </div>
        </div>
        <p className="nav-label">WORKSPACE</p>
        <nav aria-label="Main navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              onClick={() => setOpen(false)}
              className={({ isActive }) => 'nav-item ' + (isActive ? 'active' : '')}
            >
              <item.icon size={19} />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <ShieldCheck size={21} />
            <strong>Built for better outcomes.</strong>
            <p>
              Document the details.
              <br />
              Make the next response better.
            </p>
          </div>
          <NavLink className="nav-item" to="/guide" onClick={() => setOpen(false)}>
            <BookOpen size={18} />
            Workspace guide
          </NavLink>
          <div className="user-panel">
            <span className="avatar">{user?.name.slice(0, 1)}</span>
            <div>
              <strong>{user?.name}</strong>
              <small>Personal account</small>
            </div>
            <button title="Sign out" aria-label="Sign out" onClick={logout}>
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="mobile-menu icon-button"
              aria-label="Open navigation"
              onClick={() => setOpen(true)}
            >
              <Menu size={21} />
            </button>
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>{title}</strong>
          </div>
          <form
            className="global-search"
            onSubmit={(event) => {
              event.preventDefault();
              navigate('/incidents?q=' + encodeURIComponent(search));
              setSearch('');
            }}
          >
            <Search size={16} />
            <input
              aria-label="Search all incidents"
              placeholder="Search incidents…"
              value={search}
              maxLength={100}
              onChange={(event) => setSearch(event.target.value)}
            />
            <kbd>↵</kbd>
          </form>
          <span className="private-label">
            <span />
            Private workspace
          </span>
        </header>
        <main id="main-content" key={location.pathname}>
          <Outlet />
        </main>
        <footer className="app-footer">
          <span>
            IncidentIQ <span className="muted">/</span> Understand failures. Prevent recurrence.
          </span>
          <span className="footer-dot" /> <span>Your data. Your workspace.</span>
        </footer>
      </div>
    </div>
  );
}
