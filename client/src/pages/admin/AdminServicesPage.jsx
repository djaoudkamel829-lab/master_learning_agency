import React, { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Star,
  Eye,
  EyeOff,
  X,
  ExternalLink,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { formatPrice } from '../../lib/format';
import { useSite } from '../../context/SiteContext';
import { useToast } from '../../context/ToastContext';
import ImageUploadField from '../../components/ImageUploadField';
import ConfirmModal from '../../components/ConfirmModal';

const EMPTY_FORM = {
  category_id: '',
  title: '',
  short_description: '',
  full_description: '',
  objectives: [''],
  target_audience: '',
  prerequisites: '',
  modules: [{ title: '', details: '' }],
  duration: '',
  format: 'Présentiel / En ligne',
  level: 'Tous niveaux',
  price: '',
  price_mode: 'quote',
  price_label: '',
  next_session: 'Inscriptions ouvertes',
  image_url: '',
  cta_label: 'Demander ce service',
  is_featured: false,
  is_active: true,
  sort_order: 0,
};

export default function AdminServicesPage() {
  const { settings, refreshSite } = useSite();
  const { notify } = useToast();

  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [sRes, cRes] = await Promise.all([
        api.get('/api/admin/services'),
        api.get('/api/admin/categories'),
      ]);
      setServices(sRes.services || []);
      setCategories(cRes.categories || []);
    } catch {
      notify('Impossible de charger les services.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      category_id: categories[0]?.id || '',
      sort_order: services.length + 1,
    });
    setEditorOpen(true);
  };

  const openEdit = (svc) => {
    setEditingId(svc.id);
    setForm({
      category_id: svc.category_id || '',
      title: svc.title || '',
      short_description: svc.short_description || '',
      full_description: svc.full_description || '',
      objectives: Array.isArray(svc.objectives) && svc.objectives.length ? svc.objectives : [''],
      target_audience: svc.target_audience || '',
      prerequisites: svc.prerequisites || '',
      modules: Array.isArray(svc.modules) && svc.modules.length ? svc.modules : [{ title: '', details: '' }],
      duration: svc.duration || '',
      format: svc.format || '',
      level: svc.level || '',
      price: svc.price ?? '',
      price_mode: svc.price_mode || 'quote',
      price_label: svc.price_label || '',
      next_session: svc.next_session || '',
      image_url: svc.image_url || '',
      cta_label: svc.cta_label || 'Demander ce service',
      is_featured: Boolean(svc.is_featured),
      is_active: Boolean(svc.is_active),
      sort_order: svc.sort_order ?? 0,
    });
    setEditorOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        category_id: form.category_id ? Number(form.category_id) : null,
        price: form.price === '' ? null : Number(form.price),
        sort_order: Number(form.sort_order) || 0,
        objectives: form.objectives.map((o) => o.trim()).filter(Boolean),
        modules: form.modules.filter((m) => m.title.trim()),
      };
      if (editingId) {
        await api.put(`/api/admin/services/${editingId}`, payload);
        notify('Service mis à jour.');
      } else {
        await api.post('/api/admin/services', payload);
        notify('Nouveau service ajouté au catalogue.');
      }
      setEditorOpen(false);
      await loadData();
      refreshSite();
    } catch (err) {
      notify(err.message || 'Erreur lors de la sauvegarde.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleFlag = async (svc, field) => {
    try {
      await api.put(`/api/admin/services/${svc.id}`, { [field]: !svc[field] });
      await loadData();
      refreshSite();
      notify('Mise à jour enregistrée.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/admin/services/${deleteTarget.id}`);
      notify('Service supprimé.');
      setDeleteTarget(null);
      await loadData();
      refreshSite();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const filtered = services.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.title.toLowerCase().includes(q) ||
      (s.category_name || '').toLowerCase().includes(q) ||
      (s.short_description || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-900">
            Services & formations
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Ajoutez, modifiez, illustrez, tarifez ou masquez vos prestations à tout moment.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          Nouveau service
        </button>
      </div>

      <div className="card-surface p-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrer par titre ou catégorie..."
            className="input-field !pl-9"
          />
        </div>
      </div>

      <div className="card-surface overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Chargement...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Aucun service trouvé. Cliquez sur « Nouveau service » pour en créer un.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Prestation</th>
                  <th className="px-4 py-3">Catégorie</th>
                  <th className="px-4 py-3">Tarif</th>
                  <th className="px-4 py-3 text-center">Vues</th>
                  <th className="px-4 py-3 text-center">Demandes</th>
                  <th className="px-4 py-3 text-center">Statut</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((svc) => (
                  <tr key={svc.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                          {svc.image_url ? (
                            <img src={svc.image_url} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-navy-900 text-[10px] font-bold text-white/70">
                              MLA
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-navy-900">{svc.title}</p>
                          <p className="truncate text-xs text-slate-500 max-w-[260px]">
                            {svc.format || 'Format à définir'} · {svc.duration || 'Durée à définir'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-600">
                      {svc.category_name || 'Non classé'}
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-xs font-bold text-navy-900 whitespace-nowrap">
                      {formatPrice(svc, settings)}
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-center text-xs text-slate-600">
                      {svc.views_count || 0}
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-center text-xs font-semibold text-navy-900">
                      {svc.requests_count || 0}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleFlag(svc, 'is_active')}
                          title={svc.is_active ? 'Visible — cliquer pour masquer' : 'Masqué — cliquer pour publier'}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            svc.is_active
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {svc.is_active ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                          {svc.is_active ? 'Actif' : 'Masqué'}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFlag(svc, 'is_featured')}
                          title="Mettre en avant sur l’accueil"
                          className={`rounded-full p-1 transition ${
                            svc.is_featured
                              ? 'bg-amber-50 text-amber-500'
                              : 'text-slate-300 hover:text-amber-400'
                          }`}
                        >
                          <Star className="h-3.5 w-3.5" fill={svc.is_featured ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        {svc.is_active && (
                          <Link
                            to={`/services/${svc.slug}`}
                            target="_blank"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy-900"
                            title="Voir la page publique"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(svc)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-azure-50 hover:text-azure-700"
                          title="Modifier"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(svc)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Supprimer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Editor Modal */}
      {editorOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-950/55 p-3 sm:p-6 backdrop-blur-[2px]">
          <form
            onSubmit={handleSave}
            className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-elevated"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-lg font-extrabold text-navy-900">
                {editingId ? 'Modifier la prestation' : 'Ajouter une nouvelle prestation'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label className="label-text">Titre du service / formation *</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Ex. Formation en optique"
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="label-text">Catégorie</label>
                  <select
                    value={form.category_id}
                    onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Aucune catégorie</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label-text">Texte du bouton d’action</label>
                  <input
                    type="text"
                    value={form.cta_label}
                    onChange={(e) => setForm({ ...form, cta_label: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <ImageUploadField
                label="Photo de couverture du service"
                value={form.image_url}
                onChange={(url) => setForm({ ...form, image_url: url })}
                hint="Si aucune photo n’est importée, un visuel graphique sobre aux couleurs de l’agence est affiché."
              />

              <div>
                <label className="label-text">Description courte (carte catalogue) *</label>
                <textarea
                  rows={2}
                  required
                  value={form.short_description}
                  onChange={(e) => setForm({ ...form, short_description: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="label-text">Description détaillée</label>
                <textarea
                  rows={4}
                  value={form.full_description}
                  onChange={(e) => setForm({ ...form, full_description: e.target.value })}
                  className="input-field"
                />
              </div>

              {/* Pricing */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <h3 className="mb-3 font-display text-sm font-bold text-navy-900">Tarification</h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="label-text">Mode d’affichage</label>
                    <select
                      value={form.price_mode}
                      onChange={(e) => setForm({ ...form, price_mode: e.target.value })}
                      className="input-field"
                    >
                      <option value="quote">Sur devis</option>
                      <option value="fixed">Prix fixe</option>
                      <option value="from">À partir de</option>
                    </select>
                  </div>
                  <div>
                    <label className="label-text">Prix ({settings.currency})</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      placeholder="Ex. 25000"
                      className="input-field tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="label-text">Mention personnalisée</label>
                    <input
                      type="text"
                      value={form.price_label}
                      onChange={(e) => setForm({ ...form, price_label: e.target.value })}
                      placeholder="Ex. Facilités possibles"
                      className="input-field"
                    />
                  </div>
                </div>
              </div>

              {/* Metadata */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="label-text">Durée</label>
                  <input
                    type="text"
                    value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: e.target.value })}
                    placeholder="Ex. 4 semaines"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Format</label>
                  <input
                    type="text"
                    value={form.format}
                    onChange={(e) => setForm({ ...form, format: e.target.value })}
                    placeholder="Présentiel / En ligne"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Niveau</label>
                  <input
                    type="text"
                    value={form.level}
                    onChange={(e) => setForm({ ...form, level: e.target.value })}
                    placeholder="Tous niveaux"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Prochaine session</label>
                  <input
                    type="text"
                    value={form.next_session}
                    onChange={(e) => setForm({ ...form, next_session: e.target.value })}
                    placeholder="Inscriptions ouvertes"
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">Public concerné</label>
                  <input
                    type="text"
                    value={form.target_audience}
                    onChange={(e) => setForm({ ...form, target_audience: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Prérequis</label>
                  <input
                    type="text"
                    value={form.prerequisites}
                    onChange={(e) => setForm({ ...form, prerequisites: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              {/* Objectives */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="label-text !mb-0">Objectifs pédagogiques</label>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, objectives: [...form.objectives, ''] })}
                    className="text-xs font-semibold text-azure-600 hover:underline"
                  >
                    + Ajouter un objectif
                  </button>
                </div>
                <div className="space-y-2">
                  {form.objectives.map((obj, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        type="text"
                        value={obj}
                        onChange={(e) => {
                          const next = [...form.objectives];
                          next[idx] = e.target.value;
                          setForm({ ...form, objectives: next });
                        }}
                        placeholder={`Objectif ${idx + 1}`}
                        className="input-field"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            objectives: form.objectives.length > 1
                              ? form.objectives.filter((_, i) => i !== idx)
                              : [''],
                          })
                        }
                        className="rounded-lg border border-slate-200 px-2.5 text-slate-400 hover:text-rose-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Modules */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="label-text !mb-0">Modules du programme</label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, modules: [...form.modules, { title: '', details: '' }] })
                    }
                    className="text-xs font-semibold text-azure-600 hover:underline"
                  >
                    + Ajouter un module
                  </button>
                </div>
                <div className="space-y-2.5">
                  {form.modules.map((mod, idx) => (
                    <div key={idx} className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50/50 p-3 sm:grid-cols-12">
                      <input
                        type="text"
                        value={mod.title}
                        onChange={(e) => {
                          const next = [...form.modules];
                          next[idx] = { ...next[idx], title: e.target.value };
                          setForm({ ...form, modules: next });
                        }}
                        placeholder="Titre du module"
                        className="input-field sm:col-span-5"
                      />
                      <input
                        type="text"
                        value={mod.details}
                        onChange={(e) => {
                          const next = [...form.modules];
                          next[idx] = { ...next[idx], details: e.target.value };
                          setForm({ ...form, modules: next });
                        }}
                        placeholder="Contenu succinct"
                        className="input-field sm:col-span-6"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            modules: form.modules.length > 1
                              ? form.modules.filter((_, i) => i !== idx)
                              : [{ title: '', details: '' }],
                          })
                        }
                        className="flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 hover:text-rose-600 sm:col-span-1"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 border-t border-slate-100 pt-4">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-navy-900">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-navy-900"
                  />
                  Visible sur le site
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-navy-900">
                  <input
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-accent-500"
                  />
                  Mettre en avant sur l’accueil
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500">Ordre</span>
                  <input
                    type="number"
                    min="0"
                    value={form.sort_order}
                    onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
                    className="input-field !w-20 !py-1.5 tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-4">
              <button type="button" onClick={() => setEditorOpen(false)} className="btn-secondary">
                Annuler
              </button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Enregistrement...' : editingId ? 'Mettre à jour' : 'Créer le service'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Supprimer ce service ?"
        description={`Le service « ${deleteTarget?.title || ''} » sera définitivement supprimé du catalogue.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
