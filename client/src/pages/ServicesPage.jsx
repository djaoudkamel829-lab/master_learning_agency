import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { api } from '../lib/api';
import { useSite } from '../context/SiteContext';
import ServiceCard from '../components/ServiceCard';

export default function ServicesPage() {
  const { settings, categories } = useSite();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeCategory = searchParams.get('category') || 'all';
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [format, setFormat] = useState('all');
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (activeCategory && activeCategory !== 'all') params.set('category', activeCategory);
        if (query.trim()) params.set('q', query.trim());
        if (format && format !== 'all') params.set('format', format);
        const res = await api.get(`/api/public/services?${params.toString()}`);
        if (!cancelled) setServices(res.services || []);
      } catch {
        if (!cancelled) setServices([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeCategory, query, format]);

  const setCategory = (slug) => {
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') next.delete('category');
    else next.set('category', slug);
    setSearchParams(next);
  };

  return (
    <div className="bg-[#F5F7FA] min-h-[75vh]">
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          <p className="text-xs font-bold uppercase tracking-widest text-azure-600">
            Catalogue
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
            Nos prestations et formations
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Explorez l’ensemble des services proposés par {settings.agency_name}. Cliquez sur une fiche pour consulter le programme détaillé et envoyer votre demande directement.
          </p>

          <div className="mt-8 flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher une formation, un domaine, un mot-clé..."
                className="input-field !pl-10 !pr-9"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy-900"
                  aria-label="Effacer la recherche"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 shrink-0 text-slate-400" />
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="input-field !w-auto min-w-[180px]"
              >
                <option value="all">Tous les formats</option>
                <option value="présentiel">Présentiel</option>
                <option value="en ligne">En ligne</option>
                <option value="hybride">Hybride</option>
              </select>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategory('all')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeCategory === 'all'
                  ? 'bg-navy-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-navy-700'
              }`}
            >
              Tous les pôles
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.slug)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  activeCategory === cat.slug
                    ? 'bg-navy-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-navy-700'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between text-xs font-medium text-slate-500">
          <span className="tabular-nums">
            {loading ? 'Chargement...' : `${services.length} prestation(s) trouvée(s)`}
          </span>
          {(activeCategory !== 'all' || query || format !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFormat('all');
                setCategory('all');
              }}
              className="font-semibold text-azure-600 hover:underline"
            >
              Réinitialiser les filtres
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />
            ))}
          </div>
        ) : services.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
            <p className="font-display text-lg font-bold text-navy-900">
              Aucune prestation ne correspond à votre recherche
            </p>
            <p className="mt-2 text-sm text-slate-600">
              Essayez un autre mot-clé ou réinitialisez les filtres pour afficher l’ensemble du catalogue.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {services.map((svc) => (
              <ServiceCard key={svc.id} service={svc} settings={settings} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
