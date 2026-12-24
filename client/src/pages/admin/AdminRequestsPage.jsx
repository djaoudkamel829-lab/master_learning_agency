import React, { useEffect, useState } from 'react';
import { Search, Download, Trash2, X, Mail, Phone, Building2 } from 'lucide-react';
import { api } from '../../lib/api';
import {
  formatDateTime,
  formatMoney,
  REQUEST_STATUS_MAP,
  REQUEST_STATUS_OPTIONS,
} from '../../lib/format';
import { useSite } from '../../context/SiteContext';
import { useToast } from '../../context/ToastContext';
import ConfirmModal from '../../components/ConfirmModal';

export default function AdminRequestsPage() {
  const { settings } = useSite();
  const { notify } = useToast();

  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState(null);
  const [editForm, setEditForm] = useState({
    status: 'new',
    quoted_price: '',
    admin_notes: '',
    client_response: '',
  });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (search.trim()) params.set('q', search.trim());
      const res = await api.get(`/api/admin/requests?${params.toString()}`);
      setRequests(res.requests || []);
    } catch {
      notify('Erreur lors du chargement des demandes.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(load, 160);
    return () => clearTimeout(t);
  }, [statusFilter, search]);

  const openDetail = (r) => {
    setSelected(r);
    setEditForm({
      status: r.status,
      quoted_price: r.quoted_price ?? '',
      admin_notes: r.admin_notes || '',
      client_response: r.client_response || '',
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await api.put(`/api/admin/requests/${selected.id}`, {
        status: editForm.status,
        quoted_price: editForm.quoted_price === '' ? null : Number(editForm.quoted_price),
        admin_notes: editForm.admin_notes,
        client_response: editForm.client_response,
      });
      notify('Demande mise à jour.');
      setSelected(null);
      load();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/api/admin/requests/${deleteTarget.id}`);
      notify('Demande supprimée.');
      setDeleteTarget(null);
      if (selected?.id === deleteTarget.id) setSelected(null);
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-900">
            Demandes clients
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Traitez les demandes reçues, envoyez vos devis et répondez aux clients.
          </p>
        </div>
        <a
          href="/api/admin/requests/export"
          className="btn-secondary"
          download
        >
          <Download className="h-4 w-4" />
          Exporter CSV
        </a>
      </div>

      <div className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par référence, nom, e-mail ou service..."
            className="input-field !pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field !w-auto min-w-[190px]"
        >
          <option value="all">Tous les statuts</option>
          {REQUEST_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      <div className="card-surface overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Chargement...</div>
        ) : requests.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Aucune demande trouvée.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Réf.</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Service demandé</th>
                  <th className="px-4 py-3">Montant</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((r) => {
                  const badge = REQUEST_STATUS_MAP[r.status] || REQUEST_STATUS_MAP.new;
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="tabular-nums px-5 py-3.5 font-bold text-slate-700">{r.reference}</td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-navy-900">{r.full_name}</p>
                        <p className="text-[11px] text-slate-500">{r.email}</p>
                      </td>
                      <td className="max-w-[230px] truncate px-4 py-3.5 text-slate-700">
                        {r.service_title}
                      </td>
                      <td className="tabular-nums px-4 py-3.5 font-semibold text-navy-900 whitespace-nowrap">
                        {r.quoted_price !== null && r.quoted_price !== undefined
                          ? formatMoney(r.quoted_price, settings.currency)
                          : '—'}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap">
                        {formatDateTime(r.created_at)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openDetail(r)}
                          className="btn-secondary !px-3 !py-1.5 !text-xs mr-1.5"
                        >
                          Traiter
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(r)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 align-middle"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Request Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-950/55 p-4 backdrop-blur-[2px]">
          <form
            onSubmit={handleSave}
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-elevated"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <span className="tabular-nums text-[11px] font-bold text-azure-600">
                  {selected.reference}
                </span>
                <h2 className="font-display text-lg font-bold text-navy-900">
                  {selected.service_title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs sm:grid-cols-2">
                <p className="font-bold text-navy-900 sm:col-span-2">{selected.full_name}</p>
                <p className="flex items-center gap-2 text-slate-600">
                  <Mail className="h-3.5 w-3.5 text-azure-600" />
                  {selected.email}
                </p>
                <p className="flex items-center gap-2 text-slate-600">
                  <Phone className="h-3.5 w-3.5 text-azure-600" />
                  {selected.phone || '—'}
                </p>
                {selected.organization && (
                  <p className="flex items-center gap-2 text-slate-600 sm:col-span-2">
                    <Building2 className="h-3.5 w-3.5 text-azure-600" />
                    {selected.organization}
                  </p>
                )}
                <p className="text-slate-600">
                  Format : <strong>{selected.preferred_format || '—'}</strong>
                </p>
                <p className="text-slate-600">
                  Participants : <strong className="tabular-nums">{selected.participants || 1}</strong>
                </p>
                {selected.message && (
                  <p className="mt-1 rounded-lg border border-slate-200 bg-white p-3 text-slate-700 sm:col-span-2">
                    {selected.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">Statut du dossier</label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    className="input-field"
                  >
                    {REQUEST_STATUS_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label-text">Devis / montant convenu ({settings.currency})</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={editForm.quoted_price}
                    onChange={(e) => setEditForm({ ...editForm, quoted_price: e.target.value })}
                    placeholder="Optionnel"
                    className="input-field tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="label-text">Réponse visible par le client</label>
                <textarea
                  rows={3}
                  value={editForm.client_response}
                  onChange={(e) => setEditForm({ ...editForm, client_response: e.target.value })}
                  placeholder="Ce message apparaît dans l’espace client du demandeur..."
                  className="input-field"
                />
              </div>

              <div>
                <label className="label-text">Notes internes (privées)</label>
                <textarea
                  rows={2}
                  value={editForm.admin_notes}
                  onChange={(e) => setEditForm({ ...editForm, admin_notes: e.target.value })}
                  placeholder="Visible uniquement par l’administration..."
                  className="input-field"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-4">
              <button type="button" onClick={() => setSelected(null)} className="btn-secondary">
                Fermer
              </button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Enregistrement...' : 'Enregistrer la mise à jour'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Supprimer cette demande ?"
        description={`La demande ${deleteTarget?.reference || ''} sera définitivement supprimée.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
