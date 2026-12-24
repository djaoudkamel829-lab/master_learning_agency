import React from 'react';
import {
  Eye,
  FlaskConical,
  Pill,
  Workflow,
  Code2,
  Film,
  Rocket,
  Briefcase,
  TrendingUp,
  GraduationCap,
} from 'lucide-react';

function pickIcon(service) {
  const key = `${service?.slug || ''} ${service?.title || ''} ${service?.category_slug || ''}`.toLowerCase();
  if (key.includes('optique')) return Eye;
  if (key.includes('labo') || key.includes('analyse')) return FlaskConical;
  if (key.includes('pharm')) return Pill;
  if (key.includes('n8n') || key.includes('automat')) return Workflow;
  if (key.includes('web') || key.includes('site') || key.includes('coding')) return Code2;
  if (key.includes('vid') || key.includes('montage') || key.includes('clod')) return Film;
  if (key.includes('startup') || key.includes('entrepren') || key.includes('label')) return Rocket;
  if (key.includes('market')) return TrendingUp;
  if (key.includes('accompagnement')) return Briefcase;
  return GraduationCap;
}

function pickPalette(categorySlug) {
  switch (categorySlug) {
    case 'sante-sciences':
      return { bg: 'from-[#0B1E36] via-[#133252] to-[#0A7EA4]', accent: '#38BDF8', label: 'Santé & Sciences' };
    case 'digital-automatisation':
      return { bg: 'from-[#091829] via-[#132B4C] to-[#1D4E73]', accent: '#22A8D1', label: 'Digital & Tech' };
    case 'startup-entrepreneuriat':
      return { bg: 'from-[#0B1E36] via-[#1E2E4A] to-[#8C3315]', accent: '#F07A4C', label: 'Entrepreneuriat' };
    case 'accompagnement-marketing':
      return { bg: 'from-[#0F2440] via-[#1C3B63] to-[#2E5382]', accent: '#7DD3FC', label: 'Conseil & Stratégie' };
    default:
      return { bg: 'from-[#0B1E36] via-[#132B4C] to-[#1D3C66]', accent: '#38BDF8', label: 'Prestation' };
  }
}

export default function ServiceVisual({ service, className = 'aspect-[16/10]' }) {
  if (service?.image_url) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={service.image_url}
          alt={service.title || 'Service'}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          loading="lazy"
        />
      </div>
    );
  }

  const Icon = pickIcon(service);
  const palette = pickPalette(service?.category_slug);

  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${palette.bg} ${className}`}>
      {/* Architectural grid lines */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.12]"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
        viewBox="0 0 400 240"
        aria-hidden="true"
      >
        <defs>
          <pattern id={`grid-${service?.id || 'x'}`} width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="white" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="400" height="240" fill={`url(#grid-${service?.id || 'x'})`} />
        <path
          d="M -20 220 Q 170 155 430 40"
          fill="none"
          stroke={palette.accent}
          strokeWidth="2.5"
          opacity="0.7"
        />
        <path
          d="M 40 240 Q 220 180 430 95"
          fill="none"
          stroke="white"
          strokeWidth="1"
          opacity="0.45"
        />
      </svg>

      <div className="relative flex h-full flex-col justify-between p-5 text-white">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center rounded-md border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white/90 backdrop-blur-sm">
            {service?.category_name || palette.label}
          </span>
        </div>

        <div className="flex items-end justify-between gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-white/10 backdrop-blur-sm">
            <Icon className="h-6 w-6 text-white" strokeWidth={1.75} />
          </div>
          <span className="text-[11px] font-medium uppercase tracking-widest text-white/55">
            MLA
          </span>
        </div>
      </div>
    </div>
  );
}
