import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  GitBranch,
  History,
  Search,
  X,
} from 'lucide-react';
import type { EnrichedOrder } from '../types';
import { logsByOrderId } from '../lib/analytics';
import { SortableTable, type ColumnDef } from './SortableTable';

interface OrderExplorerTabProps {
  filteredOrders: EnrichedOrder[];
}

const PAGE_SIZE = 50;

export const OrderExplorerTab: React.FC<OrderExplorerTabProps> = ({
  filteredOrders,
}) => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<EnrichedOrder | null>(null);

  const searchedOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return filteredOrders;
    return filteredOrders.filter(
      (o) =>
        String(o.order_id).includes(q) ||
        String(o.customer_id).includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.delivery_man_name.toLowerCase().includes(q) ||
        o.pickup_city.toLowerCase().includes(q) ||
        o.delivery_city.toLowerCase().includes(q) ||
        (o.city_change_reason ?? '').toLowerCase().includes(q)
    );
  }, [filteredOrders, search]);

  const totalPages = Math.max(1, Math.ceil(searchedOrders.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageOrders = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return searchedOrders.slice(start, start + PAGE_SIZE);
  }, [safePage, searchedOrders]);

  const selectedLogs = useMemo(() => {
    if (!selectedOrder) return [];
    return logsByOrderId.get(selectedOrder.order_id) ?? [];
  }, [selectedOrder]);

  const columns: ColumnDef<EnrichedOrder>[] = [
    {
      key: 'order_id',
      header: 'Order ID',
      type: 'number',
      sortValue: (o) => o.order_id,
      render: (o) => (
        <span className="font-mono text-xs font-semibold text-amber-700 underline decoration-amber-300 underline-offset-2">
          {o.order_id}
        </span>
      ),
    },
    {
      key: 'order_status',
      header: 'Status',
      type: 'string',
      sortValue: (o) => o.order_status,
      render: (o) => (
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            o.order_status === 'Delivery'
              ? 'bg-emerald-50 text-emerald-700'
              : o.order_status === 'Return'
                ? 'bg-rose-50 text-rose-700'
                : 'bg-violet-50 text-violet-700'
          }`}
        >
          {o.order_status}
        </span>
      ),
    },
    {
      key: 'route',
      header: 'Pickup → Delivery',
      type: 'string',
      sortValue: (o) => `${o.pickup_city}-${o.delivery_city}`,
      render: (o) => (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-800">
          {o.pickup_city}
          <ArrowRight className="h-3 w-3 text-slate-400" />
          {o.delivery_city}
        </span>
      ),
    },
    {
      key: 'customer_id',
      header: 'Customer',
      type: 'number',
      sortValue: (o) => o.customer_id,
      render: (o) => (
        <div>
          <span className="font-medium text-slate-800">#{o.customer_id}</span>{' '}
          <span className="text-slate-500">({o.customer_name})</span>
        </div>
      ),
    },
    {
      key: 'delivery_man_name',
      header: 'Delivery Man',
      type: 'string',
      sortValue: (o) => o.delivery_man_name,
      render: (o) => (
        <span>
          {o.delivery_man_name} <span className="font-mono text-[11px] text-slate-400">#{o.delivery_man_id}</span>
        </span>
      ),
    },
    {
      key: 'order_delivery_date',
      header: 'Delivery Date',
      type: 'string',
      sortValue: (o) => o.order_delivery_date,
      render: (o) => <span className="font-mono text-[11px] text-slate-600">{o.delivery_date_only}</span>,
    },
    {
      key: 'aging_hours',
      header: 'Aging (hrs)',
      type: 'number',
      align: 'right',
      sortValue: (o) => o.aging_hours,
      render: (o) => (
        <span className="tabular-nums font-medium">
          {o.aging_hours.toFixed(1)}h <span className="text-[10px] text-slate-400">/ {o.sla_limit_hours}h</span>
        </span>
      ),
    },
    {
      key: 'sla_breached',
      header: 'SLA',
      type: 'string',
      align: 'center',
      sortValue: (o) => (o.sla_breached ? '1_Breached' : '2_Met'),
      render: (o) => (
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${
            o.sla_breached
              ? 'bg-rose-100 text-rose-700'
              : 'bg-emerald-50 text-emerald-700'
          }`}
        >
          {o.sla_breached ? 'Breached' : 'Within SLA'}
        </span>
      ),
    },
    {
      key: 'has_city_change',
      header: 'Events',
      type: 'string',
      sortValue: (o) => (o.has_city_change ? '1_CityChange' : '2_Standard'),
      render: (o) =>
        o.has_city_change ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
            <GitBranch className="h-3 w-3" /> City Change
          </span>
        ) : o.has_unreachable_hold ? (
          <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
            Hold (Unreachable)
          </span>
        ) : (
          <span className="text-[11px] text-slate-400">Standard</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <History className="h-4 w-4 text-amber-600" />
              Order Explorer &amp; Activity Log Inspector
            </h2>
            <p className="text-xs text-slate-500">
              Click any order row to inspect its complete timestamped lifecycle timeline from <code className="text-[11px]">order_logs.xlsx</code>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search Order ID, city, customer, reason..."
                className="w-64 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-800 focus:border-amber-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="tabular-nums px-1 font-medium">
                Page {safePage} / {totalPages} ({searchedOrders.length} orders)
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
                className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <SortableTable
          caption="Filtered orders with status, route, aging, and SLA compliance"
          columns={columns}
          data={pageOrders}
          rowKey={(o) => o.order_id}
          defaultSortKey="order_id"
          defaultSortDir="ascending"
          onRowClick={(o) => setSelectedOrder(o)}
        />
      </section>

      {/* Order Lifecycle Modal / Slide-over Drawer */}
      {selectedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-drawer-title"
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[1px]"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-200 bg-slate-900 p-5 text-white">
              <div>
                <span className="font-mono text-xs font-semibold text-amber-400">
                  ORDER #{selectedOrder.order_id}
                </span>
                <h3 id="order-drawer-title" className="mt-0.5 text-base font-bold">
                  {selectedOrder.pickup_city} &rarr; {selectedOrder.delivery_city} ({selectedOrder.order_status})
                </h3>
                <p className="mt-1 text-xs text-slate-300">
                  Customer #{selectedOrder.customer_id} ({selectedOrder.customer_name}) · Driver #{selectedOrder.delivery_man_id} ({selectedOrder.delivery_man_name})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order timeline"
                className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs">
              <div>
                <p className="text-[10px] font-semibold text-slate-500 uppercase">Order Aging</p>
                <p className="font-bold text-slate-900 tabular-nums">
                  {selectedOrder.aging_hours.toFixed(2)} hrs
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold text-slate-500 uppercase">SLA Threshold</p>
                <p className="font-bold text-slate-900">
                  {selectedOrder.sla_limit_hours}h ({selectedOrder.route_type})
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold text-slate-500 uppercase">SLA Result</p>
                <p className={`font-bold ${selectedOrder.sla_breached ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {selectedOrder.sla_breached ? 'Breached' : 'Within SLA'}
                </p>
              </div>
            </div>

            <div className="custom-scroll flex-1 overflow-y-auto p-5">
              <h4 className="mb-4 flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-700 uppercase">
                <Clock className="h-3.5 w-3.5 text-amber-600" />
                Status Change Audit Log ({selectedLogs.length} events)
              </h4>

              <ol className="relative ml-2.5 space-y-4 border-l-2 border-slate-200 pl-5">
                {selectedLogs.map((log) => {
                  const isHold = log.current_status === 'Hold';
                  const isFinal = ['Delivery', 'Return', 'Lost'].includes(log.current_status);
                  const dotColor = isHold
                    ? 'bg-amber-500 ring-amber-100'
                    : log.current_status === 'Delivery'
                      ? 'bg-emerald-500 ring-emerald-100'
                      : log.current_status === 'Return'
                        ? 'bg-rose-500 ring-rose-100'
                        : log.current_status === 'Lost'
                          ? 'bg-violet-500 ring-violet-100'
                          : 'bg-slate-400 ring-slate-100';

                  return (
                    <li key={log.id} className="relative">
                      <span
                        className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full ring-4 ${dotColor}`}
                      />
                      <div
                        className={`rounded-xl border p-3 text-xs ${
                          isHold
                            ? 'border-amber-200 bg-amber-50/70'
                            : isFinal
                              ? 'border-slate-300 bg-slate-50'
                              : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-slate-900">{log.current_status}</span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                            {log.city}
                          </span>
                        </div>
                        <p className="mt-1 leading-relaxed text-slate-700">{log.description}</p>
                        <p className="mt-1.5 font-mono text-[10px] text-slate-400">
                          Created: {log.log_creation_time} · Updated: {log.log_update_time}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

