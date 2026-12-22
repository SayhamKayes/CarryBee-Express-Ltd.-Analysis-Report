import React, { useMemo, useState } from 'react';
import { Check, Copy, Database, Download, FileCode2, Info } from 'lucide-react';
import { FULL_SQL_SCRIPT, SQL_QUESTIONS, type SqlQuestionSpec } from '../lib/sqlQueries';
import {
  getSqlQ1Summary,
  getSqlQ2RepeatCustomers,
  getSqlQ3LocationMismatches,
  getSqlQ4TopDeliveryMenByCity,
  getSqlQ5HighReturnDrivers,
  getSqlQ6CityChangeOrders,
  LATEST_7D_START_DATE,
  MAX_DELIVERY_DATE,
} from '../lib/analytics';
import { SortableTable } from './SortableTable';

export const SqlAnalysisTab: React.FC = () => {
  const [selectedId, setSelectedId] = useState<SqlQuestionSpec['id']>('q1');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const q1 = useMemo(() => getSqlQ1Summary(), []);
  const q2 = useMemo(() => getSqlQ2RepeatCustomers(), []);
  const q3 = useMemo(() => getSqlQ3LocationMismatches(), []);
  const q4 = useMemo(() => getSqlQ4TopDeliveryMenByCity(), []);
  const q5 = useMemo(() => getSqlQ5HighReturnDrivers(), []);
  const q6 = useMemo(() => getSqlQ6CityChangeOrders(), []);

  const activeSpec = SQL_QUESTIONS.find((q) => q.id === selectedId) ?? SQL_QUESTIONS[0];

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard API fallback not needed in secure contexts
    }
  };

  const handleDownloadSql = () => {
    const blob = new Blob([FULL_SQL_SCRIPT], { type: 'text/sql;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'carrybee_sql_analysis.sql';
    a.click();
    URL.revokeObjectURL(url);
  };

  const q6ReturnedCount = useMemo(
    () => q6.filter((r) => r.final_order_status === 'Return').length,
    [q6]
  );
  const q6BreachedCount = useMemo(
    () => q6.filter((r) => r.sla_breached).length,
    [q6]
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-slate-900 p-5 text-white shadow-xs">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/15 px-3 py-0.5 text-xs font-semibold text-amber-300">
            <Database className="h-3.5 w-3.5" />
            Task 1: SQL Analysis — 100% Verified Against Dashboard Data
          </div>
          <h2 className="text-lg font-bold tracking-tight">
            Six SQL Technical Assessment Queries &amp; Live Verified Outputs
          </h2>
          <p className="max-w-3xl text-xs text-slate-300">
            All results below are computed directly from the 4 provided Excel datasets (700 orders, 4,052 order logs, 48 delivery men, 180 customers) with zero duplicates and zero missing values.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadSql}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-300 cursor-pointer"
        >
          <Download className="h-4 w-4" />
          Download All 6 Queries (.sql)
        </button>
      </section>

      {/* Question Selector Pills */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {SQL_QUESTIONS.map((q) => {
          const active = q.id === selectedId;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => setSelectedId(q.id)}
              className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                active
                  ? 'border-amber-500 bg-amber-50/70 shadow-xs ring-1 ring-amber-400'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span
                className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                  active ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Query {q.number}
              </span>
              <p className="mt-1.5 text-xs font-bold text-slate-900">{q.title}</p>
            </button>
          );
        })}
      </div>

      {/* Active Query Detail Panel */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* SQL Code + Assumptions */}
        <article className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs xl:col-span-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold tracking-wide text-amber-600 uppercase">
                Question {activeSpec.number} of 6
              </span>
              <h3 className="text-base font-bold text-slate-900">{activeSpec.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{activeSpec.objective}</p>
            </div>
          </div>

          <div className="mt-4 overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-3.5 py-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
                <FileCode2 className="h-3.5 w-3.5 text-amber-400" />
                MySQL 8.0+ / Standard SQL
              </span>
              <button
                type="button"
                onClick={() => handleCopy(activeSpec.sql, activeSpec.id)}
                className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition-colors hover:bg-slate-700 cursor-pointer"
              >
                {copiedId === activeSpec.id ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" /> Copy SQL
                  </>
                )}
              </button>
            </div>
            <pre className="custom-scroll max-h-96 overflow-auto p-4 text-[11.5px] leading-relaxed text-slate-100">
              <code>{activeSpec.sql}</code>
            </pre>
          </div>

          <div className="mt-4 rounded-xl border border-sky-200/80 bg-sky-50/70 p-3.5">
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
              <div className="text-xs leading-relaxed text-sky-950">
                <strong className="font-semibold">Methodology &amp; Assumption:</strong>{' '}
                {activeSpec.assumption}
              </div>
            </div>
          </div>
        </article>

        {/* Live Verified Output */}
        <article className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs xl:col-span-7">
          {selectedId === 'q1' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Verified Query 1 Output — Delivery Performance</h3>
                <p className="text-xs text-slate-500">Exact aggregate results across all 700 orders and 51 active delivery dates</p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                  <p className="text-xs font-semibold text-emerald-800">Overall Delivery Success Rate</p>
                  <p className="mt-1 text-3xl font-extrabold text-emerald-950 tabular-nums">
                    {q1.deliverySuccessRate.toFixed(2)}%
                  </p>
                  <p className="mt-1 text-xs text-emerald-700">
                    {q1.deliveredOrders} delivered / {q1.totalOrders} total orders
                  </p>
                </div>
                <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-4">
                  <p className="text-xs font-semibold text-rose-800">Average Daily Return Ratio</p>
                  <p className="mt-1 text-3xl font-extrabold text-rose-950 tabular-nums">
                    {q1.avgDailyReturnRatio.toFixed(2)}%
                  </p>
                  <p className="mt-1 text-xs text-rose-700">
                    Mean of daily return ratios across {q1.distinctDeliveryDays} dates (Overall: {q1.returnRate.toFixed(2)}%)
                  </p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                  <p className="text-xs font-semibold text-amber-800">SLA-Breached Orders</p>
                  <p className="mt-1 text-3xl font-extrabold text-amber-950 tabular-nums">
                    {q1.slaBreachedOrders}
                  </p>
                  <p className="mt-1 text-xs text-amber-800">
                    {q1.slaBreachRate.toFixed(2)}% of total ({q1.sameCityBreached} same-city, {q1.interCityBreached} inter-city)
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 space-y-2">
                <p className="font-bold text-slate-900">SLA Rule Breakdown Verification:</p>
                <ul className="list-disc space-y-1 pl-5">
                  <li>
                    <strong>Same-City (24h limit):</strong> {q1.sameCityOrders} total orders &rarr;{' '}
                    <span className="font-semibold text-rose-700">{q1.sameCityBreached} breached</span> (
                    {((q1.sameCityBreached / q1.sameCityOrders) * 100).toFixed(2)}%),{' '}
                    {q1.sameCityOrders - q1.sameCityBreached} on-time.
                  </li>
                  <li>
                    <strong>Different-City (48h limit):</strong> {q1.interCityOrders} total orders &rarr;{' '}
                    <span className="font-semibold text-rose-700">{q1.interCityBreached} breached</span> (
                    {((q1.interCityBreached / q1.interCityOrders) * 100).toFixed(2)}%),{' '}
                    {q1.interCityOrders - q1.interCityBreached} on-time.
                  </li>
                  <li>
                    <strong>Note:</strong> Among strictly delivered orders (473), 168 exceeded their SLA threshold (35.52%).
                  </li>
                </ul>
              </div>
            </div>
          )}

          {selectedId === 'q2' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Verified Query 2 Output — Repeat Customers ({LATEST_7D_START_DATE} to {MAX_DELIVERY_DATE})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Distinct customers with &gt;1 order in the latest 7-day period
                  </p>
                </div>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900 tabular-nums">
                  {q2.length} Distinct Repeat Customers
                </span>
              </div>

              <SortableTable
                caption="Repeat customers in the latest 7-day period"
                data={q2}
                rowKey={(r) => r.customer_id}
                defaultSortKey="order_count"
                defaultSortDir="descending"
                columns={[
                  { key: 'customer_id', header: 'Customer ID', type: 'number', sortValue: (r) => r.customer_id, render: (r) => <span className="font-mono font-semibold">#{r.customer_id}</span> },
                  { key: 'customer_name', header: 'Customer Name', type: 'string', sortValue: (r) => r.customer_name, render: (r) => r.customer_name },
                  { key: 'registered_city', header: 'Registered City', type: 'string', sortValue: (r) => r.registered_city, render: (r) => r.registered_city },
                  { key: 'order_count', header: '7-Day Orders', type: 'number', align: 'right', sortValue: (r) => r.order_count, render: (r) => <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-bold text-amber-900">{r.order_count}</span> },
                  { key: 'delivered_count', header: 'Delivered', type: 'number', align: 'right', sortValue: (r) => r.delivered_count, render: (r) => <span className="text-emerald-700">{r.delivered_count}</span> },
                  { key: 'returned_count', header: 'Returned', type: 'number', align: 'right', sortValue: (r) => r.returned_count, render: (r) => <span className="text-rose-700">{r.returned_count}</span> },
                ]}
              />
            </div>
          )}

          {selectedId === 'q3' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Verified Query 3 Output — Customer Location Mismatches
                  </h3>
                  <p className="text-xs text-slate-500">
                    Each customer counted once (showing latest mismatched delivery city + total mismatched orders)
                  </p>
                </div>
                <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-900 tabular-nums">
                  {q3.length} Distinct Customers (47.2% of 180)
                </span>
              </div>

              <SortableTable
                caption="Customers with delivery city differing from registered city"
                data={q3}
                rowKey={(r) => r.customer_id}
                defaultSortKey="customer_id"
                defaultSortDir="ascending"
                columns={[
                  { key: 'customer_id', header: 'Customer ID', type: 'number', sortValue: (r) => r.customer_id, render: (r) => <span className="font-mono font-semibold">#{r.customer_id}</span> },
                  { key: 'registered_city', header: 'Registered City', type: 'string', sortValue: (r) => r.registered_city, render: (r) => <span className="font-medium text-slate-800">{r.registered_city}</span> },
                  { key: 'delivery_city', header: 'Delivery City (Latest)', type: 'string', sortValue: (r) => r.delivery_city, render: (r) => <span className="rounded bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">{r.delivery_city}</span> },
                  { key: 'all_mismatched_cities', header: 'All Mismatched Cities', type: 'string', sortValue: (r) => r.all_mismatched_cities.join(', '), render: (r) => <span className="text-xs text-slate-500">{r.all_mismatched_cities.join(', ')}</span> },
                  { key: 'mismatched_order_count', header: 'Mismatched Orders', type: 'number', align: 'right', sortValue: (r) => r.mismatched_order_count, render: (r) => r.mismatched_order_count },
                ]}
              />
            </div>
          )}

          {selectedId === 'q4' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Verified Query 4 Output — Top 3 Delivery Men by City
                  </h3>
                  <p className="text-xs text-slate-500">
                    Ranked by successfully delivered orders per delivery city (includes ties at 3rd position)
                  </p>
                </div>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900 tabular-nums">
                  {q4.length} Ranked Rows across 12 Cities
                </span>
              </div>

              <SortableTable
                caption="Top three delivery men per delivery city"
                data={q4}
                rowKey={(r) => `${r.delivery_city}-${r.delivery_man_id}`}
                defaultSortKey="delivery_city"
                defaultSortDir="ascending"
                columns={[
                  { key: 'delivery_city', header: 'Delivery City', type: 'string', sortValue: (r) => r.delivery_city, render: (r) => <span className="font-semibold text-slate-900">{r.delivery_city}</span> },
                  { key: 'city_rank', header: 'Rank', type: 'number', align: 'center', sortValue: (r) => r.city_rank, render: (r) => <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-amber-400">{r.city_rank}</span> },
                  { key: 'delivery_man_id', header: 'Driver ID', type: 'number', sortValue: (r) => r.delivery_man_id, render: (r) => <span className="font-mono">#{r.delivery_man_id}</span> },
                  { key: 'delivery_man_name', header: 'Driver Name', type: 'string', sortValue: (r) => r.delivery_man_name, render: (r) => r.delivery_man_name },
                  { key: 'delivered_orders', header: 'Delivered Orders', type: 'number', align: 'right', sortValue: (r) => r.delivered_orders, render: (r) => <span className="font-bold text-emerald-700">{r.delivered_orders}</span> },
                ]}
              />
            </div>
          )}

          {selectedId === 'q5' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Verified Query 5 Output — Tenure &gt; 30 Days &amp; Return Ratio &gt; 20%
                  </h3>
                  <p className="text-xs text-slate-500">
                    Tenured delivery men exceeding the 20% return ratio threshold (reference date: {MAX_DELIVERY_DATE})
                  </p>
                </div>
                <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-900 tabular-nums">
                  {q5.length} of 48 Delivery Men
                </span>
              </div>

              <SortableTable
                caption="Delivery men with tenure over 30 days and return ratio above 20 percent"
                data={q5}
                rowKey={(r) => r.id}
                defaultSortKey="returnRatio"
                defaultSortDir="descending"
                columns={[
                  { key: 'id', header: 'ID', type: 'number', sortValue: (r) => r.id, render: (r) => <span className="font-mono font-semibold">#{r.id}</span> },
                  { key: 'name', header: 'Name', type: 'string', sortValue: (r) => r.name, render: (r) => r.name },
                  { key: 'working_area', header: 'Working Area', type: 'string', sortValue: (r) => r.working_area, render: (r) => r.working_area },
                  { key: 'tenureDays', header: 'Tenure', type: 'number', align: 'right', sortValue: (r) => r.tenureDays, render: (r) => `${r.tenureDays}d` },
                  { key: 'totalOrders', header: 'Assigned', type: 'number', align: 'right', sortValue: (r) => r.totalOrders, render: (r) => r.totalOrders },
                  { key: 'returned', header: 'Returned', type: 'number', align: 'right', sortValue: (r) => r.returned, render: (r) => <span className="text-rose-700 font-semibold">{r.returned}</span> },
                  { key: 'returnRatio', header: 'Return Ratio', type: 'number', align: 'right', sortValue: (r) => r.returnRatio, render: (r) => <span className="rounded-full bg-rose-50 px-2 py-0.5 font-bold text-rose-700">{r.returnRatio.toFixed(2)}%</span> },
                ]}
              />
            </div>
          )}

          {selectedId === 'q6' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Verified Query 6 Output — City Change &amp; SLA Analysis
                  </h3>
                  <p className="text-xs text-slate-500">
                    All orders with a City Change event in order_logs, aging in hours, and SLA breach flag
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800">
                    {q6.length} City Change Orders
                  </span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                    {q6BreachedCount} SLA Breached ({((q6BreachedCount / q6.length) * 100).toFixed(1)}%)
                  </span>
                  <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-800">
                    {q6ReturnedCount} Returned
                  </span>
                </div>
              </div>

              <SortableTable
                caption="City change orders with reason, final status, aging hours, and SLA breach status"
                data={q6}
                rowKey={(r) => r.order_id}
                defaultSortKey="order_aging_hours"
                defaultSortDir="descending"
                columns={[
                  { key: 'order_id', header: 'Order ID', type: 'number', sortValue: (r) => r.order_id, render: (r) => <span className="font-mono font-semibold">{r.order_id}</span> },
                  { key: 'city_change_reason', header: 'City Change Reason', type: 'string', sortValue: (r) => r.city_change_reason, render: (r) => r.city_change_reason },
                  { key: 'final_order_status', header: 'Final Status', type: 'string', sortValue: (r) => r.final_order_status, render: (r) => (
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      r.final_order_status === 'Delivery'
                        ? 'bg-emerald-50 text-emerald-700'
                        : r.final_order_status === 'Return'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-violet-50 text-violet-700'
                    }`}>
                      {r.final_order_status}
                    </span>
                  )},
                  { key: 'order_aging_hours', header: 'Aging (hrs)', type: 'number', align: 'right', sortValue: (r) => r.order_aging_hours, render: (r) => `${r.order_aging_hours.toFixed(2)}h` },
                  { key: 'sla_breached', header: 'SLA Breached', type: 'string', align: 'center', sortValue: (r) => (r.sla_breached ? 'Yes' : 'No'), render: (r) => (
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      r.sla_breached ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                    }`}>
                      {r.sla_breached ? 'Yes' : 'No'}
                    </span>
                  )},
                ]}
              />
            </div>
          )}
        </article>
      </div>
    </div>
  );
};

