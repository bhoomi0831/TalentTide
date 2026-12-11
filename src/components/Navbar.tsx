import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Menu, Moon, Sun, Waves, X } from 'lucide-react';
import { useHrData } from '../context/HrDataContext';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/explore', label: 'Explore' },
  { to: '/drivers', label: 'Drivers' },
  { to: '/talent-at-risk', label: 'Talent at Risk' },
  { to: '/story', label: 'Story & Actions' },
  { to: '/data', label: 'Data' },
];

export function Navbar() {
  const { theme, toggleTheme } = useHrData();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-[#0b1e2d]/85 backdrop-blur-lg">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <NavLink
          to="/"
          onClick={() => setMobileOpen(false)}
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 group"
        >
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-[#ff6b6b] via-[#ffc94d] to-[#2ee6a8] text-[#0b1e2d] shadow-sm">
            <Waves className="w-4 h-4 stroke-[2.4]" />
          </span>
          <span className="font-display text-lg font-extrabold tracking-tight text-[#0b1e2d] dark:text-white">
            TalentTide
          </span>
        </NavLink>

        {/* Desktop Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-1 lg:gap-2"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-150 ${
                  isActive
                    ? 'bg-gradient-to-r from-[#ff6b6b]/15 via-[#ffc94d]/15 to-[#4cc9f0]/15 text-[#0b1e2d] dark:text-white border border-[#4cc9f0]/40'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0b1e2d] dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-white/5'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 text-slate-700 dark:text-slate-200 hover:border-[#4cc9f0]/60 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#ffc94d]" />
            ) : (
              <Moon className="w-4 h-4 text-[#0b1e2d]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#0b1e2d]/95 backdrop-blur-lg px-4 py-3 space-y-1"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-gradient-to-r from-[#ff6b6b]/20 to-[#4cc9f0]/20 text-[#0b1e2d] dark:text-white border border-[#4cc9f0]/40'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  );
}
