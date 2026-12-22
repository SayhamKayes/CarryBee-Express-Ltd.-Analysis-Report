import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import {
  AlertCircle,
  Lightbulb,
  MapPin,
  ShieldAlert,
  TrendingUp,
  Users,
} from 'lucide-react';
import type {
  AgingBucket,
  CityMetric,
  DriverMetric,
  EnrichedOrder,
  KpiSummary,
} from '../types';
import { computeTimeSeries } from '../lib/analytics';
import { KpiCards } from './KpiCards';

interface OverviewTabProps {
  filteredOrders: EnrichedOrder[];
  kpis: KpiSummary;
  cityMetrics: CityMetric[];
  driverMetrics: DriverMetric[];
  agingDistribution: AgingBucket[];
  onSelectCity: (city: string) => void;
  selectedCity: string;
}

const STATUS_COLORS = {
  Delivery: '#10b981',
  Return: '#f43f5e',
  Lost: '#8b5cf6',
};

export const OverviewTab: React.FC<OverviewTabProps> = ({
  filteredOrders,
  kpis,
  cityMetrics,
  driverMetrics,
  agingDistribution,
  onSelectCity,
  selectedCity,
}) => {
  const [timeGranularity, setTimeGranularity] = useState<'daily' | 'weekly'>('daily');
  const [driverChartMode, setDriverChartMode] = useState<'scatter' | 'top10'>('scatter');

  const timeSeries = useMemo(
    () => computeTimeSeries(filteredOrders, timeGranularity),
    [filteredOrders, timeGranularity]
  );

  const statusDistribution = useMemo(
    () => [
      { name: 'Delivered', key: 'Delivery', value: kpis.deliveredOrders, pct: kpis.deliverySuccessRate, color: STATUS_COLORS.Delivery },
      { name: 'Returned', key: 'Return', value: kpis.returnedOrders, pct: kpis.returnRate, color: STATUS_COLORS.Return },
      { name: 'Lost', key: 'Lost', value: kpis.lostOrders, pct: kpis.lostRate, color: STATUS_COLORS.Lost },
    ],
    [kpis]
  );

  const slaComparisonData = useMemo(
    () => [
      {
        category: 'Same-City (24h)',
        withinSla: kpis.sameCityOrders - kpis.sameCityBreached,
        breached: kpis.sameCityBreached,
        breachPct: kpis.sameCityOrders
          ? Number(((kpis.sameCityBreached / kpis.sameCityOrders) * 100).toFixed(1))
          : 0,
      },
      {
        category: 'Inter-City (48h)',
        withinSla: kpis.interCityOrders - kpis.interCityBreached,
        breached: kpis.interCityBreached,
        breachPct: kpis.interCityOrders
          ? Number(((kpis.interCityBreached / kpis.interCityOrders) * 100).toFixed(1))
          : 0,
      },
      {
        category: 'City Change Orders',
        withinSla: kpis.cityChangeOrders - kpis.cityChangeBreached,
        breached: kpis.cityChangeBreached,
        breachPct: kpis.cityChangeOrders
          ? Number(((kpis.cityChangeBreached / kpis.cityChangeOrders) * 100).toFixed(1))
          : 0,
      },
      {
        category: 'Standard (No Change)',
        withinSla:
          kpis.totalOrders - kpis.cityChangeOrders - kpis.nonCityChangeBreached,
        breached: kpis.nonCityChangeBreached,
        breachPct:
          kpis.totalOrders - kpis.cityChangeOrders > 0
            ? Number(
                (
                  (kpis.nonCityChangeBreached /
                    (kpis.totalOrders - kpis.cityChangeOrders)) *
                  100
                ).toFixed(1)
              )
            : 0,
      },
    ],
    [kpis]
  );

  const topDriversBarData = useMemo(
    () =>
      [...driverMetrics]
        .sort((a, b) => b.totalOrders - a.totalOrders)
        .slice(0, 12)
        .map((d) => ({
          label: `${d.name} (#${d.id})`,
          city: d.working_area,
          delivered: d.delivered,
          returned: d.returned,
          lost: d.lost,
          returnRatio: Number(d.returnRatio.toFixed(1)),
        })),
    [driverMetrics]
  );

  const scatterHealthy = useMemo(
    () => driverMetrics.filter((d) => !d.isHighRisk),
    [driverMetrics]
  );
  const scatterHighRisk = useMemo(
    () => driverMetrics.filter((d) => d.isHighRisk),
    [driverMetrics]
  );

  // Dynamic executive insights based on active slice
  const insights = useMemo(() => {
    if (filteredOrders.length === 0) return [];
    const sortedBySuccess = [...cityMetrics].filter((c) => c.totalOrders >= 5).sort((a, b) => b.successRate - a.successRate);
    const bestCity = sortedBySuccess[0] ?? cityMetrics[0];
    const worstCity = sortedBySuccess[sortedBySuccess.length - 1] ?? cityMetrics[cityMetrics.length - 1];
    const ccBreachPct = kpis.cityChangeOrders
      ? (kpis.cityChangeBreached / kpis.cityChangeOrders) * 100
      : 0;
    const stdOrders = kpis.totalOrders - kpis.cityChangeOrders;
    const stdBreachPct = stdOrders ? (kpis.nonCityChangeBreached / stdOrders) * 100 : 0;
    const highRiskCount = driverMetrics.filter((d) => d.isHighRisk).length;
    const unreachableCount = filteredOrders.filter((o) => o.has_unreachable_hold).length;

    return [
      {
        title: 'City Performance Gap',
        tone: 'emerald' as const,
        icon: MapPin,
        body:
          bestCity && worstCity && bestCity.city !== worstCity.city
            ? `${bestCity.city} leads with a ${bestCity.successRate.toFixed(1)}% delivery success rate (${bestCity.totalOrders} orders), while ${worstCity.city} lags at ${worstCity.successRate.toFixed(1)}% (${worstCity.returnRate.toFixed(1)}% return rate).`
            : `${bestCity?.city ?? 'Selected city'} records a ${kpis.deliverySuccessRate.toFixed(1)}% delivery success rate across ${kpis.totalOrders} orders.`,
      },
      {
        title: 'City Change SLA Penalty',
        tone: 'amber' as const,
        icon: AlertCircle,
        body: `Orders with mid-transit City Change events (${kpis.cityChangeOrders} orders) suffer a ${ccBreachPct.toFixed(1)}% SLA breach rate compared to ${stdBreachPct.toFixed(1)}% for standard shipments—an operational delay penalty of +${Math.max(0, ccBreachPct - stdBreachPct).toFixed(1)} percentage points.`,
      },
      {
        title: 'Workforce Return-Rate Alert',
        tone: 'rose' as const,
        icon: Users,
        body: `${highRiskCount} out of ${driverMetrics.length} active delivery personnel have >30 days tenure and exceed the 20% return ratio threshold. Targeted route coaching and pre-delivery call verification are strongly recommended.`,
      },
      {
        title: 'Customer Reachability Bottleneck',
        tone: 'indigo' as const,
        icon: ShieldAlert,
        body: `${unreachableCount} orders (${((unreachableCount / kpis.totalOrders) * 100).toFixed(1)}%) encountered "Customer Unreachable" holds. Automated SMS/IVR delivery-slot confirmation can cut failed first attempts and SLA breaches.`,
      },
    ];
  }, [cityMetrics, driverMetrics, filteredOrders, kpis]);

  return (
    <div className="space-y-6">
      {/* Row 1: Core KPIs */}
      <KpiCards kpis={kpis} />

      {/* Row 2: Order Status Distribution + Time-Based Analysis */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Visual 1: Order Status Distribution */}
        <article className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs xl:col-span-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">1. Order Status Distribution</h2>
              <p className="text-xs text-slate-500">Breakdown of delivered, returned, and lost parcels</p>
            </div>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
              n = {kpis.totalOrders}
            </span>
          </div>

          <div className="relative mt-2 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={90}
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {statusDistribution.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [
                    `${value} orders (${kpis.totalOrders ? ((value / kpis.totalOrders) * 100).toFixed(2) : '0.00'}%)`,
                    name,
                  ]}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[11px] font-medium text-slate-500">Success Rate</span>
              <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
                {kpis.deliverySuccessRate.toFixed(1)}%
              </span>
            </div>
          </div>

          <div className="mt-2 space-y-2.5 border-t border-slate-100 pt-3">
            {statusDistribution.map((item) => (
              <div key={item.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 font-medium text-slate-700">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.name}
                  </span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {item.value}{' '}
                    <span className="font-normal text-slate-500">({item.pct.toFixed(2)}%)</span>
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${item.pct}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </article>

        {/* Visual 5: Time-Based Analysis */}
        <article className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs xl:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <TrendingUp className="h-4 w-4 text-amber-600" />
                5. Time-Based Order Volume &amp; Delivery Performance
              </h2>
              <p className="text-xs text-slate-500">
                Order volume by outcome stacked with delivery success rate (%) and return ratio (%) over time
              </p>
            </div>
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setTimeGranularity('daily')}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                  timeGranularity === 'daily'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Daily ({timeSeries.length})
              </button>
              <button
                type="button"
                onClick={() => setTimeGranularity('weekly')}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                  timeGranularity === 'weekly'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Weekly
              </button>
            </div>
          </div>

          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={timeSeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  minTickGap={18}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  label={{
                    value: 'Orders',
                    angle: -90,
                    position: 'insideLeft',
                    offset: 18,
                    style: { fontSize: 11, fill: '#94a3b8' },
                  }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                  formatter={(value: number, name: string) => {
                    if (name.includes('%')) return [`${value}%`, name];
                    return [value, name];
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar yAxisId="left" dataKey="delivered" name="Delivered" stackId="vol" fill="#10b981" radius={[0, 0, 0, 0]} maxBarSize={26} />
                <Bar yAxisId="left" dataKey="returned" name="Returned" stackId="vol" fill="#f43f5e" maxBarSize={26} />
                <Bar yAxisId="left" dataKey="lost" name="Lost" stackId="vol" fill="#8b5cf6" radius={[4, 4, 0, 0]} maxBarSize={26} />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="successRate"
                  name="Success Rate %"
                  stroke="#0f172a"
                  strokeWidth={2}
                  dot={timeGranularity === 'weekly'}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="returnRatio"
                  name="Return Ratio %"
                  stroke="#f59e0b"
                  strokeWidth={1.75}
                  strokeDasharray="4 4"
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </article>
      </div>

      {/* Row 3: City-Wise Performance + SLA Analysis */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Visual 2: City-Wise Performance */}
        <article className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs xl:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">2. City-Wise Delivery Performance</h2>
              <p className="text-xs text-slate-500">
                Click any city bar to cross-filter the dashboard{' '}
                {selectedCity !== 'All' && (
                  <span className="ml-1 inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800">
                    Filtered: {selectedCity}
                  </span>
                )}
              </p>
            </div>
            <span className="text-[11px] font-medium text-slate-500">Sorted by total volume</span>
          </div>

          <div className="mt-4 h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={cityMetrics}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis
                  type="category"
                  dataKey="city"
                  width={88}
                  tick={{ fontSize: 11, fill: '#334155', fontWeight: 500 }}
                />
                <Tooltip
                  cursor={{ fill: '#fffbeb' }}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                  formatter={(value: number, name: string) => [value, name]}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                <Bar
                  dataKey="delivered"
                  name="Delivered"
                  stackId="city"
                  fill="#10b981"
                  className="cursor-pointer"
                  onClick={(data) => {
                    if (data?.city) {
                      onSelectCity(selectedCity === data.city ? 'All' : data.city);
                    }
                  }}
                />
                <Bar
                  dataKey="returned"
                  name="Returned"
                  stackId="city"
                  fill="#f43f5e"
                  className="cursor-pointer"
                  onClick={(data) => {
                    if (data?.city) {
                      onSelectCity(selectedCity === data.city ? 'All' : data.city);
                    }
                  }}
                />
                <Bar
                  dataKey="lost"
                  name="Lost"
                  stackId="city"
                  fill="#8b5cf6"
                  radius={[0, 4, 4, 0]}
                  className="cursor-pointer"
                  onClick={(data) => {
                    if (data?.city) {
                      onSelectCity(selectedCity === data.city ? 'All' : data.city);
                    }
                  }}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        {/* Visual 4: SLA Analysis */}
        <article className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs xl:col-span-5">
          <div>
            <h2 className="text-sm font-bold text-slate-900">4. SLA Compliance &amp; Aging Analysis</h2>
            <p className="text-xs text-slate-500">
              Within-SLA vs breached shipments (24h same-city, 48h inter-city) &amp; transit duration buckets
            </p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            {slaComparisonData.map((row) => (
              <div
                key={row.category}
                className="rounded-xl border border-slate-100 bg-slate-50/80 p-2.5"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold text-slate-700">{row.category}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                      row.breachPct >= 50
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {row.breachPct}% breach
                  </span>
                </div>
                <div className="mt-1.5 flex h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="bg-emerald-500"
                    style={{ width: `${100 - row.breachPct}%` }}
                  />
                  <div
                    className="bg-rose-500"
                    style={{ width: `${row.breachPct}%` }}
                  />
                </div>
                <div className="mt-1 flex justify-between text-[10px] text-slate-500 tabular-nums">
                  <span>Met: {row.withinSla}</span>
                  <span>Breached: {row.breached}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 h-48 w-full">
            <p className="mb-1 text-[11px] font-semibold text-slate-600 uppercase">
              Order Aging Distribution (Hours from Pickup to Final Delivery)
            </p>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={agingDistribution} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="bucket" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="withinSla" name="Within SLA" stackId="aging" fill="#10b981" />
                <Bar dataKey="breachedSla" name="SLA Breached" stackId="aging" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
      </div>

      {/* Row 4: Delivery Man Performance + Executive Insights */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Visual 3: Delivery Man Performance */}
        <article className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs xl:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">3. Delivery Man Performance Comparison</h2>
              <p className="text-xs text-slate-500">
                {driverChartMode === 'scatter'
                  ? 'Assigned order volume vs return ratio (%) — dashed line marks the 20% risk threshold'
                  : 'Top 12 highest-volume delivery personnel comparing delivered vs returned parcels'}
              </p>
            </div>
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setDriverChartMode('scatter')}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                  driverChartMode === 'scatter'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Risk Matrix
              </button>
              <button
                type="button"
                onClick={() => setDriverChartMode('top10')}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                  driverChartMode === 'top10'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Top 12 Volume
              </button>
            </div>
          </div>

          <div className="mt-4 h-72 w-full">
            {driverChartMode === 'scatter' ? (
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 16, left: -8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    type="number"
                    dataKey="totalOrders"
                    name="Assigned Orders"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    label={{
                      value: 'Total Assigned Orders',
                      position: 'insideBottom',
                      offset: -4,
                      style: { fontSize: 11, fill: '#64748b' },
                    }}
                  />
                  <YAxis
                    type="number"
                    dataKey="returnRatio"
                    name="Return Ratio"
                    unit="%"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />
                  <ZAxis type="number" dataKey="delivered" range={[50, 260]} name="Delivered" />
                  <ReferenceLine
                    y={20}
                    stroke="#e11d48"
                    strokeDasharray="4 4"
                    label={{
                      value: '20% Return Threshold',
                      position: 'insideTopRight',
                      fill: '#be123c',
                      fontSize: 11,
                    }}
                  />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as DriverMetric;
                      return (
                        <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-md">
                          <p className="font-bold text-slate-900">
                            {d.name} (#{d.id}) · {d.working_area}
                          </p>
                          <p className="mt-1 text-slate-600">
                            Tenure: <strong>{d.tenureDays} days</strong>
                          </p>
                          <p className="text-slate-600">
                            Orders: <strong>{d.totalOrders}</strong> ({d.delivered} delivered, {d.returned} returned)
                          </p>
                          <p className={d.isHighRisk ? 'font-semibold text-rose-600' : 'font-semibold text-emerald-600'}>
                            Return Ratio: {d.returnRatio.toFixed(2)}%
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Scatter
                    name="Within Target / <30d Tenure"
                    data={scatterHealthy}
                    fill="#10b981"
                    fillOpacity={0.8}
                  />
                  <Scatter
                    name="High Risk (>30d Tenure & >20% Return)"
                    data={scatterHighRisk}
                    fill="#f43f5e"
                    fillOpacity={0.85}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topDriversBarData} margin={{ top: 8, right: 12, left: -12, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: '#475569' }}
                    angle={-25}
                    textAnchor="end"
                    interval={0}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="delivered" name="Delivered" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="returned" name="Returned" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="lost" name="Lost" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </article>

        {/* Executive Insights Panel */}
        <article className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs xl:col-span-5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
              <Lightbulb className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Key Business Insights &amp; Actions</h2>
              <p className="text-xs text-slate-500">Auto-calculated executive takeaways for active filters</p>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {insights.map((ins) => {
              const Icon = ins.icon;
              const toneStyles = {
                emerald: 'border-emerald-200/80 bg-emerald-50/50 text-emerald-900 icon-emerald',
                amber: 'border-amber-200/80 bg-amber-50/50 text-amber-950 icon-amber',
                rose: 'border-rose-200/80 bg-rose-50/50 text-rose-950 icon-rose',
                indigo: 'border-sky-200/80 bg-sky-50/50 text-sky-950 icon-sky',
              }[ins.tone];

              const iconColor = {
                emerald: 'text-emerald-600',
                amber: 'text-amber-600',
                rose: 'text-rose-600',
                indigo: 'text-sky-600',
              }[ins.tone];

              return (
                <div key={ins.title} className={`rounded-xl border p-3.5 ${toneStyles}`}>
                  <div className="flex items-start gap-2.5">
                    <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
                    <div>
                      <h3 className="text-xs font-bold">{ins.title}</h3>
                      <p className="mt-0.5 text-xs leading-relaxed opacity-85">{ins.body}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </article>
      </div>
    </div>
  );
};

