import React from 'react';

export function MonthlyTrendChart({ data = [] }) {
  const maxVal = Math.max(
    ...data.map((d) => Math.max(d.demandes || 0, d.confirmees || 0)),
    4
  );

  return (
    <div className="flex h-56 flex-col justify-end">
      <div className="flex h-44 items-end gap-3 border-b border-slate-200 px-2 pb-1">
        {data.map((item) => {
          const reqH = Math.round(((item.demandes || 0) / maxVal) * 100);
          const confH = Math.round(((item.confirmees || 0) / maxVal) * 100);
          return (
            <div key={item.month} className="group flex flex-1 flex-col items-center gap-1">
              <div className="flex h-36 w-full max-w-[44px] items-end justify-center gap-1.5">
                <div
                  className="relative w-1/2 rounded-t-md bg-navy-900 transition-all duration-300 group-hover:bg-azure-600"
                  style={{ height: `${Math.max(reqH, item.demandes > 0 ? 8 : 2)}%` }}
                  title={`${item.demandes} demande(s)`}
                />
                <div
                  className="relative w-1/2 rounded-t-md bg-accent-500 transition-all duration-300 group-hover:bg-accent-600"
                  style={{ height: `${Math.max(confH, item.confirmees > 0 ? 8 : 2)}%` }}
                  title={`${item.confirmees} confirmée(s)`}
                />
              </div>
              <span className="mt-1 text-[11px] font-medium text-slate-500">{item.month}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-end gap-5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-navy-900" />
          Demandes reçues
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-accent-500" />
          Confirmées / terminées
        </span>
      </div>
    </div>
  );
}

const STATUS_COLORS = {
  new: '#0A7EA4',
  in_review: '#D97706',
  quoted: '#475569',
  confirmed: '#059669',
  completed: '#0B1E36',
  cancelled: '#E11D48',
};

export function StatusBreakdownChart({ data = [] }) {
  const total = data.reduce((sum, item) => sum + (item.count || 0), 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#EEF2F6"
            strokeWidth="16"
          />
          {total > 0 &&
            data
              .filter((d) => d.count > 0)
              .map((item) => {
                const pct = item.count / total;
                const dash = pct * circumference;
                const offset = -cumulative * circumference;
                cumulative += pct;
                return (
                  <circle
                    key={item.status}
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke={STATUS_COLORS[item.status] || '#64748B'}
                    strokeWidth="16"
                    strokeDasharray={`${dash} ${circumference}`}
                    strokeDashoffset={offset}
                  />
                );
              })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="tabular-nums font-display text-2xl font-bold text-navy-900">
            {total}
          </span>
          <span className="text-[11px] font-medium text-slate-500">Demandes</span>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2">
        {data.map((item) => {
          const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
          return (
            <div key={item.status} className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-slate-700">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: STATUS_COLORS[item.status] || '#64748B' }}
                />
                <span>{item.label}</span>
              </div>
              <div className="tabular-nums flex items-center gap-2 font-semibold text-navy-900">
                <span>{item.count}</span>
                <span className="w-9 text-right text-[11px] font-normal text-slate-400">
                  {pct}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HorizontalBars({ items = [], valueKey = 'views_count', labelKey = 'title', unit = '' }) {
  const max = Math.max(...items.map((i) => Number(i[valueKey] || 0)), 1);

  if (!items.length) {
    return <p className="py-6 text-center text-sm text-slate-500">Aucune donnée disponible pour le moment.</p>;
  }

  return (
    <div className="space-y-3.5">
      {items.map((item, idx) => {
        const val = Number(item[valueKey] || 0);
        const pct = Math.round((val / max) * 100);
        return (
          <div key={`${item[labelKey]}-${idx}`} className="space-y-1.5">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="truncate font-medium text-navy-900">{item[labelKey]}</span>
              <span className="tabular-nums shrink-0 font-semibold text-slate-600">
                {val}{unit}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-azure-600 transition-all duration-500"
                style={{ width: `${val > 0 ? Math.max(pct, 4) : 0}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
