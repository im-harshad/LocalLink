import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, MapPin, ShieldCheck, LogOut, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath =
    user?.role === 'ADMIN'
      ? '/admin'
      : user?.role === 'PROVIDER'
        ? '/provider'
        : '/customer';

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--ll-border)] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--ll-primary)] text-white shadow-sm">
              <MapPin className="h-5 w-5 text-[#4F8CFF]" />
            </div>
            <div className="leading-tight">
              <span className="text-lg font-bold tracking-tight text-[var(--ll-primary)]">
                LocalLink
              </span>
              <span className="hidden sm:block text-[10px] font-medium text-[var(--ll-text-muted)]">
                All India Services
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <NavLink
              to="/explore"
              className={({ isActive }) =>
                isActive ? 'text-[var(--ll-secondary)]' : 'text-slate-600 hover:text-[var(--ll-primary)]'
              }
            >
              Explore Services
            </NavLink>
            <NavLink
              to="/providers"
              className={({ isActive }) =>
                isActive ? 'text-[var(--ll-secondary)]' : 'text-slate-600 hover:text-[var(--ll-primary)]'
              }
            >
              Providers
            </NavLink>
            <NavLink
              to="/about"
              className={({ isActive }) =>
                isActive ? 'text-[var(--ll-secondary)]' : 'text-slate-600 hover:text-[var(--ll-primary)]'
              }
            >
              About
            </NavLink>
            <NavLink
              to="/faq"
              className={({ isActive }) =>
                isActive ? 'text-[var(--ll-secondary)]' : 'text-slate-600 hover:text-[var(--ll-primary)]'
              }
            >
              Help & FAQ
            </NavLink>
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <Link to={dashboardPath}>
                <Button variant="outline" size="sm">
                  <LayoutDashboard className="w-4 h-4" />
                  Dashboard
                </Button>
              </Link>
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                <LogOut className="w-4 h-4" />
                Sign Out
              </Button>
            </>
          ) : (
            <>
              <Link to="/register/provider">
                <Button variant="ghost" size="sm">
                  <ShieldCheck className="w-4 h-4 text-[var(--ll-secondary)]" />
                  Become a Provider
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="outline" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link to="/register/customer">
                <Button size="sm">Get Started</Button>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[var(--ll-border)] bg-white px-4 py-4 space-y-3">
          <div className="flex flex-col space-y-2 text-sm font-medium">
            <Link to="/explore" onClick={() => setMobileOpen(false)} className="py-2 text-slate-700">
              Explore Services
            </Link>
            <Link to="/providers" onClick={() => setMobileOpen(false)} className="py-2 text-slate-700">
              Providers Directory
            </Link>
            <Link to="/about" onClick={() => setMobileOpen(false)} className="py-2 text-slate-700">
              About LocalLink
            </Link>
            <Link to="/faq" onClick={() => setMobileOpen(false)} className="py-2 text-slate-700">
              Help & FAQ
            </Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)} className="py-2 text-slate-700">
              Contact Us
            </Link>
          </div>
          <div className="pt-3 border-t border-[var(--ll-border)] flex flex-col gap-2">
            {user ? (
              <>
                <Link to={dashboardPath} onClick={() => setMobileOpen(false)}>
                  <Button className="w-full">Go to Dashboard</Button>
                </Link>
                <Button variant="outline" className="w-full" onClick={handleLogout}>
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" className="w-full">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register/customer" onClick={() => setMobileOpen(false)}>
                  <Button className="w-full">Sign Up as Customer</Button>
                </Link>
                <Link to="/register/provider" onClick={() => setMobileOpen(false)}>
                  <Button variant="secondary" className="w-full">
                    Register as Provider
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
