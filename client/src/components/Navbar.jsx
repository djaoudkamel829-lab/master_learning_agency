import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, User, LayoutDashboard, LogOut } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { settings } = useSite();
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const links = [
    { to: '/', label: 'Accueil' },
    { to: '/services', label: 'Prestations' },
    { to: '/a-propos', label: 'À propos' },
    { to: '/contact', label: 'Contact' },
  ];

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-all duration-200 ${
        scrolled
          ? 'border-slate-200/90 bg-white/95 backdrop-blur-md shadow-subtle'
          : 'border-slate-100 bg-white'
      }`}
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-3">
          <img
            src={settings.logo_url || '/images/logo.png'}
            alt={settings.agency_name || 'MASTER LEARNING AGENCY'}
            className="h-12 w-12 rounded-full border border-slate-100 bg-white object-contain p-0.5"
          />
          <div className="hidden sm:block leading-tight">
            <span className="block font-display text-sm font-extrabold tracking-tight text-navy-900">
              {settings.agency_name || 'MASTER LEARNING AGENCY'}
            </span>
            <span className="block text-[11px] font-medium text-slate-500">
              {settings.agency_subtitle || 'Formation & Accompagnement'}
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              data-active={isActive(link.to) ? 'true' : 'false'}
              className={`nav-underline text-sm font-medium transition-colors ${
                isActive(link.to)
                  ? 'text-navy-900 font-semibold'
                  : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          {user ? (
            <>
              <Link
                to={user.role === 'ADMIN' ? '/admin' : '/espace-client'}
                className="btn-secondary !py-2 !px-3.5"
              >
                {user.role === 'ADMIN' ? (
                  <>
                    <LayoutDashboard className="h-4 w-4 text-azure-600" />
                    Espace admin
                  </>
                ) : (
                  <>
                    <User className="h-4 w-4 text-azure-600" />
                    Mon espace
                  </>
                )}
              </Link>
              <button
                type="button"
                onClick={logout}
                className="btn-ghost !px-2.5 !py-2"
                title="Déconnexion"
                aria-label="Déconnexion"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link to="/connexion" className="btn-ghost !px-3.5 !py-2">
                Connexion
              </Link>
              <Link to="/services" className="btn-primary !py-2 !px-4">
                Demander un service
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-navy-900 md:hidden"
          aria-label="Menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 md:hidden">
          <nav className="flex flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`rounded-lg px-3.5 py-2.5 text-sm font-medium ${
                  isActive(link.to)
                    ? 'bg-azure-50 text-azure-700 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
            {user ? (
              <>
                <Link
                  to={user.role === 'ADMIN' ? '/admin' : '/espace-client'}
                  className="btn-primary w-full"
                >
                  {user.role === 'ADMIN' ? 'Tableau de bord admin' : 'Mon espace client'}
                </Link>
                <button type="button" onClick={logout} className="btn-secondary w-full">
                  Déconnexion
                </button>
              </>
            ) : (
              <>
                <Link to="/connexion" className="btn-secondary w-full">
                  Connexion / Inscription
                </Link>
                <Link to="/services" className="btn-primary w-full">
                  Voir nos prestations
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
