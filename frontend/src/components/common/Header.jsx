import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import { CalendarCheck2, ClipboardList, LogIn, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { PatientNavbar } from '../patient/PatientNavbar';
import './Header.css';

export function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isReceptionRoute = location.pathname.startsWith('/reception');

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link to="/" className="brand-mark" aria-label="Aranya Dental Studio home">
          <span className="brand-mark__emblem" aria-hidden="true">
            A
          </span>
          <span className="brand-mark__text">
            <span className="brand-mark__name">Aranya Dental Studio</span>
            <span className="brand-mark__sub">Restorative &amp; Preventive Care</span>
          </span>
        </Link>

        {isReceptionRoute ? (
          <nav className="site-nav" aria-label="Receptionist navigation">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `site-nav__link ${isActive ? 'site-nav__link--active' : ''}`
              }
            >
              <CalendarCheck2 size={16} strokeWidth={1.8} />
              <span>Clinic Home</span>
            </NavLink>

            <NavLink
              to="/reception"
              className={({ isActive }) =>
                `site-nav__link ${isActive ? 'site-nav__link--active' : ''}`
              }
            >
              <ClipboardList size={16} strokeWidth={1.8} />
              <span>Receptionist Portal</span>
            </NavLink>
          </nav>
        ) : isAuthenticated && user?.role === 'PATIENT' ? (
          <PatientNavbar user={user} onLogout={handleLogout} />
        ) : (
          <nav className="site-nav" aria-label="Primary navigation">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `site-nav__link ${isActive ? 'site-nav__link--active' : ''}`
              }
            >
              <CalendarCheck2 size={15} strokeWidth={1.8} />
              <span>Explore</span>
            </NavLink>

            <NavLink
              to="/login"
              className={({ isActive }) =>
                `site-nav__link ${isActive ? 'site-nav__link--active' : ''}`
              }
            >
              <LogIn size={15} strokeWidth={1.8} />
              <span>Sign In</span>
            </NavLink>

            <NavLink
              to="/signup"
              className={({ isActive }) =>
                `site-nav__link ${isActive ? 'site-nav__link--active' : ''}`
              }
            >
              <UserPlus size={15} strokeWidth={1.8} />
              <span>Sign Up</span>
            </NavLink>

            <NavLink
              to="/reception"
              className={({ isActive }) =>
                `site-nav__link ${isActive ? 'site-nav__link--active' : ''}`
              }
            >
              <ClipboardList size={15} strokeWidth={1.8} />
              <span>Reception</span>
            </NavLink>
          </nav>
        )}
      </div>
    </header>
  );
}
