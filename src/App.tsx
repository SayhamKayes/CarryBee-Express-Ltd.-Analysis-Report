import React, { useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Map,
  Users,
} from 'lucide-react';
import type { DashboardFilters } from './types';
import {
  computeAgingDistribution,
  computeCityMetrics,
  computeDriverMetrics,
  computeKpis,
  DEFAULT_FILTERS,
  enrichedOrders,
  exportOrdersToCsv,
  filterOrders,
} from './lib/analytics';
import { FilterBar } from './components/FilterBar';
import { OverviewTab } from './components/OverviewTab';
import { CityRouteTab } from './components/CityRouteTab';
import { DeliveryPersonnelTab } from './components/DeliveryPersonnelTab';

type TabId = 'overview' | 'cities' | 'drivers';

const TABS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Executive Overview', icon: BarChart3 },
  { id: 'cities', label: 'City & Route Analytics', icon: Map },
  { id: 'drivers', label: 'Delivery Personnel', icon: Users },
];

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [filters, setFilters] = useState<DashboardFilters>(DEFAULT_FILTERS);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const filteredOrders = useMemo(
    () => filterOrders(enrichedOrders, filters),
    [filters]
  );

  const kpis = useMemo(() => computeKpis(filteredOrders), [filteredOrders]);
  const cityMetrics = useMemo(() => computeCityMetrics(filteredOrders), [filteredOrders]);
  const driverMetrics = useMemo(
    () => computeDriverMetrics(filteredOrders, false),
    [filteredOrders]
  );
  const agingDistribution = useMemo(
    () => computeAgingDistribution(filteredOrders),
    [filteredOrders]
  );

  const handleExportCsv = () => {
    const csv = exportOrdersToCsv(filteredOrders);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `carrybee_filtered_orders_${filteredOrders.length}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = TABS.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      setActiveTab(TABS[nextIdx].id);
      const btn = tabRefs.current[nextIdx];
      btn?.focus();
      btn?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Compact Single-Row Sticky Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          {/* Accessible Single-Row Horizontal Tablist */}
          <div
            role="tablist"
            aria-label="Dashboard sections"
            className="bi-tablist -mb-px min-w-0 flex-1"
          >
            {TABS.map((tab, idx) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  id={`tab-${tab.id}`}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className="bi-tab inline-flex items-center gap-2"
                >
                  <Icon className={`h-4 w-4 ${selected ? 'text-amber-600' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="hidden shrink-0 items-center py-2 text-right text-xs text-slate-500 lg:flex">
            <div>
              <p className="font-semibold leading-tight text-slate-800">700 Orders · 12 Cities</p>
              <p className="text-[11px] leading-tight">48 Delivery Men · 180 Customers · 4,052 Logs</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6">
        {/* Global Interactive Slicers */}
        <FilterBar
          filters={filters}
          onChange={setFilters}
          filteredCount={filteredOrders.length}
          totalCount={enrichedOrders.length}
          onExportCsv={handleExportCsv}
        />

        {/* Active Tab Panel */}
        <div
          role="tabpanel"
          aria-labelledby={`tab-${activeTab}`}
          className="focus:outline-none"
        >
          {activeTab === 'overview' && (
            <OverviewTab
              filteredOrders={filteredOrders}
              kpis={kpis}
              cityMetrics={cityMetrics}
              driverMetrics={driverMetrics}
              agingDistribution={agingDistribution}
              selectedCity={filters.deliveryCity}
              onSelectCity={(city) => setFilters((prev) => ({ ...prev, deliveryCity: city }))}
            />
          )}

          {activeTab === 'cities' && (
            <CityRouteTab
              filteredOrders={filteredOrders}
              cityMetrics={cityMetrics}
            />
          )}

          {activeTab === 'drivers' && (
            <DeliveryPersonnelTab driverMetrics={driverMetrics} />
          )}
        </div>
      </main>
    </div>
  );
}

export default App;

