import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Clock, ArrowUpRight } from 'lucide-react';
import { useSite } from '../context/SiteContext';

export default function Footer() {
  const { settings, categories } = useSite();

  const socials = [
    { label: 'Facebook', url: settings.social_facebook },
    { label: 'Instagram', url: settings.social_instagram },
    { label: 'LinkedIn', url: settings.social_linkedin },
    { label: 'TikTok', url: settings.social_tiktok },
    { label: 'YouTube', url: settings.social_youtube },
  ].filter((s) => s.url && s.url.trim());

  return (
    <footer className="bg-navy-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-3">
              <img
                src={settings.logo_url || '/images/logo.png'}
                alt={settings.agency_name || 'MASTER LEARNING AGENCY'}
                className="h-12 w-12 rounded-full bg-white object-contain p-0.5"
              />
              <div className="leading-tight">
                <span className="block font-display text-sm font-extrabold tracking-tight text-white">
                  {settings.agency_name || 'MASTER LEARNING AGENCY'}
                </span>
                <span className="block text-xs text-slate-400">
                  {settings.agency_subtitle || 'Formation & Accompagnement'}
                </span>
              </div>
            </Link>
            <p className="text-sm leading-relaxed text-slate-400">
              {settings.footer_about}
            </p>
            {socials.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:border-azure-500 hover:text-white"
                  >
                    {s.label}
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-white">Navigation</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/" className="transition hover:text-white">Accueil</Link></li>
              <li><Link to="/services" className="transition hover:text-white">Toutes nos prestations</Link></li>
              <li><Link to="/a-propos" className="transition hover:text-white">À propos de l’agence</Link></li>
              <li><Link to="/contact" className="transition hover:text-white">Contact</Link></li>
              <li><Link to="/connexion" className="transition hover:text-white">Espace client</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-white">Pôles d’activité</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/services?category=${encodeURIComponent(cat.slug)}`}
                    className="transition hover:text-white"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-white">Coordonnées</h4>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              {settings.contact_email && (
                <li className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-azure-500" />
                  <a href={`mailto:${settings.contact_email}`} className="transition hover:text-white break-all">
                    {settings.contact_email}
                  </a>
                </li>
              )}
              {settings.contact_phone && (
                <li className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-azure-500" />
                  <a href={`tel:${settings.contact_phone}`} className="transition hover:text-white">
                    {settings.contact_phone}
                  </a>
                </li>
              )}
              {settings.contact_address && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-azure-500" />
                  <span>{settings.contact_address}</span>
                </li>
              )}
              {settings.opening_hours && (
                <li className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-azure-500" />
                  <span>{settings.opening_hours}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {settings.copyright_text || 'MASTER LEARNING AGENCY. Tous droits réservés.'}
          </p>
          <div className="flex items-center gap-5">
            <Link to="/mentions-legales" className="transition hover:text-white">
              Mentions légales
            </Link>
            <Link to="/connexion" className="transition hover:text-white">
              Administration
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
