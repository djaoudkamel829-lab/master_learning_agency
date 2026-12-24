import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  FolderTree,
  Inbox,
  Users,
  MessageSquare,
  FileText,
  Settings,
  ShieldCheck,
  LogOut,
  ExternalLink,
  Menu,
  X,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';

const NAV_ITEMS = [
  { to: '/admin', end: true, label: 'Tableau de bord', icon: LayoutDashboard },
  { to: '/admin/services', label: 'Services & formations', icon: Briefcase },
  { to: '/admin/categories', label: 'Catégories', icon: FolderTree },
  { to: '/admin/demandes', label: 'Demandes clients', icon: Inbox },
  { to: '/admin/clients', label: 'Comptes clients', icon: Users },
  { to: '/admin/messages', label: 'Messages contact', icon: MessageSquare },
  { to: '/admin/contenu', label: 'Contenu & FAQ', icon: FileText },
  { to: '/admin/parametres', label: 'Paramètres du site', icon: Settings },
  { to: '/admin/securite', label: 'Sécurité & journaux', icon: ShieldCheck },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const { settings } = useSite();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/connexion');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-navy-950 text-slate-300">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <Link to="/admin" className="flex items-center gap-3">
          <img
            src={settings.logo_url || '/images/logo.png'}
            alt="Logo"
            className="h-10 w-10 rounded-full bg-white object-contain p-0.5"
          />
          <div className="leading-tight">
            <span className="block font-display text-xs font-extrabold tracking-wide text-white">
              MASTER LEARNING
            </span>
            <span className="block text-[11px] font-medium text-azure-500">
              Administration
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Fermer le menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map(({ to, end, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-azure-600/20 text-white border border-azure-500/30'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4 space-y-2.5">
        <div className="rounded-lg bg-white/5 px-3 py-2.5">
          <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
          <p className="truncate text-[11px] text-slate-400">{user?.email}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Voir le site
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-rose-600/20 hover:border-rose-500/40 hover:text-rose-200"
            title="Déconnexion"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F5F7FA]">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-navy-950/60" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[85vw]">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-navy-900 lg:hidden"
              aria-label="Ouvrir le menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-display text-sm font-bold text-navy-900">
              {settings.agency_name || 'MASTER LEARNING AGENCY'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="hidden items-center gap-1.5 text-xs font-semibold text-azure-600 hover:text-azure-700 sm:inline-flex"
            >
              Accéder au site public
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        {user?.must_change_password && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
              <div className="flex items-center gap-2 font-medium">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                Pour renforcer la sécurité, remplacez le mot de passe initial de votre compte administrateur.
              </div>
              <Link
                to="/admin/securite"
                className="font-bold text-amber-900 underline underline-offset-2 hover:text-navy-900"
              >
                Modifier maintenant
              </Link>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
