import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Clock, Layers } from 'lucide-react';
import ServiceVisual from './ServiceVisual';
import { formatPrice } from '../lib/format';

export default function ServiceCard({ service, settings }) {
  const priceText = formatPrice(service, settings);

  return (
    <Link
      to={`/services/${service.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-card"
    >
      <ServiceVisual service={service} className="aspect-[16/10]" />

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
          <span className="truncate text-azure-600 font-semibold">
            {service.category_name || 'Prestation'}
          </span>
          {service.is_featured && (
            <span className="shrink-0 rounded bg-accent-50 px-2 py-0.5 text-[11px] font-semibold text-accent-600">
              Recommandé
            </span>
          )}
        </div>

        <h3 className="font-display text-lg font-bold leading-snug text-navy-900 transition-colors group-hover:text-azure-600">
          {service.title}
        </h3>

        <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600">
          {service.short_description}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-slate-100 pt-3.5 text-xs text-slate-500">
          {service.duration && (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              {service.duration}
            </span>
          )}
          {service.format && (
            <span className="inline-flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-slate-400" />
              {service.format}
            </span>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 pt-1">
          <span className="tabular-nums text-sm font-bold text-navy-900">
            {priceText}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-azure-600 transition-transform group-hover:translate-x-0.5">
            Voir la fiche
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}
