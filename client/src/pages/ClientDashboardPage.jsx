import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Clock,
  CheckCircle2,
  User,
  Lock,
  Plus,
  MessageSquare,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatDate, formatMoney, REQUEST_STATUS_MAP } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import { useToast } from '../context/ToastContext';

export default function ClientDashboardPage() {
  const { user, setUser } = useAuth();
  const { settings } = useSite();
  const { notify } = useToast();

  const [tab, setTab] = useState('requests');
  const [requests, setRequests] = useState([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, confirmed: 0 });
  const [loading, setLoading] = useState(true);

  const [profile, setProfile] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    organization: user?.organization || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    current_password: '',
    new_password: '',
    confirm: '',
  });
  const [savingPass, setSavingPass] = useState(false);

  useEffect(() => {
    api
      .get('/api/client/requests')
      .then((res) => {
        setRequests(res.requests || []);
        setSummary(res.summary || { total: 0, pending: 0, confirmed: 0 });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.put('/api/auth/profile', profile);
      setUser(res.user);
      notify('Profil mis à jour.');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    if (passwords.new_password !== passwords.confirm) {
      return notify('Les deux mots de passe ne correspondent pas.', 'error');
    }
    setSavingPass(true);
    try {
      await api.put('/api/auth/password', {
        current_password: passwords.current_password,
        new_password: passwords.new_password,
      });
      setPasswords({ current_password: '', new_password: '', confirm: '' });
      notify('Mot de passe modifié avec succès.');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div className="min-h-[75vh] bg-[#F5F7FA] pb-16">
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 py-10 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-azure-600">
              Espace client
            </p>
            <h1 className="mt-1 font-display text-2xl font-extrabold text-navy-900 sm:text-3xl">
              Bonjour, {user?.name}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Consultez l’état de vos demandes de services et gérez vos informations personnelles.
            </p>
          </div>
          <Link to="/services" className="btn-primary shrink-0">
            <Plus className="h-4 w-4" />
            Nouvelle demande
          </Link>
        </div>
      </section>

      <div className="mx-auto mt-8 max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="card-surface flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-slate-100 text-navy-900">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <p className="tabular-nums font-display text-2xl font-extrabold text-navy-900">{summary.total}</p>
              <p className="text-xs font-medium text-slate-500">Demandes envoyées</p>
            </div>
          </div>
          <div className="card-surface flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-azure-50 text-azure-600">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="tabular-nums font-display text-2xl font-extrabold text-navy-900">{summary.pending}</p>
              <p className="text-xs font-medium text-slate-500">En cours de traitement</p>
            </div>
          </div>
          <div className="card-surface flex items-center gap-4 p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <p className="tabular-nums font-display text-2xl font-extrabold text-navy-900">{summary.confirmed}</p>
              <p className="text-xs font-medium text-slate-500">Confirmées / terminées</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => setTab('requests')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              tab === 'requests' ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-white hover:text-navy-900'
            }`}
          >
            <FileText className="h-4 w-4" />
            Mes demandes
          </button>
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              tab === 'profile' ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-white hover:text-navy-900'
            }`}
          >
            <User className="h-4 w-4" />
            Mon profil
          </button>
          <button
            type="button"
            onClick={() => setTab('security')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              tab === 'security' ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-white hover:text-navy-900'
            }`}
          >
            <Lock className="h-4 w-4" />
            Mot de passe
          </button>
        </div>

        <div className="mt-6">
          {tab === 'requests' && (
            <div className="space-y-4">
              {loading ? (
                <div className="h-40 animate-pulse rounded-xl bg-white" />
              ) : requests.length === 0 ? (
                <div className="card-surface p-12 text-center">
                  <p className="font-display text-lg font-bold text-navy-900">
                    Aucune demande pour le moment
                  </p>
                  <p className="mt-2 text-sm text-slate-600">
                    Parcourez notre catalogue de formations et d’accompagnements pour soumettre votre première demande.
                  </p>
                  <Link to="/services" className="btn-primary mt-5">
                    Découvrir le catalogue
                  </Link>
                </div>
              ) : (
                requests.map((req) => {
                  const badge = REQUEST_STATUS_MAP[req.status] || REQUEST_STATUS_MAP.new;
                  return (
                    <div key={req.id} className="card-surface p-5 sm:p-6">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="tabular-nums rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                              {req.reference}
                            </span>
                            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}>
                              {badge.label}
                            </span>
                          </div>
                          <h3 className="mt-2 font-display text-lg font-bold text-navy-900">
                            {req.service_title}
                          </h3>
                          <p className="mt-1 text-xs text-slate-500">
                            Envoyée le {formatDate(req.created_at)}
                            {req.preferred_format ? ` · Format : ${req.preferred_format}` : ''}
                            {req.participants ? ` · ${req.participants} participant(s)` : ''}
                          </p>
                        </div>

                        {req.quoted_price !== null && req.quoted_price !== undefined && (
                          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-right">
                            <span className="block text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                              Montant proposé
                            </span>
                            <span className="tabular-nums text-sm font-extrabold text-emerald-900">
                              {formatMoney(req.quoted_price, settings.currency)}
                            </span>
                          </div>
                        )}
                      </div>

                      {req.message && (
                        <p className="mt-3 text-sm text-slate-600">{req.message}</p>
                      )}

                      {req.client_response && (
                        <div className="mt-4 rounded-lg border border-azure-100 bg-azure-50/70 p-4">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-azure-700">
                            <MessageSquare className="h-3.5 w-3.5" />
                            Réponse de {settings.agency_name}
                          </div>
                          <p className="mt-1.5 whitespace-pre-line text-sm text-navy-900">
                            {req.client_response}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="card-surface max-w-xl space-y-4 p-6 sm:p-8">
              <h2 className="font-display text-lg font-bold text-navy-900">Informations personnelles</h2>
              <div>
                <label className="label-text">Adresse e-mail</label>
                <input type="email" disabled value={user?.email || ''} className="input-field" />
              </div>
              <div>
                <label className="label-text">Nom complet</label>
                <input
                  type="text"
                  required
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Téléphone</label>
                <input
                  type="tel"
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Entreprise / établissement</label>
                <input
                  type="text"
                  value={profile.organization}
                  onChange={(e) => setProfile({ ...profile, organization: e.target.value })}
                  className="input-field"
                />
              </div>
              <button type="submit" disabled={savingProfile} className="btn-primary">
                {savingProfile ? 'Enregistrement...' : 'Enregistrer les modifications'}
              </button>
            </form>
          )}

          {tab === 'security' && (
            <form onSubmit={handleSavePassword} className="card-surface max-w-xl space-y-4 p-6 sm:p-8">
              <h2 className="font-display text-lg font-bold text-navy-900">Modifier mon mot de passe</h2>
              <div>
                <label className="label-text">Mot de passe actuel</label>
                <input
                  type="password"
                  required
                  value={passwords.current_password}
                  onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Nouveau mot de passe</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={passwords.new_password}
                  onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Confirmer le nouveau mot de passe</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={passwords.confirm}
                  onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                  className="input-field"
                />
              </div>
              <button type="submit" disabled={savingPass} className="btn-primary">
                {savingPass ? 'Mise à jour...' : 'Mettre à jour le mot de passe'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
