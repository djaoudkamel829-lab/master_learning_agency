import React, { useEffect, useState } from 'react';
import { Search, KeyRound, Ban, CheckCircle2, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import ConfirmModal from '../../components/ConfirmModal';

export default function AdminClientsPage() {
  const { notify } = useToast();
  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [tempCreds, setTempCreds] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const qs = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : '';
      const res = await api.get(`/api/admin/clients${qs}`);
      setClients(res.clients || []);
    } catch {
      notify('Impossible de charger les comptes clients.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(load, 160);
    return () => clearTimeout(t);
  }, [search]);

  const toggleActive = async (client) => {
    try {
      await api.put(`/api/admin/clients/${client.id}`, { is_active: !client.is_active });
      notify(client.is_active ? 'Compte suspendu.' : 'Compte réactivé.');
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const resetPassword = async (client) => {
    try {
      const res = await api.post(`/api/admin/clients/${client.id}/reset-password`, {});
      setTempCreds({ email: client.email, password: res.temporary_password });
      notify('Mot de passe temporaire généré.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/api/admin/clients/${deleteTarget.id}`);
      notify('Compte client supprimé.');
      setDeleteTarget(null);
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-900">Comptes clients</h1>
        <p className="mt-1 text-sm text-slate-600">
          Gérez les comptes inscrits sur l’interface client.
        </p>
      </div>

      {tempCreds && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <p className="font-bold">Mot de passe temporaire généré</p>
          <p className="mt-1 text-xs">
            Compte : <strong>{tempCreds.email}</strong> — Mot de passe :{' '}
            <code className="rounded bg-white px-2 py-0.5 font-mono font-bold text-navy-900">
              {tempCreds.password}
            </code>
          </p>
          <button
            type="button"
            onClick={() => setTempCreds(null)}
            className="mt-2 text-xs font-semibold underline"
          >
            Fermer cet avis
          </button>
        </div>
      )}

      <div className="card-surface p-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un client..."
            className="input-field !pl-9"
          />
        </div>
      </div>

      <div className="card-surface overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Chargement...</div>
        ) : clients.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Aucun compte client inscrit pour le moment.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Client</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3 text-center">Demandes</th>
                  <th className="px-4 py-3">Inscription</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clients.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-900">{c.name}</p>
                      <p className="text-[11px] text-slate-500">{c.organization || 'Particulier'}</p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      <p>{c.email}</p>
                      <p className="text-[11px] text-slate-500">{c.phone || '—'}</p>
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-center font-bold text-navy-900">
                      {c.requests_count || 0}
                    </td>
                    <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap">
                      {formatDate(c.created_at)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          c.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {c.is_active ? 'Actif' : 'Suspendu'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => resetPassword(c)}
                        title="Réinitialiser le mot de passe"
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-700"
                      >
                        <KeyRound className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleActive(c)}
                        title={c.is_active ? 'Suspendre' : 'Réactiver'}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-900"
                      >
                        {c.is_active ? <Ban className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(c)}
                        title="Supprimer"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Supprimer ce compte client ?"
        description={`Le compte de ${deleteTarget?.name || ''} (${deleteTarget?.email || ''}) sera définitivement supprimé.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
