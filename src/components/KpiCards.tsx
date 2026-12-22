import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Package,
  PackageX,
  RotateCcw,
} from 'lucide-react';
import type { KpiSummary } from '../types';

interface KpiCardsProps {
  kpis: KpiSummary;
}

export const KpiCards: React.FC<KpiCardsProps> = ({ kpis }) => {
  const cards = [
    {
      label: 'Total Orders',
      value: kpis.totalOrders.toLocaleString(),
      subtext: `${kpis.sameCityOrders} same-city · ${kpis.interCityOrders} inter-city`,
      badge: `${kpis.distinctDeliveryDays} active days`,
      badgeClass: 'bg-slate-100 text-slate-700',
      icon: Package,
      iconBg: 'bg-slate-900 text-amber-400',
      accentBorder: 'border-t-slate-900',
    },
    {
      label: 'Delivery Success Rate',
      value: `${kpis.deliverySuccessRate.toFixed(2)}%`,
      subtext: `${kpis.deliveredOrders.toLocaleString()} orders successfully delivered`,
      badge: 'Core KPI',
      badgeClass: 'bg-emerald-50 text-emerald-700',
      icon: CheckCircle2,
      iconBg: 'bg-emerald-100 text-emerald-700',
      accentBorder: 'border-t-emerald-500',
    },
    {
      label: 'Return Rate',
      value: `${kpis.returnRate.toFixed(2)}%`,
      subtext: `${kpis.returnedOrders.toLocaleString()} returned · Avg daily ratio ${kpis.avgDailyReturnRatio.toFixed(2)}%`,
      badge: 'Target < 15%',
      badgeClass: kpis.returnRate > 20 ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700',
      icon: RotateCcw,
      iconBg: 'bg-rose-100 text-rose-700',
      accentBorder: 'border-t-rose-500',
    },
    {
      label: 'SLA-Breached Orders',
      value: kpis.slaBreachedOrders.toLocaleString(),
      subtext: `${kpis.slaBreachRate.toFixed(2)}% breached · ${kpis.slaMetOrders} within SLA`,
      badge: '24h / 48h Rule',
      badgeClass: kpis.slaBreachRate > 30 ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-700',
      icon: AlertTriangle,
      iconBg: 'bg-amber-100 text-amber-700',
      accentBorder: 'border-t-amber-500',
    },
    {
      label: 'Lost Orders',
      value: kpis.lostOrders.toLocaleString(),
      subtext: `${kpis.lostRate.toFixed(2)}% of total filtered volume`,
      badge: 'Loss Control',
      badgeClass: 'bg-violet-50 text-violet-700',
      icon: PackageX,
      iconBg: 'bg-violet-100 text-violet-700',
      accentBorder: 'border-t-violet-500',
    },
    {
      label: 'Avg Order Aging',
      value: `${kpis.avgAgingHours.toFixed(1)}h`,
      subtext: `${kpis.cityChangeOrders} city-change orders (${kpis.cityChangeOrders ? ((kpis.cityChangeBreached / kpis.cityChangeOrders) * 100).toFixed(1) : '0.0'}% breached)`,
      badge: 'Pickup → Final',
      badgeClass: 'bg-sky-50 text-sky-700',
      icon: Clock,
      iconBg: 'bg-sky-100 text-sky-700',
      accentBorder: 'border-t-sky-500',
    },
  ];

  return (
    <section aria-label="Key performance indicators" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <article
            key={card.label}
            className={`flex flex-col justify-between rounded-2xl border border-slate-200/90 border-t-4 ${card.accentBorder} bg-white p-4 shadow-xs transition-shadow hover:shadow-sm`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${card.iconBg}`}>
                <Icon className="h-4.5 w-4.5" />
              </div>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${card.badgeClass}`}>
                {card.badge}
              </span>
            </div>

            <div className="mt-3">
              <p className="text-xs font-medium text-slate-500">{card.label}</p>
              <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                {card.value}
              </p>
            </div>

            <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] leading-snug text-slate-500">
              {card.subtext}
            </p>
          </article>
        );
      })}
    </section>
  );
};

