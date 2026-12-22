import React, { useMemo, useState } from 'react';
import { Award, Search, ShieldAlert, Trophy, Users } from 'lucide-react';
import type { DriverMetric } from '../types';
import { ALL_CITIES, getSqlQ4TopDeliveryMenByCity } from '../lib/analytics';
import { SortableTable, type ColumnDef } from './SortableTable';

interface DeliveryPersonnelTabProps {
  driverMetrics: DriverMetric[];
}

export const DeliveryPersonnelTab: React.FC<DeliveryPersonnelTabProps> = ({
  driverMetrics,
}) => {
  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState('All');
  const [highRiskOnly, setHighRiskOnly] = useState(false);

  const topByCity = useMemo(() => {
    const rows = getSqlQ4TopDeliveryMenByCity();
    const grouped = new Map<string, typeof rows>();
    for (const r of rows) {
      const list = grouped.get(r.delivery_city) ?? [];
      list.push(r);
      grouped.set(r.delivery_city, list);
    }
    return Array.from(grouped.entries());
  }, []);

  const filteredDrivers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return driverMetrics.filter((d) => {
      if (areaFilter !== 'All' && d.working_area !== areaFilter) return false;
      if (highRiskOnly && !d.isHighRisk) return false;
      if (q && !d.name.toLowerCase().includes(q) && !String(d.id).includes(q) && !d.working_area.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [areaFilter, driverMetrics, highRiskOnly, search]);

  const highRiskCount = useMemo(
    () => driverMetrics.filter((d) => d.isHighRisk).length,
    [driverMetrics]
  );

  const columns: ColumnDef<DriverMetric>[] = [
    {
      key: 'id',
      header: 'Driver ID',
      type: 'number',
      sortValue: (d) => d.id,
      render: (d) => <span className="font-mono text-xs font-semibold text-slate-900">#{d.id}</span>,
    },
    {
      key: 'name',
      header: 'Name',
      type: 'string',
      sortValue: (d) => d.name,
      render: (d) => <span className="font-semibold text-slate-900">{d.name}</span>,
    },
    {
      key: 'working_area',
      header: 'Working Area',
      type: 'string',
      sortValue: (d) => d.working_area,
      render: (d) => d.working_area,
    },
    {
      key: 'tenureDays',
      header: 'Tenure (Days)',
      type: 'number',
      align: 'right',
      sortValue: (d) => d.tenureDays,
      render: (d) => (
        <span className={d.tenureDays <= 30 ? 'text-sky-700 font-medium' : 'text-slate-700'}>
          {d.tenureDays}d {d.tenureDays <= 30 && <span className="text-[10px]">(New)</span>}
        </span>
      ),
    },
    {
      key: 'totalOrders',
      header: 'Assigned',
      type: 'number',
      align: 'right',
      sortValue: (d) => d.totalOrders,
      render: (d) => <span className="font-semibold">{d.totalOrders}</span>,
    },
    {
      key: 'delivered',
      header: 'Delivered',
      type: 'number',
      align: 'right',
      sortValue: (d) => d.delivered,
      render: (d) => <span className="font-medium text-emerald-700">{d.delivered}</span>,
    },
    {
      key: 'returned',
      header: 'Returned',
      type: 'number',
      align: 'right',
      sortValue: (d) => d.returned,
      render: (d) => <span className="font-medium text-rose-700">{d.returned}</span>,
    },
    {
      key: 'returnRatio',
      header: 'Return Ratio',
      type: 'number',
      align: 'right',
      sortValue: (d) => d.returnRatio,
      render: (d) => (
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
            d.returnRatio > 40
              ? 'bg-rose-100 text-rose-800'
              : d.returnRatio > 20
                ? 'bg-amber-100 text-amber-800'
                : 'bg-emerald-50 text-emerald-700'
          }`}
        >
          {d.returnRatio.toFixed(2)}%
        </span>
      ),
    },
    {
      key: 'slaBreachRate',
      header: 'SLA Breach %',
      type: 'number',
      align: 'right',
      sortValue: (d) => d.slaBreachRate,
      render: (d) => `${d.slaBreachRate.toFixed(1)}%`,
    },
    {
      key: 'status',
      header: 'Risk Flag',
      type: 'string',
      sortValue: (d) => (d.isHighRisk ? '1_Alert' : '2_Normal'),
      render: (d) =>
        d.isHighRisk ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
            <ShieldAlert className="h-3 w-3" />
            &gt;30d &amp; &gt;20% Ret
          </span>
        ) : (
          <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            Within Policy
          </span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Workforce Roster Table */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Users className="h-4 w-4 text-amber-600" />
              Delivery Personnel Performance Directory
            </h2>
            <p className="text-xs text-slate-500">
              Reflecting active global filters · {highRiskCount} drivers flagged with Tenure &gt; 30 days &amp; Return Ratio &gt; 20%
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, name, area..."
                className="w-48 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-800 focus:border-amber-500 focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              aria-label="Filter by working area"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-amber-500 focus:bg-white focus:outline-none"
            >
              <option value="All">All Working Areas</option>
              {ALL_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setHighRiskOnly((prev) => !prev)}
              aria-pressed={highRiskOnly}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                highRiskOnly
                  ? 'border-rose-300 bg-rose-50 text-rose-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              High-Risk Only ({highRiskCount})
            </button>
          </div>
        </div>

        <SortableTable
          caption="Delivery personnel performance metrics"
          columns={columns}
          data={filteredDrivers}
          rowKey={(d) => d.id}
          defaultSortKey="returnRatio"
          defaultSortDir="descending"
        />
      </section>

      {/* Top 3 Delivery Men by City (All-time canonical leaderboard matching SQL Q4) */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Trophy className="h-4 w-4 text-amber-500" />
              Top 3 Delivery Men by City (Full Dataset Leaderboard · SQL Q4)
            </h2>
            <p className="text-xs text-slate-500">
              Ranked by successfully delivered orders using competition RANK() &le; 3 (ties at 3rd position included: Bogura &amp; Gazipur)
            </p>
          </div>
          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
            12 Cities · 38 Ranked Positions
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {topByCity.map(([city, drivers]) => (
            <div
              key={city}
              className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5"
            >
              <div className="mb-2.5 flex items-center justify-between border-b border-slate-200/70 pb-2">
                <h3 className="text-xs font-bold text-slate-900">{city}</h3>
                {drivers.length > 3 && (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                    Tie at #3
                  </span>
                )}
              </div>
              <ol className="space-y-2">
                {drivers.map((d) => {
                  const badgeStyle =
                    d.city_rank === 1
                      ? 'bg-amber-400 text-slate-950'
                      : d.city_rank === 2
                        ? 'bg-slate-300 text-slate-900'
                        : 'bg-orange-200 text-orange-950';
                  return (
                    <li
                      key={`${city}-${d.delivery_man_id}`}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-xs shadow-2xs"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${badgeStyle}`}
                        >
                          {d.city_rank}
                        </span>
                        <div>
                          <p className="font-semibold text-slate-900">{d.delivery_man_name}</p>
                          <p className="font-mono text-[10px] text-slate-500">ID #{d.delivery_man_id}</p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700 tabular-nums">
                        <Award className="h-3 w-3" />
                        {d.delivered_orders}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

