import React from 'react';
import { Calendar, Download, Filter, RotateCcw } from 'lucide-react';
import type { DashboardFilters, OrderStatus } from '../types';
import {
  ALL_CITIES,
  DEFAULT_FILTERS,
  LATEST_7D_START_DATE,
  MAX_DELIVERY_DATE,
  MIN_DELIVERY_DATE,
} from '../lib/analytics';

interface FilterBarProps {
  filters: DashboardFilters;
  onChange: (next: DashboardFilters) => void;
  filteredCount: number;
  totalCount: number;
  onExportCsv: () => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  onChange,
  filteredCount,
  totalCount,
  onExportCsv,
}) => {
  const isDefault =
    filters.dateFrom === DEFAULT_FILTERS.dateFrom &&
    filters.dateTo === DEFAULT_FILTERS.dateTo &&
    filters.deliveryCity === DEFAULT_FILTERS.deliveryCity &&
    filters.pickupCity === DEFAULT_FILTERS.pickupCity &&
    filters.status === DEFAULT_FILTERS.status &&
    filters.slaStatus === DEFAULT_FILTERS.slaStatus &&
    filters.cityChange === DEFAULT_FILTERS.cityChange;

  const setField = <K extends keyof DashboardFilters>(key: K, value: DashboardFilters[K]) => {
    onChange({ ...filters, [key]: value });
  };

  const applyDatePreset = (from: string, to: string) => {
    onChange({ ...filters, dateFrom: from, dateTo: to });
  };

  const activePreset =
    filters.dateFrom === MIN_DELIVERY_DATE && filters.dateTo === MAX_DELIVERY_DATE
      ? 'all'
      : filters.dateFrom === LATEST_7D_START_DATE && filters.dateTo === MAX_DELIVERY_DATE
        ? '7d'
        : filters.dateFrom === '2026-04-01' && filters.dateTo === MAX_DELIVERY_DATE
          ? 'apr'
          : filters.dateFrom === MIN_DELIVERY_DATE && filters.dateTo === '2026-03-31'
            ? 'mar'
            : 'custom';

  return (
    <section
      aria-label="Dashboard global filters"
      className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-700 uppercase">
            <Filter className="h-3.5 w-3.5 text-amber-600" />
            Interactive Slicers
          </span>
          <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 tabular-nums">
            Showing <strong className="mx-1 text-slate-900">{filteredCount}</strong> of {totalCount} orders
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 text-xs">
            {[
              { id: 'all', label: 'All Dates', from: MIN_DELIVERY_DATE, to: MAX_DELIVERY_DATE },
              { id: '7d', label: 'Latest 7 Days', from: LATEST_7D_START_DATE, to: MAX_DELIVERY_DATE },
              { id: 'apr', label: 'April', from: '2026-04-01', to: MAX_DELIVERY_DATE },
              { id: 'mar', label: 'March', from: MIN_DELIVERY_DATE, to: '2026-03-31' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyDatePreset(p.from, p.to)}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  activePreset === p.id
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {!isDefault && (
            <button
              type="button"
              onClick={() => onChange(DEFAULT_FILTERS)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filters
            </button>
          )}

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        {/* Date From */}
        <label className="flex flex-col gap-1">
          <span className="flex items-center gap-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
            <Calendar className="h-3 w-3" /> Delivery From
          </span>
          <input
            type="date"
            value={filters.dateFrom}
            min={MIN_DELIVERY_DATE}
            max={filters.dateTo || MAX_DELIVERY_DATE}
            onChange={(e) => setField('dateFrom', e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-amber-500 focus:bg-white focus:outline-none"
          />
        </label>

        {/* Date To */}
        <label className="flex flex-col gap-1">
          <span className="flex items-center gap-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
            <Calendar className="h-3 w-3" /> Delivery To
          </span>
          <input
            type="date"
            value={filters.dateTo}
            min={filters.dateFrom || MIN_DELIVERY_DATE}
            max={MAX_DELIVERY_DATE}
            onChange={(e) => setField('dateTo', e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-amber-500 focus:bg-white focus:outline-none"
          />
        </label>

        {/* Delivery City */}
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
            Delivery City
          </span>
          <select
            value={filters.deliveryCity}
            onChange={(e) => setField('deliveryCity', e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-amber-500 focus:bg-white focus:outline-none"
          >
            <option value="All">All Cities (12)</option>
            {ALL_CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        {/* Pickup City */}
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
            Pickup City
          </span>
          <select
            value={filters.pickupCity}
            onChange={(e) => setField('pickupCity', e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-amber-500 focus:bg-white focus:outline-none"
          >
            <option value="All">All Origin Cities (12)</option>
            {ALL_CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        {/* Order Status */}
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
            Order Status
          </span>
          <select
            value={filters.status}
            onChange={(e) => setField('status', e.target.value as 'All' | OrderStatus)}
            className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-amber-500 focus:bg-white focus:outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Delivery">Delivered</option>
            <option value="Return">Returned</option>
            <option value="Lost">Lost</option>
          </select>
        </label>

        {/* SLA & City Change */}
        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              SLA Status
            </span>
            <select
              value={filters.slaStatus}
              onChange={(e) =>
                setField('slaStatus', e.target.value as DashboardFilters['slaStatus'])
              }
              className="rounded-lg border border-slate-200 bg-slate-50/70 px-2 py-1.5 text-xs font-medium text-slate-800 focus:border-amber-500 focus:bg-white focus:outline-none"
            >
              <option value="All">All</option>
              <option value="Within SLA">Met</option>
              <option value="SLA Breached">Breached</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              City Change
            </span>
            <select
              value={filters.cityChange}
              onChange={(e) =>
                setField('cityChange', e.target.value as DashboardFilters['cityChange'])
              }
              className="rounded-lg border border-slate-200 bg-slate-50/70 px-2 py-1.5 text-xs font-medium text-slate-800 focus:border-amber-500 focus:bg-white focus:outline-none"
            >
              <option value="All">All</option>
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </label>
        </div>
      </div>
    </section>
  );
};

