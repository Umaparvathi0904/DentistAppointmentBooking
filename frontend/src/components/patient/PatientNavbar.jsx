import { NavLink } from 'react-router-dom';
import { CalendarPlus, ClipboardList, LayoutDashboard, LogOut, UserRound } from 'lucide-react';

export function PatientNavbar({ user, onLogout }) {
  return (
    <nav className="site-nav site-nav--patient" aria-label="Patient portal navigation">
      <NavLink
        to="/dashboard"
        className={({ isActive }) =>
          `site-nav__link ${isActive ? 'site-nav__link--active' : ''}`
        }
      >
        <LayoutDashboard size={15} strokeWidth={1.8} />
        <span>Dashboard</span>
      </NavLink>

      <NavLink
        to="/book-appointment"
        className={({ isActive }) =>
          `site-nav__link ${isActive ? 'site-nav__link--active' : ''}`
        }
      >
        <CalendarPlus size={15} strokeWidth={1.8} />
        <span>Book</span>
      </NavLink>

      <NavLink
        to="/my-appointments"
        className={({ isActive }) =>
          `site-nav__link ${isActive ? 'site-nav__link--active' : ''}`
        }
      >
        <ClipboardList size={15} strokeWidth={1.8} />
        <span>My Appointments</span>
      </NavLink>

      <NavLink
        to="/profile"
        className={({ isActive }) =>
          `site-nav__link ${isActive ? 'site-nav__link--active' : ''}`
        }
      >
        <UserRound size={15} strokeWidth={1.8} />
        <span>{user?.name?.split(' ')[0] || 'Profile'}</span>
      </NavLink>

      <button
        type="button"
        className="site-nav__link site-nav__logout"
        onClick={onLogout}
      >
        <LogOut size={15} strokeWidth={1.8} />
        <span>Logout</span>
      </button>
    </nav>
  );
}
