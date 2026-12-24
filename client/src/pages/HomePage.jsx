import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ShieldCheck,
  Layers,
  Award,
  Users,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import ServiceCard from '../components/ServiceCard';

export default function HomePage() {
  const { settings, content, categories, featuredServices, testimonials, faqs } = useSite();
  const [openFaq, setOpenFaq] = useState(0);

  const metrics = Array.isArray(content.metrics) && content.metrics.length
    ? content.metrics
    : [
        { value: '4', label: 'Pôles d’expertise complémentaires' },
        { value: '9+', label: 'Programmes et accompagnements' },
        { value: '100%', label: 'Approche pratique et encadrée' },
        { value: 'Sur mesure', label: 'Présentiel, en ligne ou hybride' },
      ];

  const steps = Array.isArray(content.methodology_steps) ? content.methodology_steps : [];

  return (
    <div className="bg-white">
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-[#F5F8FB] to-white">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-full opacity-[0.4]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #E2E8F0 1px, transparent 1px), linear-gradient(to bottom, #E2E8F0 1px, transparent 1px)',
            backgroundSize: '56px 56px',
            maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.5), transparent 85%)',
          }}
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-navy-800 shadow-subtle">
                <span className="h-2 w-2 rounded-full bg-accent-500" />
                {content.hero_eyebrow || 'Formation · Digital · Entrepreneuriat'}
              </div>

              <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-navy-900 sm:text-5xl lg:text-[52px]">
                {content.hero_title ||
                  'Des formations concrètes et un accompagnement pensé pour vos objectifs professionnels.'}
              </h1>

              <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                {content.hero_subtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link to="/services" className="btn-primary !px-6 !py-3">
                  {content.hero_primary_cta || 'Découvrir nos prestations'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/contact" className="btn-secondary !px-6 !py-3">
                  {content.hero_secondary_cta || 'Demander un accompagnement'}
                </Link>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 text-xs font-medium text-slate-600">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-azure-600" />
                  Demande directe en ligne
                </span>
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-azure-600" />
                  Espace client sécurisé
                </span>
                <span className="inline-flex items-center gap-2">
                  <Award className="h-4 w-4 text-azure-600" />
                  Suivi personnalisé des dossiers
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
                {content.hero_image ? (
                  <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                    <img
                      src={content.hero_image}
                      alt={settings.agency_name || 'MASTER LEARNING AGENCY'}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="relative flex aspect-[4/3] flex-col justify-between bg-gradient-to-br from-navy-950 via-navy-900 to-[#143A59] p-7 text-white">
                    <svg
                      className="absolute inset-0 h-full w-full opacity-[0.14]"
                      viewBox="0 0 400 300"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <path d="M -20 270 Q 160 190 430 45" fill="none" stroke="#0D92BD" strokeWidth="3" />
                      <path d="M 30 300 Q 210 215 430 110" fill="none" stroke="#C94A1E" strokeWidth="2" />
                    </svg>
                    <div className="relative flex items-center justify-between">
                      <img
                        src={settings.logo_url || '/images/logo.png'}
                        alt={settings.agency_name}
                        className="h-14 w-14 rounded-full bg-white object-contain p-1 shadow-md"
                      />
                      <span className="rounded-md border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-200">
                        Catalogue actif
                      </span>
                    </div>

                    <div className="relative space-y-2.5">
                      <p className="font-display text-xl font-bold leading-snug">
                        {settings.agency_name || 'MASTER LEARNING AGENCY'}
                      </p>
                      <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
                        {categories.slice(0, 4).map((cat) => (
                          <div
                            key={cat.id}
                            className="rounded-lg border border-white/15 bg-white/10 px-3 py-2 backdrop-blur-sm"
                          >
                            <span className="block truncate font-semibold text-white">{cat.name}</span>
                            <span className="tabular-nums text-[11px] text-slate-300">
                              {cat.service_count || 0} service(s)
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-3 border-t border-slate-100 bg-white px-5 py-4">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-azure-50 text-azure-600">
                    <Layers className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-navy-900">
                      {content.hero_caption_title || 'Approche orientée terrain'}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                      {content.hero_caption_text}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Metrics strip */}
          <div className="mt-14 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {metrics.map((m, idx) => (
              <div
                key={`${m.label}-${idx}`}
                className="rounded-xl border border-slate-200/80 bg-white px-5 py-4 shadow-subtle"
              >
                <p className="tabular-nums font-display text-2xl font-extrabold text-navy-900 sm:text-3xl">
                  {m.value}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-600">{m.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* POLES / CATEGORIES */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-azure-600">
                {content.poles_eyebrow || 'Nos pôles'}
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-navy-900">
                {content.poles_title || 'Quatre domaines pour répondre aux besoins réels du marché'}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                {content.poles_subtitle}
              </p>
            </div>
            <Link
              to="/services"
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-navy-900 hover:text-azure-600"
            >
              Tout voir
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((cat, idx) => (
              <Link
                key={cat.id}
                to={`/services?category=${encodeURIComponent(cat.slug)}`}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-all hover:-translate-y-0.5 hover:border-azure-600/50 hover:shadow-card"
              >
                <div>
                  <span className="tabular-nums inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-navy-900 transition group-hover:bg-navy-900 group-hover:text-white">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-4 font-display text-lg font-bold text-navy-900 group-hover:text-azure-600">
                    {cat.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {cat.description}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs font-semibold">
                  <span className="tabular-nums text-slate-500">
                    {cat.service_count || 0} prestation(s)
                  </span>
                  <span className="inline-flex items-center gap-1 text-azure-600">
                    Explorer
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FEATURED SERVICES */}
      <section className="border-y border-slate-200/80 bg-[#F5F7FA]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-accent-500">
                {content.featured_eyebrow || 'Catalogue'}
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-navy-900">
                {content.featured_title || 'Nos prestations phares'}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                {content.featured_subtitle}
              </p>
            </div>
            <Link to="/services" className="btn-secondary shrink-0">
              Voir tout le catalogue
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredServices.map((svc) => (
              <ServiceCard key={svc.id} service={svc} settings={settings} />
            ))}
          </div>
        </div>
      </section>

      {/* METHODOLOGY */}
      {steps.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-azure-600">
              {content.methodology_eyebrow || 'Méthode'}
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-navy-900">
              {content.methodology_title || 'Un accompagnement clair, de la demande au résultat'}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              {content.methodology_subtitle}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => (
              <div
                key={`${step.number}-${i}`}
                className="relative rounded-xl border border-slate-200 bg-white p-6"
              >
                <span className="tabular-nums font-display text-3xl font-extrabold text-azure-600/25">
                  {step.number || String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-3 font-display text-base font-bold text-navy-900">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TESTIMONIALS (shown only when added by admin) */}
      {testimonials.length > 0 && (
        <section className="border-t border-slate-200/80 bg-[#F5F7FA]">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-azure-600">
                {content.testimonials_eyebrow || 'Retours'}
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-navy-900">
                {content.testimonials_title || 'Ce que disent nos apprenants et partenaires'}
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {testimonials.slice(0, 6).map((t) => (
                <div key={t.id} className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-subtle">
                  <div>
                    <div className="mb-3 flex items-center gap-1 text-accent-500">
                      {Array.from({ length: Math.min(5, Math.max(1, t.rating || 5)) }).map((_, idx) => (
                        <span key={idx} className="h-2 w-2 rounded-full bg-accent-500" />
                      ))}
                    </div>
                    <p className="text-sm leading-relaxed text-slate-700">“{t.quote}”</p>
                  </div>
                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <p className="text-sm font-bold text-navy-900">{t.author_name}</p>
                    <p className="text-xs text-slate-500">
                      {[t.author_role, t.organization].filter(Boolean).join(' · ')}
                    </p>
                    {t.service_label && (
                      <p className="mt-1 text-[11px] font-semibold text-azure-600">{t.service_label}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQ */}
      {faqs.length > 0 && (
        <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-azure-600">
              Questions fréquentes
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-navy-900">
              Informations pratiques
            </h2>
          </div>

          <div className="mt-10 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.id}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                  >
                    <span className="font-display text-sm font-bold text-navy-900 sm:text-base">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                        isOpen ? 'rotate-180 text-azure-600' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm leading-relaxed text-slate-600">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* FINAL CTA */}
      <section className="bg-navy-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-accent-500">
                {content.cta_eyebrow || 'Passons à l’action'}
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white">
                {content.cta_title || 'Un projet de formation ou d’accompagnement en tête ?'}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                {content.cta_subtitle}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link to="/services" className="btn-accent !px-6 !py-3">
                {content.cta_button || 'Faire une demande'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/inscription"
                className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <Users className="h-4 w-4" />
                Créer un compte client
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
