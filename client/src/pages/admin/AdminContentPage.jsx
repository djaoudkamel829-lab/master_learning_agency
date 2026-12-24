import React, { useEffect, useState } from 'react';
import { Save, Plus, Trash2, X } from 'lucide-react';
import { api } from '../../lib/api';
import { useSite } from '../../context/SiteContext';
import { useToast } from '../../context/ToastContext';
import ImageUploadField from '../../components/ImageUploadField';

export default function AdminContentPage() {
  const { refreshSite } = useSite();
  const { notify } = useToast();

  const [tab, setTab] = useState('hero');
  const [content, setContent] = useState(null);
  const [testimonials, setTestimonials] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [saving, setSaving] = useState(false);

  const [newTesti, setNewTesti] = useState({
    author_name: '',
    author_role: '',
    organization: '',
    quote: '',
    service_label: '',
    rating: 5,
  });
  const [newFaq, setNewFaq] = useState({ question: '', answer: '', sort_order: 1 });

  const loadAll = async () => {
    try {
      const [sRes, tRes, fRes] = await Promise.all([
        api.get('/api/admin/settings'),
        api.get('/api/admin/testimonials'),
        api.get('/api/admin/faqs'),
      ]);
      setContent(sRes.content);
      setTestimonials(tRes.testimonials || []);
      setFaqs(fRes.faqs || []);
    } catch {
      notify('Erreur de chargement du contenu.', 'error');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const saveContent = async (e) => {
    e?.preventDefault();
    setSaving(true);
    try {
      await api.put('/api/admin/content', content);
      notify('Contenu du site enregistré.');
      refreshSite();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const addTestimonial = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/admin/testimonials', newTesti);
      setNewTesti({ author_name: '', author_role: '', organization: '', quote: '', service_label: '', rating: 5 });
      notify('Témoignage ajouté.');
      await loadAll();
      refreshSite();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const deleteTestimonial = async (id) => {
    try {
      await api.delete(`/api/admin/testimonials/${id}`);
      notify('Témoignage supprimé.');
      await loadAll();
      refreshSite();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const addFaq = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/admin/faqs', newFaq);
      setNewFaq({ question: '', answer: '', sort_order: faqs.length + 1 });
      notify('Question FAQ ajoutée.');
      await loadAll();
      refreshSite();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const deleteFaq = async (id) => {
    try {
      await api.delete(`/api/admin/faqs/${id}`);
      notify('Question supprimée.');
      await loadAll();
      refreshSite();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  if (!content) return <div className="p-8 text-sm text-slate-500">Chargement...</div>;

  const tabs = [
    { id: 'hero', label: 'Accueil & bannières' },
    { id: 'about', label: 'Page À propos' },
    { id: 'testimonials', label: 'Témoignages' },
    { id: 'faq', label: 'Questions fréquentes' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-900">
          Contenu & FAQ
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Modifiez les textes, images, chiffres clés, témoignages et questions fréquentes du site.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              tab === t.id ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-white hover:text-navy-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'hero' && (
        <form onSubmit={saveContent} className="card-surface space-y-6 p-6 sm:p-8">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="label-text">Sur-titre (badge)</label>
              <input
                type="text"
                value={content.hero_eyebrow || ''}
                onChange={(e) => setContent({ ...content, hero_eyebrow: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Bouton principal</label>
              <input
                type="text"
                value={content.hero_primary_cta || ''}
                onChange={(e) => setContent({ ...content, hero_primary_cta: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="md:col-span-2">
              <label className="label-text">Titre principal (Hero)</label>
              <input
                type="text"
                value={content.hero_title || ''}
                onChange={(e) => setContent({ ...content, hero_title: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="md:col-span-2">
              <label className="label-text">Sous-titre</label>
              <textarea
                rows={3}
                value={content.hero_subtitle || ''}
                onChange={(e) => setContent({ ...content, hero_subtitle: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <ImageUploadField
            label="Photo principale d’accueil (optionnelle)"
            value={content.hero_image || ''}
            onChange={(url) => setContent({ ...content, hero_image: url })}
          />

          <div className="border-t border-slate-100 pt-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-navy-900">Chiffres clés (bandeau d’accueil)</h3>
              <button
                type="button"
                onClick={() =>
                  setContent({
                    ...content,
                    metrics: [...(content.metrics || []), { value: '', label: '' }],
                  })
                }
                className="text-xs font-semibold text-azure-600 hover:underline"
              >
                + Ajouter un chiffre
              </button>
            </div>
            <div className="space-y-2">
              {(content.metrics || []).map((m, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    value={m.value}
                    onChange={(e) => {
                      const next = [...content.metrics];
                      next[idx] = { ...next[idx], value: e.target.value };
                      setContent({ ...content, metrics: next });
                    }}
                    placeholder="Valeur (ex. 250+)"
                    className="input-field !w-40"
                  />
                  <input
                    type="text"
                    value={m.label}
                    onChange={(e) => {
                      const next = [...content.metrics];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setContent({ ...content, metrics: next });
                    }}
                    placeholder="Libellé"
                    className="input-field flex-1"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setContent({
                        ...content,
                        metrics: content.metrics.filter((_, i) => i !== idx),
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

          <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 md:grid-cols-2">
            <div>
              <label className="label-text">Titre bandeau final (CTA)</label>
              <input
                type="text"
                value={content.cta_title || ''}
                onChange={(e) => setContent({ ...content, cta_title: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Bouton final</label>
              <input
                type="text"
                value={content.cta_button || ''}
                onChange={(e) => setContent({ ...content, cta_button: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="md:col-span-2">
              <label className="label-text">Texte bandeau final</label>
              <textarea
                rows={2}
                value={content.cta_subtitle || ''}
                onChange={(e) => setContent({ ...content, cta_subtitle: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary">
              <Save className="h-4 w-4" />
              {saving ? 'Enregistrement...' : 'Enregistrer les changements'}
            </button>
          </div>
        </form>
      )}

      {tab === 'about' && (
        <form onSubmit={saveContent} className="card-surface space-y-5 p-6 sm:p-8">
          <div>
            <label className="label-text">Titre de la page</label>
            <input
              type="text"
              value={content.about_title || ''}
              onChange={(e) => setContent({ ...content, about_title: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Introduction</label>
            <textarea
              rows={3}
              value={content.about_lead || ''}
              onChange={(e) => setContent({ ...content, about_lead: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Présentation détaillée</label>
            <textarea
              rows={4}
              value={content.about_body || ''}
              onChange={(e) => setContent({ ...content, about_body: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="label-text">Mission</label>
              <textarea
                rows={3}
                value={content.about_mission || ''}
                onChange={(e) => setContent({ ...content, about_mission: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Vision</label>
              <textarea
                rows={3}
                value={content.about_vision || ''}
                onChange={(e) => setContent({ ...content, about_vision: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <ImageUploadField
            label="Photo de présentation (optionnelle)"
            value={content.about_image || ''}
            onChange={(url) => setContent({ ...content, about_image: url })}
          />
          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary">
              <Save className="h-4 w-4" />
              {saving ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      )}

      {tab === 'testimonials' && (
        <div className="space-y-6">
          <form onSubmit={addTestimonial} className="card-surface space-y-4 p-6">
            <h2 className="font-display text-base font-bold text-navy-900">
              Ajouter un témoignage client
            </h2>
            <p className="text-xs text-slate-500">
              La section Témoignages s’affiche automatiquement sur l’accueil dès qu’un témoignage est ajouté.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <input
                type="text"
                required
                placeholder="Nom complet *"
                value={newTesti.author_name}
                onChange={(e) => setNewTesti({ ...newTesti, author_name: e.target.value })}
                className="input-field"
              />
              <input
                type="text"
                placeholder="Fonction / rôle"
                value={newTesti.author_role}
                onChange={(e) => setNewTesti({ ...newTesti, author_role: e.target.value })}
                className="input-field"
              />
              <input
                type="text"
                placeholder="Entreprise / ville"
                value={newTesti.organization}
                onChange={(e) => setNewTesti({ ...newTesti, organization: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <input
                type="text"
                placeholder="Formation suivie (ex. Optique)"
                value={newTesti.service_label}
                onChange={(e) => setNewTesti({ ...newTesti, service_label: e.target.value })}
                className="input-field sm:col-span-2"
              />
              <select
                value={newTesti.rating}
                onChange={(e) => setNewTesti({ ...newTesti, rating: Number(e.target.value) })}
                className="input-field"
              >
                <option value={5}>5 / 5</option>
                <option value={4}>4 / 5</option>
                <option value={3}>3 / 5</option>
              </select>
            </div>
            <textarea
              required
              rows={3}
              placeholder="Texte du témoignage *"
              value={newTesti.quote}
              onChange={(e) => setNewTesti({ ...newTesti, quote: e.target.value })}
              className="input-field"
            />
            <button type="submit" className="btn-primary">
              <Plus className="h-4 w-4" />
              Ajouter ce témoignage
            </button>
          </form>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {testimonials.map((t) => (
              <div key={t.id} className="card-surface flex flex-col justify-between p-5">
                <p className="text-sm text-slate-700">“{t.quote}”</p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <div>
                    <p className="text-xs font-bold text-navy-900">{t.author_name}</p>
                    <p className="text-[11px] text-slate-500">{[t.author_role, t.organization].filter(Boolean).join(' · ')}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteTestimonial(t.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'faq' && (
        <div className="space-y-6">
          <form onSubmit={addFaq} className="card-surface space-y-4 p-6">
            <h2 className="font-display text-base font-bold text-navy-900">
              Ajouter une question fréquente
            </h2>
            <input
              type="text"
              required
              placeholder="Question *"
              value={newFaq.question}
              onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })}
              className="input-field"
            />
            <textarea
              required
              rows={3}
              placeholder="Réponse *"
              value={newFaq.answer}
              onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })}
              className="input-field"
            />
            <button type="submit" className="btn-primary">
              <Plus className="h-4 w-4" />
              Ajouter la question
            </button>
          </form>

          <div className="space-y-3">
            {faqs.map((f) => (
              <div key={f.id} className="card-surface flex items-start justify-between gap-4 p-5">
                <div>
                  <h3 className="font-display text-sm font-bold text-navy-900">{f.question}</h3>
                  <p className="mt-1 text-sm text-slate-600">{f.answer}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteFaq(f.id)}
                  className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
