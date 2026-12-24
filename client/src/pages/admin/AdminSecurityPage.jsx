import React, { useEffect, useState } from 'react';
import { ShieldCheck, Lock, LogOut, UserPlus } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AdminSecurityPage() {
  const { user, setUser } = useAuth();
  const { notify } = useToast();

  const [creds, setCreds] = useState({
    current_password: '',
    new_email: user?.email || '',
    new_password: '',
    confirm_password: '',
  });
  const [savingCreds, setSavingCreds] = useState(false);

  const [sessions, setSessions] = useState([]);
  const [logs, setLogs] = useState([]);
  const [admins, setAdmins] = useState([]);

  const [newAdmin, setNewAdmin] = useState({ name: '', email: '', password: '' });

  const loadSecurity = async () => {
    try {
      const [sessRes, logsRes, admRes] = await Promise.all([
        api.get('/api/auth/sessions'),
        api.get('/api/admin/audit-logs'),
        api.get('/api/admin/admins'),
      ]);
      setSessions(sessRes.sessions || []);
      setLogs(logsRes.logs || []);
      setAdmins(admRes.admins || []);
    } catch {
      notify('Erreur de chargement des données de sécurité.', 'error');
    }
  };

  useEffect(() => {
    loadSecurity();
  }, []);

  const handleUpdateCreds = async (e) => {
    e.preventDefault();
    if (creds.new_password && creds.new_password !== creds.confirm_password) {
      return notify('Les deux mots de passe ne correspondent pas.', 'error');
    }
    setSavingCreds(true);
    try {
      const res = await api.put('/api/auth/password', {
        current_password: creds.current_password,
        new_email: creds.new_email,
        new_password: creds.new_password || undefined,
      });
      setUser(res.user);
      setCreds({
        current_password: '',
        new_email: res.user.email,
        new_password: '',
        confirm_password: '',
      });
      notify(res.message || 'Identifiants mis à jour.');
      loadSecurity();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingCreds(false);
    }
  };

  const revokeOthers = async () => {
    try {
      const res = await api.delete('/api/auth/sessions/others');
      notify(res.message || 'Autres sessions révoquées.');
      loadSecurity();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleAddAdmin = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/admin/admins', newAdmin);
      setNewAdmin({ name: '', email: '', password: '' });
      notify('Compte administrateur ajouté.');
      loadSecurity();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-900">
          Sécurité & journaux d’activité
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Protégez l’accès administrateur, gérez vos sessions actives et consultez l’historique des actions sensibles.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <form onSubmit={handleUpdateCreds} className="card-surface space-y-4 p-6">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-azure-600" />
            <h2 className="font-display text-base font-bold text-navy-900">
              Identifiants administrateur
            </h2>
          </div>

          <div>
            <label className="label-text">Adresse e-mail de connexion</label>
            <input
              type="email"
              required
              value={creds.new_email}
              onChange={(e) => setCreds({ ...creds, new_email: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text">Mot de passe actuel *</label>
            <input
              type="password"
              required
              value={creds.current_password}
              onChange={(e) => setCreds({ ...creds, current_password: e.target.value })}
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Nouveau mot de passe</label>
              <input
                type="password"
                minLength={8}
                placeholder="8 caractères min."
                value={creds.new_password}
                onChange={(e) => setCreds({ ...creds, new_password: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Confirmer</label>
              <input
                type="password"
                minLength={8}
                value={creds.confirm_password}
                onChange={(e) => setCreds({ ...creds, confirm_password: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <button type="submit" disabled={savingCreds} className="btn-primary">
            {savingCreds ? 'Mise à jour...' : 'Mettre à jour mes identifiants'}
          </button>
        </form>

        <div className="card-surface flex flex-col justify-between p-6">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                <h2 className="font-display text-base font-bold text-navy-900">
                  Sessions actives
                </h2>
              </div>
              {sessions.length > 1 && (
                <button type="button" onClick={revokeOthers} className="btn-secondary !px-3 !py-1.5 !text-xs">
                  <LogOut className="h-3.5 w-3.5" />
                  Déconnecter les autres
                </button>
              )}
            </div>

            <div className="mt-4 divide-y divide-slate-100">
              {sessions.map((s) => (
                <div key={s.id} className="py-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-navy-900">
                      {s.is_current ? 'Session actuelle' : 'Autre appareil'}
                    </span>
                    <span className="text-slate-500">{s.ip_address || 'Local'}</span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">{s.user_agent || 'Navigateur'}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Dernière activité : {formatDateTime(s.last_used_at)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-[11px] text-slate-600">
            Protections actives : mots de passe chiffrés (scrypt + sel unique), sessions serveur en cookies HttpOnly SameSite, requêtes SQL paramétrées, validation binaire des images importées, limitation des tentatives de connexion et protection d’origine.
          </div>
        </div>
      </div>

      {/* Additional admins */}
      <div className="card-surface p-6">
        <h2 className="font-display text-base font-bold text-navy-900">Comptes administrateurs</h2>
        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="divide-y divide-slate-100">
            {admins.map((a) => (
              <div key={a.id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <p className="font-semibold text-navy-900">{a.name}</p>
                  <p className="text-xs text-slate-500">{a.email}</p>
                </div>
                <span className="rounded-full bg-navy-900 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  Admin
                </span>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddAdmin} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-navy-900">
              <UserPlus className="h-3.5 w-3.5 text-azure-600" />
              Ajouter un administrateur
            </h3>
            <input
              type="text"
              required
              placeholder="Nom complet"
              value={newAdmin.name}
              onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })}
              className="input-field"
            />
            <input
              type="email"
              required
              placeholder="E-mail"
              value={newAdmin.email}
              onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
              className="input-field"
            />
            <input
              type="password"
              required
              minLength={10}
              placeholder="Mot de passe (10 caractères min.)"
              value={newAdmin.password}
              onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
              className="input-field"
            />
            <button type="submit" className="btn-secondary w-full">
              Créer l’administrateur
            </button>
          </form>
        </div>
      </div>

      {/* Audit Logs */}
      <div className="card-surface overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="font-display text-base font-bold text-navy-900">
            Journal de sécurité & modifications récentes
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-4 py-3">Utilisateur</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Détails</th>
                <th className="px-5 py-3">Adresse IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                    Aucune entrée pour le moment.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-2.5 text-slate-500 whitespace-nowrap">
                      {formatDateTime(log.created_at)}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-navy-900">{log.user_email || 'Système'}</td>
                    <td className="px-4 py-2.5">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-navy-800">
                        {log.action}
                      </span>
                    </td>
                    <td className="max-w-[280px] truncate px-4 py-2.5 text-slate-600">{log.details}</td>
                    <td className="px-5 py-2.5 font-mono text-[11px] text-slate-500">{log.ip_address || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
