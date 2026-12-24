export function formatPrice(service, settings = {}) {
  const currency = settings?.currency || 'DZD';
  const showPrices = settings?.show_prices !== false;

  if (!service) return 'Sur devis';
  if (!showPrices) return 'Sur devis';
  if (service.price_label && service.price_label.trim()) return service.price_label;
  if (service.price_mode === 'quote' || service.price === null || service.price === undefined) {
    return 'Sur devis';
  }

  const formatted = new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 0,
  }).format(Number(service.price));

  if (service.price_mode === 'from') {
    return `À partir de ${formatted} ${currency}`;
  }
  return `${formatted} ${currency}`;
}

export function formatMoney(amount, currency = 'DZD') {
  const num = Number(amount || 0);
  return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(num)} ${currency}`;
}

export function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const REQUEST_STATUS_MAP = {
  new: { label: 'Nouvelle', className: 'bg-azure-50 text-azure-700 border-azure-100' },
  in_review: { label: 'En étude', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  quoted: { label: 'Devis envoyé', className: 'bg-slate-100 text-navy-800 border-slate-300' },
  confirmed: { label: 'Confirmée', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  completed: { label: 'Terminée', className: 'bg-navy-900 text-white border-navy-900' },
  cancelled: { label: 'Annulée', className: 'bg-rose-50 text-rose-800 border-rose-200' },
};

export const REQUEST_STATUS_OPTIONS = [
  { value: 'new', label: 'Nouvelle' },
  { value: 'in_review', label: 'En étude' },
  { value: 'quoted', label: 'Devis envoyé' },
  { value: 'confirmed', label: 'Confirmée' },
  { value: 'completed', label: 'Terminée' },
  { value: 'cancelled', label: 'Annulée' },
];
