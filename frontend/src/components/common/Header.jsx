import { NavLink, Link } from 'react-router-dom';
import { CalendarCheck2, ClipboardList } from 'lucide-react';
import './Header.css';

export function Header() {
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

        <nav className="site-nav" aria-label="Primary navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `site-nav__link ${isActive ? 'site-nav__link--active' : ''}`
            }
          >
            <CalendarCheck2 size={16} strokeWidth={1.8} />
            <span>Book Appointment</span>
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
      </div>
    </header>
  );
}
