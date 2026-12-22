import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, GitBranch, MapPinned, PhoneOff } from 'lucide-react';
import type { CityMetric, EnrichedOrder } from '../types';
import {
  computeCityChangeReasons,
  computeHoldBreakdown,
  computeRouteMetrics,
  getSqlQ3LocationMismatches,
} from '../lib/analytics';
import { SortableTable, type ColumnDef } from './SortableTable';

interface CityRouteTabProps {
  filteredOrders: EnrichedOrder[];
  cityMetrics: CityMetric[];
}

export const CityRouteTab: React.FC<CityRouteTabProps> = ({
  filteredOrders,
  cityMetrics,
}) => {
  const cityChangeReasons = useMemo(
    () => computeCityChangeReasons(filteredOrders),
    [filteredOrders]
  );
  const holdBreakdown = useMemo(
    () => computeHoldBreakdown(filteredOrders),
    [filteredOrders]
  );
  const routeMetrics = useMemo(
    () => computeRouteMetrics(filteredOrders).slice(0, 30),
    [filteredOrders]
  );
  const locationMismatches = useMemo(() => getSqlQ3LocationMismatches(), []);

  const filteredMismatchCount = useMemo(
    () => filteredOrders.filter((o) => o.location_mismatch).length,
    [filteredOrders]
  );

  const cityColumns: ColumnDef<CityMetric>[] = [
    {
      key: 'city',
      header: 'Delivery City',
      type: 'string',
      sortValue: (r) => r.city,
      render: (r) => <span className="font-semibold text-slate-900">{r.city}</span>,
    },
    {
      key: 'totalOrders',
      header: 'Orders',
      type: 'number',
      align: 'right',
      sortValue: (r) => r.totalOrders,
      render: (r) => <span className="font-semibold">{r.totalOrders}</span>,
    },
    {
      key: 'delivered',
      header: 'Delivered',
      type: 'number',
      align: 'right',
      sortValue: (r) => r.delivered,
      render: (r) => <span className="text-emerald-700 font-medium">{r.delivered}</span>,
    },
    {
      key: 'returned',
      header: 'Returned',
      type: 'number',
      align: 'right',
      sortValue: (r) => r.returned,
      render: (r) => <span className="text-rose-700 font-medium">{r.returned}</span>,
    },
    {
      key: 'lost',
      header: 'Lost',
      type: 'number',
      align: 'right',
      sortValue: (r) => r.lost,
      render: (r) => <span className="text-violet-700 font-medium">{r.lost}</span>,
    },
    {
      key: 'successRate',
      header: 'Success Rate',
      type: 'number',
      align: 'right',
      sortValue: (r) => r.successRate,
      render: (r) => (
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
            r.successRate >= 70
              ? 'bg-emerald-50 text-emerald-700'
              : r.successRate >= 60
                ? 'bg-amber-50 text-amber-800'
                : 'bg-rose-50 text-rose-700'
          }`}
        >
          {r.successRate.toFixed(1)}%
        </span>
      ),
    },
    {
      key: 'returnRate',
      header: 'Return Rate',
      type: 'number',
      align: 'right',
      sortValue: (r) => r.returnRate,
      render: (r) => `${r.returnRate.toFixed(1)}%`,
    },
    {
      key: 'slaBreachRate',
      header: 'SLA Breach %',
      type: 'number',
      align: 'right',
      sortValue: (r) => r.slaBreachRate,
      render: (r) => (
        <span className={r.slaBreachRate > 42 ? 'font-semibold text-rose-600' : 'text-slate-700'}>
          {r.slaBreachRate.toFixed(1)}% ({r.slaBreached})
        </span>
      ),
    },
    {
      key: 'avgAgingHours',
      header: 'Avg Aging',
      type: 'number',
      align: 'right',
      sortValue: (r) => r.avgAgingHours,
      render: (r) => `${r.avgAgingHours.toFixed(1)}h`,
    },
    {
      key: 'cityChangeCount',
      header: 'City Changes',
      type: 'number',
      align: 'right',
      sortValue: (r) => r.cityChangeCount,
      render: (r) => r.cityChangeCount,
    },
  ];

  const routeColumns: ColumnDef<(typeof routeMetrics)[number]>[] = [
    {
      key: 'route',
      header: 'Corridor (Pickup → Delivery)',
      type: 'string',
      sortValue: (r) => r.route,
      render: (r) => (
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-900">
          {r.pickup_city}
          <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
          {r.delivery_city}
        </span>
      ),
    },
    {
      key: 'route_type',
      header: 'Type',
      type: 'string',
      sortValue: (r) => r.route_type,
      render: (r) => (
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            r.route_type === 'Same-City'
              ? 'bg-sky-50 text-sky-700'
              : 'bg-slate-100 text-slate-700'
          }`}
        >
          {r.route_type}
        </span>
      ),
    },
    {
      key: 'totalOrders',
      header: 'Orders',
      type: 'number',
      align: 'right',
      sortValue: (r) => r.totalOrders,
      render: (r) => <span className="font-semibold">{r.totalOrders}</span>,
    },
    {
      key: 'successRate',
      header: 'Success Rate',
      type: 'number',
      align: 'right',
      sortValue: (r) => r.successRate,
      render: (r) => `${r.successRate.toFixed(1)}%`,
    },
    {
      key: 'slaBreachRate',
      header: 'SLA Breach %',
      type: 'number',
      align: 'right',
      sortValue: (r) => r.slaBreachRate,
      render: (r) => (
        <span className={r.slaBreachRate >= 50 ? 'font-semibold text-rose-600' : ''}>
          {r.slaBreachRate.toFixed(1)}%
        </span>
      ),
    },
    {
      key: 'avgAgingHours',
      header: 'Avg Aging',
      type: 'number',
      align: 'right',
      sortValue: (r) => r.avgAgingHours,
      render: (r) => `${r.avgAgingHours.toFixed(1)}h`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Operational Friction Summary Strip */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <article className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 text-amber-700">
            <GitBranch className="h-4.5 w-4.5" />
            <h3 className="text-xs font-bold uppercase tracking-wide">City Change Holds</h3>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 tabular-nums">
            {holdBreakdown.cityChangeHolds}
            <span className="ml-2 text-xs font-medium text-slate-500">
              ({filteredOrders.length ? ((holdBreakdown.cityChangeHolds / filteredOrders.length) * 100).toFixed(1) : '0.0'}% of filtered)
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Mid-transit reroutes caused primarily by wrong or updated customer addresses
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 text-rose-700">
            <PhoneOff className="h-4.5 w-4.5" />
            <h3 className="text-xs font-bold uppercase tracking-wide">Customer Unreachable Holds</h3>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 tabular-nums">
            {holdBreakdown.unreachableHolds}
            <span className="ml-2 text-xs font-medium text-slate-500">
              ({filteredOrders.length ? ((holdBreakdown.unreachableHolds / filteredOrders.length) * 100).toFixed(1) : '0.0'}% of filtered)
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Orders delayed at final mile because recipient phone could not be reached
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 text-sky-700">
            <MapPinned className="h-4.5 w-4.5" />
            <h3 className="text-xs font-bold uppercase tracking-wide">Location Mismatch Orders</h3>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 tabular-nums">
            {filteredMismatchCount}
            <span className="ml-2 text-xs font-medium text-slate-500">
              ({locationMismatches.length} distinct customers overall)
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Shipments where delivery city differs from customer&apos;s registered address city
          </p>
        </article>
      </div>

      {/* City Scorecard Table */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">City-Wise Operational Scorecard</h2>
            <p className="text-xs text-slate-500">
              Click any column header to sort cities by success rate, return rate, SLA breach, or transit aging
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            {cityMetrics.length} cities in view
          </span>
        </div>

        <SortableTable
          caption="City-wise delivery performance scorecard"
          columns={cityColumns}
          data={cityMetrics}
          rowKey={(r) => r.city}
          defaultSortKey="totalOrders"
          defaultSortDir="descending"
        />
      </section>

      {/* City Change Reasons + Top Route Corridors */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <article className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs xl:col-span-5">
          <h2 className="text-sm font-bold text-slate-900">City Change Root-Cause Breakdown</h2>
          <p className="text-xs text-slate-500">
            Total city-change orders vs SLA breaches &amp; returns by logged reason
          </p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={cityChangeReasons}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis
                  type="category"
                  dataKey="reason"
                  width={150}
                  tick={{ fontSize: 11, fill: '#334155' }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="total" name="Total Events" fill="#0f172a" radius={[0, 4, 4, 0]} />
                <Bar dataKey="breached" name="SLA Breached" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                <Bar dataKey="returned" name="Returned" fill="#f43f5e" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs xl:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Top 30 Pickup → Delivery Route Corridors</h2>
              <p className="text-xs text-slate-500">
                High-volume inter-city and intra-city lanes ranked by shipment volume
              </p>
            </div>
          </div>
          <SortableTable
            caption="Top pickup to delivery route corridors"
            columns={routeColumns}
            data={routeMetrics}
            rowKey={(r) => r.route}
            defaultSortKey="totalOrders"
            defaultSortDir="descending"
            maxHeightClass="max-h-72"
          />
        </article>
      </div>
    </div>
  );
};

