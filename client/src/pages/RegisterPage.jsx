import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const { settings } = useSite();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    organization: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 8) {
      return setError('Le mot de passe doit contenir au moins 8 caractères.');
    }
    if (form.password !== form.confirmPassword) {
      return setError('Les deux mots de passe ne correspondent pas.');
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        phone: form.phone,
        organization: form.organization,
        password: form.password,
      });
      navigate('/espace-client', { replace: true });
    } catch (err) {
      setError(err.message || 'Impossible de créer le compte.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[75vh] items-center justify-center bg-[#F5F7FA] px-4 py-14">
      <div className="w-full max-w-lg">
        <div className="card-surface p-8">
          <div className="flex flex-col items-center text-center">
            <img
              src={settings.logo_url || '/images/logo.png'}
              alt={settings.agency_name}
              className="h-14 w-14 rounded-full border border-slate-100 bg-white object-contain p-1 shadow-subtle"
            />
            <h1 className="mt-4 font-display text-2xl font-extrabold text-navy-900">
              Créer un compte client
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Suivez vos demandes de formation, vos devis et nos échanges en un seul endroit.
            </p>
          </div>

          {error && (
            <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="label-text">Nom complet *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ex. Karim Mansouri"
                className="input-field"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label-text">Adresse e-mail *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="nom@exemple.com"
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Téléphone</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="0550 00 00 00"
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="label-text">Entreprise / établissement</label>
              <input
                type="text"
                value={form.organization}
                onChange={(e) => setForm({ ...form, organization: e.target.value })}
                placeholder="Optionnel"
                className="input-field"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label-text">Mot de passe *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="8 caractères min."
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Confirmer *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  placeholder="Répéter le mot de passe"
                  className="input-field"
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full !py-3">
              <UserPlus className="h-4 w-4" />
              {submitting ? 'Création du compte...' : 'Créer mon compte'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
            Déjà inscrit ?{' '}
            <Link to="/connexion" className="font-semibold text-azure-600 hover:text-azure-700">
              Se connecter
            </Link>
          </div>

          <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Vos données personnelles sont protégées.
          </p>
        </div>
      </div>
    </div>
  );
}
