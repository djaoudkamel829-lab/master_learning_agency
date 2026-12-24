import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Target, Compass, CheckCircle2 } from 'lucide-react';
import { useSite } from '../context/SiteContext';

export default function AboutPage() {
  const { settings, content } = useSite();
  const values = Array.isArray(content.about_values) ? content.about_values : [];

  return (
    <div className="bg-white">
      <section className="border-b border-slate-200 bg-[#F5F7FA]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-widest text-azure-600">
                {content.about_eyebrow || 'À propos'}
              </p>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
                {content.about_title || 'Une agence engagée dans la montée en compétences durable'}
              </h1>
              <p className="mt-5 text-base leading-relaxed text-slate-700">
                {content.about_lead}
              </p>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                {content.about_body}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/services" className="btn-primary">
                  Découvrir nos prestations
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/contact" className="btn-secondary">
                  Nous contacter
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
                {content.about_image ? (
                  <img
                    src={content.about_image}
                    alt={settings.agency_name}
                    className="aspect-[4/3] w-full rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex aspect-[4/3] flex-col items-center justify-center rounded-xl bg-slate-50 p-8 text-center">
                    <img
                      src={settings.logo_url || '/images/logo.png'}
                      alt={settings.agency_name}
                      className="h-28 w-28 rounded-full bg-white object-contain p-2 shadow-subtle"
                    />
                    <p className="mt-5 font-display text-lg font-extrabold text-navy-900">
                      {settings.agency_name}
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-500">
                      {settings.tagline}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="card-surface p-7">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-azure-50 text-azure-600">
              <Target className="h-5 w-5" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-navy-900">Notre mission</h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              {content.about_mission}
            </p>
          </div>
          <div className="card-surface p-7">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
              <Compass className="h-5 w-5" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-navy-900">Notre vision</h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              {content.about_vision}
            </p>
          </div>
        </div>

        {values.length > 0 && (
          <div className="mt-16">
            <h2 className="font-display text-2xl font-extrabold text-navy-900">Nos engagements</h2>
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {values.map((v, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-white p-6">
                  <CheckCircle2 className="h-5 w-5 text-azure-600" />
                  <h3 className="mt-3 font-display text-base font-bold text-navy-900">{v.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{v.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
