import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Inbox,
  Users,
  Eye,
  TrendingUp,
  MessageSquare,
  ArrowUpRight,
  Plus,
} from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, formatMoney, REQUEST_STATUS_MAP } from '../../lib/format';
import { useSite } from '../../context/SiteContext';
import { MonthlyTrendChart, StatusBreakdownChart, HorizontalBars } from '../../components/Charts';

export default function AdminDashboardPage() {
  const { settings } = useSite();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/api/admin/stats')
      .then((res) => setStats(res.stats))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 animate-pulse rounded bg-slate-200" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-xl bg-white border border-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  if (!stats) {
    return <p className="text-sm text-rose-600">Impossible de charger les statistiques.</p>;
  }

  const kpis = [
    {
      label: 'Vues (30 derniers jours)',
      value: stats.views30Days,
      sub: `${stats.uniqueVisitors30Days} visiteur(s) unique(s)`,
      icon: Eye,
      tone: 'bg-azure-50 text-azure-600',
    },
    {
      label: 'Demandes reçues',
      value: stats.totalRequests,
      sub: `${stats.newRequests} nouvelle(s) à traiter`,
      icon: Inbox,
      tone: 'bg-accent-50 text-accent-600',
    },
    {
      label: 'Services actifs',
      value: `${stats.activeServices} / ${stats.totalServices}`,
      sub: `${stats.totalCategories} catégorie(s)`,
      icon: Briefcase,
      tone: 'bg-slate-100 text-navy-900',
    },
    {
      label: 'Clients inscrits',
      value: stats.totalClients,
      sub: `${stats.unreadMessages} message(s) non lu(s)`,
      icon: Users,
      tone: 'bg-emerald-50 text-emerald-700',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-900">
            Tableau de bord
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Vue d’ensemble de l’activité, des demandes clients et du catalogue.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/admin/demandes" className="btn-secondary">
            <Inbox className="h-4 w-4" />
            Voir les demandes
          </Link>
          <Link to="/admin/services" className="btn-primary">
            <Plus className="h-4 w-4" />
            Ajouter un service
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="card-surface p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-500">{kpi.label}</p>
                  <p className="tabular-nums mt-2 font-display text-3xl font-extrabold text-navy-900">
                    {kpi.value}
                  </p>
                </div>
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${kpi.tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-2.5 text-xs font-medium text-slate-500">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Revenue / Conversion highlight bar */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="card-surface flex items-center justify-between p-5">
          <div>
            <p className="text-xs font-semibold text-slate-500">Chiffre d’affaires confirmé</p>
            <p className="tabular-nums mt-1 font-display text-2xl font-extrabold text-navy-900">
              {formatMoney(stats.estimatedRevenue, settings.currency)}
            </p>
          </div>
          <TrendingUp className="h-6 w-6 text-emerald-600" />
        </div>
        <div className="card-surface flex items-center justify-between p-5">
          <div>
            <p className="text-xs font-semibold text-slate-500">Taux de confirmation</p>
            <p className="tabular-nums mt-1 font-display text-2xl font-extrabold text-navy-900">
              {stats.conversionRate}%
            </p>
          </div>
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-navy-800">
            {stats.confirmedRequests} confirmée(s)
          </span>
        </div>
        <Link to="/admin/messages" className="card-surface flex items-center justify-between p-5 transition hover:border-azure-600/40">
          <div>
            <p className="text-xs font-semibold text-slate-500">Messages de contact</p>
            <p className="tabular-nums mt-1 font-display text-2xl font-extrabold text-navy-900">
              {stats.unreadMessages}{' '}
              <span className="text-sm font-medium text-slate-400">non lu(s)</span>
            </p>
          </div>
          <MessageSquare className="h-6 w-6 text-azure-600" />
        </Link>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="card-surface p-6 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-navy-900">
                Évolution des demandes (6 derniers mois)
              </h2>
              <p className="text-xs text-slate-500">Demandes reçues vs confirmées / terminées</p>
            </div>
          </div>
          <MonthlyTrendChart data={stats.monthlyTrend} />
        </div>

        <div className="card-surface p-6 xl:col-span-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-bold text-navy-900">
              Répartition par statut
            </h2>
            <p className="text-xs text-slate-500">État actuel de l’ensemble des dossiers</p>
          </div>
          <StatusBreakdownChart data={stats.statusBreakdown} />
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="card-surface p-6 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-navy-900">
              Dernières demandes reçues
            </h2>
            <Link
              to="/admin/demandes"
              className="inline-flex items-center gap-1 text-xs font-semibold text-azure-600 hover:underline"
            >
              Tout gérer
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {stats.recentRequests.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
              Aucune demande client reçue pour le moment.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <th className="pb-2.5 pr-3">Réf.</th>
                    <th className="pb-2.5 pr-3">Client</th>
                    <th className="pb-2.5 pr-3">Prestation</th>
                    <th className="pb-2.5 pr-3">Date</th>
                    <th className="pb-2.5 text-right">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stats.recentRequests.map((r) => {
                    const badge = REQUEST_STATUS_MAP[r.status] || REQUEST_STATUS_MAP.new;
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/70">
                        <td className="tabular-nums py-3 pr-3 font-semibold text-slate-600">
                          {r.reference}
                        </td>
                        <td className="py-3 pr-3 font-medium text-navy-900">{r.full_name}</td>
                        <td className="max-w-[200px] truncate py-3 pr-3 text-slate-600">
                          {r.service_title}
                        </td>
                        <td className="py-3 pr-3 text-slate-500 whitespace-nowrap">
                          {formatDate(r.created_at)}
                        </td>
                        <td className="py-3 text-right">
                          <span className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badge.className}`}>
                            {badge.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card-surface p-6 xl:col-span-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-bold text-navy-900">
              Services les plus consultés
            </h2>
            <p className="text-xs text-slate-500">Nombre de consultations enregistrées</p>
          </div>
          <HorizontalBars
            items={stats.topServices}
            valueKey="views_count"
            labelKey="title"
            unit=" vue(s)"
          />
        </div>
      </div>
    </div>
  );
}
