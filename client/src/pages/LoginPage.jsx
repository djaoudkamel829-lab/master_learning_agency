import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';

export default function LoginPage() {
  const { login } = useAuth();
  const { settings } = useSite();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      const from = location.state?.from;
      if (user.role === 'ADMIN') {
        navigate(from && from.startsWith('/admin') ? from : '/admin', { replace: true });
      } else {
        navigate(from && !from.startsWith('/admin') ? from : '/espace-client', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Identifiants incorrects.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[75vh] items-center justify-center bg-[#F5F7FA] px-4 py-14">
      <div className="w-full max-w-md">
        <div className="card-surface p-8">
          <div className="flex flex-col items-center text-center">
            <img
              src={settings.logo_url || '/images/logo.png'}
              alt={settings.agency_name}
              className="h-16 w-16 rounded-full border border-slate-100 bg-white object-contain p-1 shadow-subtle"
            />
            <h1 className="mt-4 font-display text-2xl font-extrabold text-navy-900">
              Connexion
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Accédez à votre espace personnel ou d’administration.
            </p>
          </div>

          {error && (
            <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="label-text">Adresse e-mail</label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nom@exemple.com"
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">Mot de passe</label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field"
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full !py-3">
              <Lock className="h-4 w-4" />
              {submitting ? 'Connexion...' : 'Se connecter'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
            Pas encore de compte client ?{' '}
            <Link to="/inscription" className="inline-flex items-center gap-1 font-semibold text-azure-600 hover:text-azure-700">
              Créer un compte
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Connexion protégée et session chiffrée
          </p>
        </div>
      </div>
    </div>
  );
}
