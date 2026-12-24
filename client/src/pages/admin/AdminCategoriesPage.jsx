import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import { api } from '../../lib/api';
import { useSite } from '../../context/SiteContext';
import { useToast } from '../../context/ToastContext';
import ConfirmModal from '../../components/ConfirmModal';

export default function AdminCategoriesPage() {
  const { refreshSite } = useSite();
  const { notify } = useToast();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', sort_order: 0, is_active: true });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/categories');
      setCategories(res.categories || []);
    } catch {
      notify('Impossible de charger les catégories.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', description: '', sort_order: categories.length + 1, is_active: true });
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({
      name: cat.name,
      description: cat.description || '',
      sort_order: cat.sort_order || 0,
      is_active: Boolean(cat.is_active),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/api/admin/categories/${editing.id}`, form);
        notify('Catégorie mise à jour.');
      } else {
        await api.post('/api/admin/categories', form);
        notify('Catégorie créée.');
      }
      setModalOpen(false);
      await load();
      refreshSite();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/api/admin/categories/${deleteTarget.id}`);
      notify('Catégorie supprimée.');
      setDeleteTarget(null);
      await load();
      refreshSite();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-900">Catégories</h1>
          <p className="mt-1 text-sm text-slate-600">
            Organisez vos prestations par pôles d’activité.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          Nouvelle catégorie
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {loading ? (
          <div className="card-surface p-8 text-sm text-slate-500">Chargement...</div>
        ) : (
          categories.map((cat) => (
            <div key={cat.id} className="card-surface flex flex-col justify-between p-6">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-azure-600">
                      Ordre #{cat.sort_order}
                    </span>
                    <h3 className="mt-0.5 font-display text-lg font-bold text-navy-900">{cat.name}</h3>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      cat.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {cat.is_active ? 'Active' : 'Masquée'}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-600">{cat.description || 'Aucune description'}</p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5">
                <span className="tabular-nums text-xs font-semibold text-slate-500">
                  {cat.service_count || 0} service(s) rattaché(s)
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-azure-50 hover:text-azure-700"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(cat)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-950/55 p-4 backdrop-blur-[2px]">
          <form onSubmit={handleSave} className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-elevated space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-navy-900">
                {editing ? 'Modifier la catégorie' : 'Nouvelle catégorie'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="label-text">Nom *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <label className="label-text">Ordre d’affichage</label>
                <input
                  type="number"
                  min="0"
                  value={form.sort_order}
                  onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
                  className="input-field !w-28 tabular-nums"
                />
              </div>
              <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-navy-900">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300"
                />
                Active sur le site
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                Annuler
              </button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Supprimer cette catégorie ?"
        description={`Les services rattachés à « ${deleteTarget?.name || ''} » resteront dans le catalogue sans catégorie.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
