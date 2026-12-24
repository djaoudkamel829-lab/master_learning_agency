import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Layers,
  Users,
  Calendar,
  BookOpen,
  ShieldCheck,
  Send,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatPrice } from '../lib/format';
import { useSite } from '../context/SiteContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ServiceVisual from '../components/ServiceVisual';
import ServiceCard from '../components/ServiceCard';

export default function ServiceDetailPage() {
  const { slug } = useParams();
  const { settings } = useSite();
  const { user } = useAuth();
  const { notify } = useToast();

  const [service, setService] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    organization: '',
    preferred_format: '',
    participants: 1,
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState(null);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        full_name: prev.full_name || user.name || '',
        email: prev.email || user.email || '',
        phone: prev.phone || user.phone || '',
        organization: prev.organization || user.organization || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    setSubmittedRef(null);

    api
      .get(`/api/public/services/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (cancelled) return;
        setService(res.service);
        setRelated(res.related || []);
        setForm((prev) => ({
          ...prev,
          preferred_format: res.service?.format || '',
        }));
        api.post('/api/public/track', {
          path: `/services/${slug}`,
          service_id: res.service.id,
        }).catch(() => {});
      })
      .catch(() => {
        if (!cancelled) setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!service) return;
    setSubmitting(true);
    try {
      const res = await api.post('/api/public/requests', {
        service_id: service.id,
        service_title: service.title,
        ...form,
        participants: Number(form.participants) || 1,
      });
      setSubmittedRef(res.request?.reference || 'OK');
      notify('Votre demande a bien été envoyée.');
      setForm((prev) => ({ ...prev, message: '', participants: 1 }));
    } catch (err) {
      notify(err.message || 'Impossible d’envoyer votre demande.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="h-96 animate-pulse rounded-2xl bg-slate-100" />
      </div>
    );
  }

  if (notFound || !service) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-navy-900">Prestation introuvable</h1>
        <p className="mt-2 text-sm text-slate-600">
          Cette prestation n’est plus disponible ou a été déplacée.
        </p>
        <Link to="/services" className="btn-primary mt-6">
          Retour au catalogue
        </Link>
      </div>
    );
  }

  const priceText = formatPrice(service, settings);

  return (
    <div className="bg-[#F5F7FA] pb-20">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-navy-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour aux prestations
          </Link>

          <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-azure-50 px-2.5 py-1 text-xs font-semibold text-azure-700">
                  {service.category_name || 'Prestation'}
                </span>
                {service.level && (
                  <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
                    {service.level}
                  </span>
                )}
              </div>

              <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
                {service.title}
              </h1>

              <p className="mt-4 text-base leading-relaxed text-slate-600">
                {service.short_description}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <Clock className="h-3.5 w-3.5 text-azure-600" />
                    Durée
                  </div>
                  <p className="mt-1 text-xs font-bold text-navy-900">{service.duration || 'À définir'}</p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <Layers className="h-3.5 w-3.5 text-azure-600" />
                    Format
                  </div>
                  <p className="mt-1 text-xs font-bold text-navy-900">{service.format || 'Sur mesure'}</p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <Calendar className="h-3.5 w-3.5 text-azure-600" />
                    Session
                  </div>
                  <p className="mt-1 text-xs font-bold text-navy-900">{service.next_session || 'Ouverte'}</p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-navy-900 p-3 text-white">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-300">
                    Tarif
                  </div>
                  <p className="tabular-nums mt-1 text-xs font-bold">{priceText}</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-slate-200 shadow-card">
                <ServiceVisual service={service} className="aspect-[16/10]" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Details */}
          <div className="space-y-6 lg:col-span-7">
            <div className="card-surface p-6 sm:p-8">
              <h2 className="font-display text-xl font-bold text-navy-900">Présentation</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {service.full_description || service.short_description}
              </p>

              {(service.target_audience || service.prerequisites) && (
                <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2">
                  {service.target_audience && (
                    <div>
                      <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-navy-900">
                        <Users className="h-3.5 w-3.5 text-azure-600" />
                        Public concerné
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-600">{service.target_audience}</p>
                    </div>
                  )}
                  {service.prerequisites && (
                    <div>
                      <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-navy-900">
                        <BookOpen className="h-3.5 w-3.5 text-azure-600" />
                        Prérequis
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-600">{service.prerequisites}</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {Array.isArray(service.objectives) && service.objectives.length > 0 && (
              <div className="card-surface p-6 sm:p-8">
                <h2 className="font-display text-xl font-bold text-navy-900">Objectifs pédagogiques</h2>
                <ul className="mt-4 space-y-3">
                  {service.objectives.map((obj, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-sm text-slate-700">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-azure-600" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {Array.isArray(service.modules) && service.modules.length > 0 && (
              <div className="card-surface p-6 sm:p-8">
                <h2 className="font-display text-xl font-bold text-navy-900">Programme indicatif</h2>
                <div className="mt-5 divide-y divide-slate-100">
                  {service.modules.map((mod, idx) => (
                    <div key={idx} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                      <span className="tabular-nums flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-navy-900 text-xs font-bold text-white">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-navy-900">{mod.title}</h3>
                        {mod.details && (
                          <p className="mt-1 text-sm leading-relaxed text-slate-600">{mod.details}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Direct request form */}
          <div className="lg:col-span-5">
            <div className="card-surface sticky top-24 p-6 sm:p-7">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-navy-900">
                    {service.cta_label || 'Demander ce service'}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Réponse rapide par notre équipe
                  </p>
                </div>
                <span className="tabular-nums rounded-lg bg-azure-50 px-2.5 py-1 text-xs font-bold text-azure-700">
                  {priceText}
                </span>
              </div>

              {submittedRef ? (
                <div className="py-8 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-navy-900">
                    Demande enregistrée
                  </h3>
                  <p className="mt-2 text-sm text-slate-600">
                    Référence : <strong className="tabular-nums text-navy-900">{submittedRef}</strong>
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">
                    Notre équipe va étudier votre demande et revenir vers vous avec les détails.
                  </p>
                  <div className="mt-6 flex flex-col gap-2">
                    {user ? (
                      <Link to="/espace-client" className="btn-primary w-full">
                        Suivre dans mon espace client
                      </Link>
                    ) : (
                      <Link to="/inscription" className="btn-primary w-full">
                        Créer un compte pour suivre ma demande
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => setSubmittedRef(null)}
                      className="btn-secondary w-full"
                    >
                      Envoyer une autre demande
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                  <div>
                    <label className="label-text">Nom complet *</label>
                    <input
                      type="text"
                      required
                      value={form.full_name}
                      onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                      placeholder="Ex. Nadia Benali"
                      className="input-field"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label-text">E-mail *</label>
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
                      <label className="label-text">Téléphone *</label>
                      <input
                        type="tel"
                        required
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="0550 00 00 00"
                        className="input-field"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label-text">Format souhaité</label>
                      <select
                        value={form.preferred_format}
                        onChange={(e) => setForm({ ...form, preferred_format: e.target.value })}
                        className="input-field"
                      >
                        <option value="Présentiel">Présentiel</option>
                        <option value="En ligne">En ligne</option>
                        <option value="Hybride">Hybride</option>
                        <option value="À convenir">À convenir</option>
                      </select>
                    </div>
                    <div>
                      <label className="label-text">Participants</label>
                      <input
                        type="number"
                        min="1"
                        max="500"
                        value={form.participants}
                        onChange={(e) => setForm({ ...form, participants: e.target.value })}
                        className="input-field tabular-nums"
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

                  <div>
                    <label className="label-text">Précisions sur votre besoin</label>
                    <textarea
                      rows={3}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="Dates souhaitées, objectifs ou questions..."
                      className="input-field resize-none"
                    />
                  </div>

                  <button type="submit" disabled={submitting} className="btn-accent w-full !py-3">
                    <Send className="h-4 w-4" />
                    {submitting ? 'Envoi en cours...' : 'Envoyer la demande'}
                  </button>

                  <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                    <ShieldCheck className="h-3.5 w-3.5 text-azure-600" />
                    Vos coordonnées restent strictement confidentielles.
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Related services */}
        {related.length > 0 && (
          <div className="mt-16 border-t border-slate-200 pt-12">
            <h2 className="font-display text-2xl font-bold text-navy-900">
              Autres prestations susceptibles de vous intéresser
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {related.map((svc) => (
                <ServiceCard key={svc.id} service={svc} settings={settings} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
