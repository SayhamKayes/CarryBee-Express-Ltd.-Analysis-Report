import customersRaw from '../data/customers.json';
import deliveryMenRaw from '../data/delivery_men.json';
import ordersRaw from '../data/orders.json';
import orderLogsRaw from '../data/order_logs.json';
import type {
  AgingBucket,
  CityChangeOrderRow,
  CityMetric,
  CustomerRecord,
  DashboardFilters,
  DeliveryManRecord,
  DriverMetric,
  EnrichedOrder,
  KpiSummary,
  LocationMismatchRow,
  OrderLogRecord,
  OrderRecord,
  RepeatCustomerRow,
  RouteMetric,
  TimeSeriesPoint,
  TopCityDriverRow,
} from '../types';

export const customers = customersRaw as CustomerRecord[];
export const deliveryMen = deliveryMenRaw as DeliveryManRecord[];
export const orders = ordersRaw as OrderRecord[];
export const orderLogs = orderLogsRaw as OrderLogRecord[];

export function parseTimestampUtc(str: string): number {
  return Date.parse(str.replace(' ', 'T') + 'Z');
}

function daysBetweenDates(laterDateStr: string, earlierDateStr: string): number {
  const d1 = Date.parse(laterDateStr.slice(0, 10) + 'T00:00:00Z');
  const d2 = Date.parse(earlierDateStr.slice(0, 10) + 'T00:00:00Z');
  return Math.round((d1 - d2) / 86400000);
}

// Indexed lookups
export const customerById = new Map<number, CustomerRecord>(customers.map((c) => [c.id, c]));
export const deliveryManById = new Map<number, DeliveryManRecord>(deliveryMen.map((d) => [d.id, d]));

export const logsByOrderId = new Map<number, OrderLogRecord[]>();
for (const log of orderLogs) {
  const arr = logsByOrderId.get(log.order_id);
  if (arr) arr.push(log);
  else logsByOrderId.set(log.order_id, [log]);
}
for (const arr of logsByOrderId.values()) {
  arr.sort((a, b) => parseTimestampUtc(a.log_creation_time) - parseTimestampUtc(b.log_creation_time));
}

export const ALL_CITIES = Array.from(new Set(orders.map((o) => o.delivery_city))).sort();

export const MIN_DELIVERY_DATE = orders
  .map((o) => o.order_delivery_date.slice(0, 10))
  .sort()[0];

export const MAX_DELIVERY_TIMESTAMP = orders
  .map((o) => o.order_delivery_date)
  .sort()
  .pop()!;

export const MAX_DELIVERY_DATE = MAX_DELIVERY_TIMESTAMP.slice(0, 10);

export const LATEST_7D_START_DATE = new Date(
  Date.parse(MAX_DELIVERY_DATE + 'T00:00:00Z') - 6 * 86400000
)
  .toISOString()
  .slice(0, 10);

export const enrichedOrders: EnrichedOrder[] = orders.map((o) => {
  const customer = customerById.get(o.customer_id);
  const driver = deliveryManById.get(o.delivery_man_id);
  const logs = logsByOrderId.get(o.order_id) ?? [];

  const agingHours = Number(
    ((parseTimestampUtc(o.order_delivery_date) - parseTimestampUtc(o.order_pickup_date)) / 3600000).toFixed(2)
  );
  const isSameCity = o.pickup_city === o.delivery_city;
  const slaLimit: 24 | 48 = isSameCity ? 24 : 48;

  const ccLog = logs.find((l) => /city change/i.test(l.description));
  let cityChangeReason: string | null = null;
  let cityChangeRoute: string | null = null;
  if (ccLog) {
    const reasonMatch = ccLog.description.match(/Reason:\s*(.+)$/i);
    cityChangeReason = reasonMatch ? reasonMatch[1].trim() : ccLog.description;
    const routeMatch = ccLog.description.match(/Delivery City:\s*([^.]+)\./i);
    cityChangeRoute = routeMatch ? routeMatch[1].trim() : '';
  }

  const holdLogs = logs.filter((l) => l.current_status === 'Hold');
  const hasUnreachableHold = holdLogs.some((l) => /unreachable/i.test(l.description));
  const registeredCity = customer?.registered_city ?? 'Unknown';

  return {
    ...o,
    customer_name: customer?.name ?? `Customer #${o.customer_id}`,
    customer_address: customer?.address ?? '',
    registered_city: registeredCity,
    location_mismatch: o.delivery_city !== registeredCity,
    delivery_man_name: driver?.name ?? `Driver #${o.delivery_man_id}`,
    delivery_man_area: driver?.working_area ?? '',
    delivery_man_joining_date: driver?.joining_date ?? '',
    pickup_date_only: o.order_pickup_date.slice(0, 10),
    delivery_date_only: o.order_delivery_date.slice(0, 10),
    aging_hours: agingHours,
    sla_limit_hours: slaLimit,
    route_type: isSameCity ? 'Same-City' : 'Inter-City',
    sla_breached: agingHours > slaLimit,
    has_city_change: Boolean(ccLog),
    city_change_reason: cityChangeReason,
    city_change_route: cityChangeRoute,
    has_unreachable_hold: hasUnreachableHold,
    hold_count: holdLogs.length,
  };
});

export const DEFAULT_FILTERS: DashboardFilters = {
  dateFrom: MIN_DELIVERY_DATE,
  dateTo: MAX_DELIVERY_DATE,
  deliveryCity: 'All',
  pickupCity: 'All',
  status: 'All',
  slaStatus: 'All',
  cityChange: 'All',
};

export function filterOrders(list: EnrichedOrder[], filters: DashboardFilters): EnrichedOrder[] {
  return list.filter((o) => {
    if (filters.dateFrom && o.delivery_date_only < filters.dateFrom) return false;
    if (filters.dateTo && o.delivery_date_only > filters.dateTo) return false;
    if (filters.deliveryCity !== 'All' && o.delivery_city !== filters.deliveryCity) return false;
    if (filters.pickupCity !== 'All' && o.pickup_city !== filters.pickupCity) return false;
    if (filters.status !== 'All' && o.order_status !== filters.status) return false;
    if (filters.slaStatus === 'Within SLA' && o.sla_breached) return false;
    if (filters.slaStatus === 'SLA Breached' && !o.sla_breached) return false;
    if (filters.cityChange === 'Yes' && !o.has_city_change) return false;
    if (filters.cityChange === 'No' && o.has_city_change) return false;
    return true;
  });
}

export function computeKpis(list: EnrichedOrder[]): KpiSummary {
  const totalOrders = list.length;
  let deliveredOrders = 0;
  let returnedOrders = 0;
  let lostOrders = 0;
  let slaBreachedOrders = 0;
  let agingSum = 0;
  let sameCityOrders = 0;
  let interCityOrders = 0;
  let sameCityBreached = 0;
  let interCityBreached = 0;
  let cityChangeOrders = 0;
  let cityChangeBreached = 0;
  let nonCityChangeBreached = 0;

  const byDay = new Map<string, { total: number; returned: number }>();

  for (const o of list) {
    if (o.order_status === 'Delivery') deliveredOrders++;
    else if (o.order_status === 'Return') returnedOrders++;
    else if (o.order_status === 'Lost') lostOrders++;

    if (o.sla_breached) slaBreachedOrders++;
    agingSum += o.aging_hours;

    if (o.route_type === 'Same-City') {
      sameCityOrders++;
      if (o.sla_breached) sameCityBreached++;
    } else {
      interCityOrders++;
      if (o.sla_breached) interCityBreached++;
    }

    if (o.has_city_change) {
      cityChangeOrders++;
      if (o.sla_breached) cityChangeBreached++;
    } else if (o.sla_breached) {
      nonCityChangeBreached++;
    }

    const dayEntry = byDay.get(o.delivery_date_only) ?? { total: 0, returned: 0 };
    dayEntry.total++;
    if (o.order_status === 'Return') dayEntry.returned++;
    byDay.set(o.delivery_date_only, dayEntry);
  }

  const dailyRatios = Array.from(byDay.values()).map((d) => (d.returned / d.total) * 100);
  const avgDailyReturnRatio =
    dailyRatios.length > 0
      ? dailyRatios.reduce((acc, v) => acc + v, 0) / dailyRatios.length
      : 0;

  const slaMetOrders = totalOrders - slaBreachedOrders;

  return {
    totalOrders,
    deliveredOrders,
    returnedOrders,
    lostOrders,
    deliverySuccessRate: totalOrders ? (deliveredOrders / totalOrders) * 100 : 0,
    returnRate: totalOrders ? (returnedOrders / totalOrders) * 100 : 0,
    avgDailyReturnRatio,
    lostRate: totalOrders ? (lostOrders / totalOrders) * 100 : 0,
    slaBreachedOrders,
    slaMetOrders,
    slaBreachRate: totalOrders ? (slaBreachedOrders / totalOrders) * 100 : 0,
    slaComplianceRate: totalOrders ? (slaMetOrders / totalOrders) * 100 : 0,
    avgAgingHours: totalOrders ? agingSum / totalOrders : 0,
    sameCityOrders,
    interCityOrders,
    sameCityBreached,
    interCityBreached,
    cityChangeOrders,
    cityChangeBreached,
    nonCityChangeBreached,
    distinctDeliveryDays: byDay.size,
  };
}

export function computeCityMetrics(list: EnrichedOrder[]): CityMetric[] {
  const map = new Map<
    string,
    {
      total: number;
      delivered: number;
      returned: number;
      lost: number;
      breached: number;
      agingSum: number;
      cityChange: number;
    }
  >();

  for (const o of list) {
    const entry = map.get(o.delivery_city) ?? {
      total: 0,
      delivered: 0,
      returned: 0,
      lost: 0,
      breached: 0,
      agingSum: 0,
      cityChange: 0,
    };
    entry.total++;
    if (o.order_status === 'Delivery') entry.delivered++;
    else if (o.order_status === 'Return') entry.returned++;
    else if (o.order_status === 'Lost') entry.lost++;
    if (o.sla_breached) entry.breached++;
    if (o.has_city_change) entry.cityChange++;
    entry.agingSum += o.aging_hours;
    map.set(o.delivery_city, entry);
  }

  return Array.from(map.entries())
    .map(([city, e]) => ({
      city,
      totalOrders: e.total,
      delivered: e.delivered,
      returned: e.returned,
      lost: e.lost,
      successRate: (e.delivered / e.total) * 100,
      returnRate: (e.returned / e.total) * 100,
      lostRate: (e.lost / e.total) * 100,
      slaBreached: e.breached,
      slaBreachRate: (e.breached / e.total) * 100,
      avgAgingHours: e.agingSum / e.total,
      cityChangeCount: e.cityChange,
    }))
    .sort((a, b) => b.totalOrders - a.totalOrders);
}

export function computeDriverMetrics(list: EnrichedOrder[], includeZeroOrders = false): DriverMetric[] {
  const map = new Map<
    number,
    {
      total: number;
      delivered: number;
      returned: number;
      lost: number;
      breached: number;
      agingSum: number;
    }
  >();

  for (const o of list) {
    const entry = map.get(o.delivery_man_id) ?? {
      total: 0,
      delivered: 0,
      returned: 0,
      lost: 0,
      breached: 0,
      agingSum: 0,
    };
    entry.total++;
    if (o.order_status === 'Delivery') entry.delivered++;
    else if (o.order_status === 'Return') entry.returned++;
    else if (o.order_status === 'Lost') entry.lost++;
    if (o.sla_breached) entry.breached++;
    entry.agingSum += o.aging_hours;
    map.set(o.delivery_man_id, entry);
  }

  const results: DriverMetric[] = [];
  for (const dm of deliveryMen) {
    const e = map.get(dm.id);
    if (!e && !includeZeroOrders) continue;
    const total = e?.total ?? 0;
    const delivered = e?.delivered ?? 0;
    const returned = e?.returned ?? 0;
    const lost = e?.lost ?? 0;
    const breached = e?.breached ?? 0;
    const agingSum = e?.agingSum ?? 0;
    const tenureDays = daysBetweenDates(MAX_DELIVERY_DATE, dm.joining_date);
    const returnRatio = total ? (returned / total) * 100 : 0;

    results.push({
      id: dm.id,
      name: dm.name,
      working_area: dm.working_area,
      joining_date: dm.joining_date.slice(0, 10),
      tenureDays,
      totalOrders: total,
      delivered,
      returned,
      lost,
      successRate: total ? (delivered / total) * 100 : 0,
      returnRatio,
      slaBreached: breached,
      slaBreachRate: total ? (breached / total) * 100 : 0,
      avgAgingHours: total ? agingSum / total : 0,
      isHighRisk: tenureDays > 30 && returnRatio > 20,
    });
  }

  return results.sort((a, b) => b.totalOrders - a.totalOrders);
}

function getIsoWeekKey(dateStr: string): { key: string; label: string } {
  const d = new Date(Date.parse(dateStr + 'T00:00:00Z'));
  // Start of week (Monday)
  const day = d.getUTCDay();
  const diff = (day === 0 ? -6 : 1) - day;
  const monday = new Date(d.getTime() + diff * 86400000);
  const key = monday.toISOString().slice(0, 10);
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const label = `Wk ${monthNames[monday.getUTCMonth()]} ${monday.getUTCDate()}`;
  return { key, label };
}

function formatShortDate(dateStr: string): string {
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const [, m, d] = dateStr.split('-');
  return `${monthNames[Number(m) - 1]} ${Number(d)}`;
}

export function computeTimeSeries(
  list: EnrichedOrder[],
  granularity: 'daily' | 'weekly'
): TimeSeriesPoint[] {
  const map = new Map<
    string,
    { label: string; total: number; delivered: number; returned: number; lost: number; breached: number }
  >();

  for (const o of list) {
    const { key, label } =
      granularity === 'daily'
        ? { key: o.delivery_date_only, label: formatShortDate(o.delivery_date_only) }
        : getIsoWeekKey(o.delivery_date_only);

    const entry = map.get(key) ?? {
      label,
      total: 0,
      delivered: 0,
      returned: 0,
      lost: 0,
      breached: 0,
    };
    entry.total++;
    if (o.order_status === 'Delivery') entry.delivered++;
    else if (o.order_status === 'Return') entry.returned++;
    else if (o.order_status === 'Lost') entry.lost++;
    if (o.sla_breached) entry.breached++;
    map.set(key, entry);
  }

  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, e]) => ({
      date,
      label: e.label,
      total: e.total,
      delivered: e.delivered,
      returned: e.returned,
      lost: e.lost,
      successRate: Number(((e.delivered / e.total) * 100).toFixed(1)),
      returnRatio: Number(((e.returned / e.total) * 100).toFixed(1)),
      slaBreachRate: Number(((e.breached / e.total) * 100).toFixed(1)),
    }));
}

export function computeAgingDistribution(list: EnrichedOrder[]): AgingBucket[] {
  const defs = [
    { bucket: '0–12h', min: 0, max: 12 },
    { bucket: '12–24h', min: 12, max: 24 },
    { bucket: '24–36h', min: 24, max: 36 },
    { bucket: '36–48h', min: 36, max: 48 },
    { bucket: '48–72h', min: 48, max: 72 },
    { bucket: '72h+', min: 72, max: Infinity },
  ];

  return defs.map((d) => {
    let withinSla = 0;
    let breachedSla = 0;
    for (const o of list) {
      if (o.aging_hours >= d.min && o.aging_hours < d.max) {
        if (o.sla_breached) breachedSla++;
        else withinSla++;
      }
    }
    return {
      bucket: d.bucket,
      withinSla,
      breachedSla,
      total: withinSla + breachedSla,
    };
  });
}

export function computeRouteMetrics(list: EnrichedOrder[]): RouteMetric[] {
  const map = new Map<
    string,
    {
      pickup_city: string;
      delivery_city: string;
      route_type: 'Same-City' | 'Inter-City';
      total: number;
      delivered: number;
      returned: number;
      breached: number;
      agingSum: number;
    }
  >();

  for (const o of list) {
    const key = `${o.pickup_city} → ${o.delivery_city}`;
    const entry = map.get(key) ?? {
      pickup_city: o.pickup_city,
      delivery_city: o.delivery_city,
      route_type: o.route_type,
      total: 0,
      delivered: 0,
      returned: 0,
      breached: 0,
      agingSum: 0,
    };
    entry.total++;
    if (o.order_status === 'Delivery') entry.delivered++;
    else if (o.order_status === 'Return') entry.returned++;
    if (o.sla_breached) entry.breached++;
    entry.agingSum += o.aging_hours;
    map.set(key, entry);
  }

  return Array.from(map.entries())
    .map(([route, e]) => ({
      route,
      pickup_city: e.pickup_city,
      delivery_city: e.delivery_city,
      route_type: e.route_type,
      totalOrders: e.total,
      delivered: e.delivered,
      returned: e.returned,
      successRate: (e.delivered / e.total) * 100,
      slaBreachRate: (e.breached / e.total) * 100,
      avgAgingHours: e.agingSum / e.total,
    }))
    .sort((a, b) => b.totalOrders - a.totalOrders);
}

// ============================================================================
// CANONICAL SQL ASSESSMENT RESULTS (Task 1 — verified 100% consistent)
// ============================================================================

export function getSqlQ1Summary() {
  return computeKpis(enrichedOrders);
}

export function getSqlQ2RepeatCustomers(): RepeatCustomerRow[] {
  const map = new Map<number, { count: number; delivered: number; returned: number }>();
  for (const o of enrichedOrders) {
    if (o.delivery_date_only >= LATEST_7D_START_DATE && o.delivery_date_only <= MAX_DELIVERY_DATE) {
      const entry = map.get(o.customer_id) ?? { count: 0, delivered: 0, returned: 0 };
      entry.count++;
      if (o.order_status === 'Delivery') entry.delivered++;
      if (o.order_status === 'Return') entry.returned++;
      map.set(o.customer_id, entry);
    }
  }
  return Array.from(map.entries())
    .filter(([, e]) => e.count > 1)
    .map(([customerId, e]) => {
      const c = customerById.get(customerId);
      return {
        customer_id: customerId,
        customer_name: c?.name ?? `Customer #${customerId}`,
        registered_city: c?.registered_city ?? 'Unknown',
        order_count: e.count,
        delivered_count: e.delivered,
        returned_count: e.returned,
      };
    })
    .sort((a, b) => b.order_count - a.order_count || a.customer_id - b.customer_id);
}

export function getSqlQ3LocationMismatches(): LocationMismatchRow[] {
  const map = new Map<
    number,
    {
      registered_city: string;
      latestDeliveryCity: string;
      latestTimestamp: string;
      cities: Set<string>;
      count: number;
    }
  >();

  for (const o of enrichedOrders) {
    if (!o.location_mismatch) continue;
    const existing = map.get(o.customer_id);
    if (!existing) {
      map.set(o.customer_id, {
        registered_city: o.registered_city,
        latestDeliveryCity: o.delivery_city,
        latestTimestamp: o.order_delivery_date,
        cities: new Set([o.delivery_city]),
        count: 1,
      });
    } else {
      existing.count++;
      existing.cities.add(o.delivery_city);
      if (o.order_delivery_date > existing.latestTimestamp) {
        existing.latestTimestamp = o.order_delivery_date;
        existing.latestDeliveryCity = o.delivery_city;
      }
    }
  }

  return Array.from(map.entries())
    .map(([customerId, e]) => {
      const c = customerById.get(customerId);
      return {
        customer_id: customerId,
        customer_name: c?.name ?? `Customer #${customerId}`,
        registered_city: e.registered_city,
        delivery_city: e.latestDeliveryCity,
        all_mismatched_cities: Array.from(e.cities).sort(),
        mismatched_order_count: e.count,
      };
    })
    .sort((a, b) => a.customer_id - b.customer_id);
}

export function getSqlQ4TopDeliveryMenByCity(): TopCityDriverRow[] {
  const byCity = new Map<string, Map<number, number>>();
  for (const o of enrichedOrders) {
    if (o.order_status !== 'Delivery') continue;
    const cityMap = byCity.get(o.delivery_city) ?? new Map<number, number>();
    cityMap.set(o.delivery_man_id, (cityMap.get(o.delivery_man_id) ?? 0) + 1);
    byCity.set(o.delivery_city, cityMap);
  }

  const rows: TopCityDriverRow[] = [];
  for (const city of Array.from(byCity.keys()).sort()) {
    const entries = Array.from(byCity.get(city)!.entries())
      .map(([dmId, count]) => ({
        dmId,
        name: deliveryManById.get(dmId)?.name ?? `Driver #${dmId}`,
        count,
      }))
      .sort((a, b) => b.count - a.count || a.dmId - b.dmId);

    let rank = 1;
    entries.forEach((item, idx) => {
      if (idx > 0 && item.count < entries[idx - 1].count) {
        rank = idx + 1;
      }
      if (rank <= 3) {
        rows.push({
          delivery_city: city,
          delivery_man_id: item.dmId,
          delivery_man_name: item.name,
          delivered_orders: item.count,
          city_rank: rank,
        });
      }
    });
  }
  return rows;
}

export function getSqlQ5HighReturnDrivers(): DriverMetric[] {
  return computeDriverMetrics(enrichedOrders, true)
    .filter((d) => d.isHighRisk)
    .sort((a, b) => b.returnRatio - a.returnRatio || b.totalOrders - a.totalOrders);
}

export function getSqlQ6CityChangeOrders(): CityChangeOrderRow[] {
  return enrichedOrders
    .filter((o) => o.has_city_change)
    .map((o) => ({
      order_id: o.order_id,
      city_change_reason: o.city_change_reason ?? 'Unknown',
      city_change_route: o.city_change_route ?? '',
      pickup_city: o.pickup_city,
      delivery_city: o.delivery_city,
      final_order_status: o.order_status,
      order_aging_hours: o.aging_hours,
      sla_limit_hours: o.sla_limit_hours,
      sla_breached: o.sla_breached,
    }))
    .sort((a, b) => b.order_aging_hours - a.order_aging_hours || a.order_id - b.order_id);
}

export function computeCityChangeReasons(list: EnrichedOrder[]) {
  const counts = new Map<string, { reason: string; total: number; breached: number; returned: number }>();
  for (const o of list) {
    if (!o.has_city_change) continue;
    const reason = o.city_change_reason ?? 'Unknown';
    const entry = counts.get(reason) ?? { reason, total: 0, breached: 0, returned: 0 };
    entry.total++;
    if (o.sla_breached) entry.breached++;
    if (o.order_status === 'Return') entry.returned++;
    counts.set(reason, entry);
  }
  return Array.from(counts.values()).sort((a, b) => b.total - a.total);
}

export function computeHoldBreakdown(list: EnrichedOrder[]) {
  let cityChangeHolds = 0;
  let unreachableHolds = 0;
  let cleanOrders = 0;
  for (const o of list) {
    if (o.has_city_change) cityChangeHolds++;
    if (o.has_unreachable_hold) unreachableHolds++;
    if (o.hold_count === 0) cleanOrders++;
  }
  return { cityChangeHolds, unreachableHolds, cleanOrders };
}

export function exportOrdersToCsv(list: EnrichedOrder[]): string {
  const headers = [
    'order_id',
    'order_status',
    'customer_id',
    'customer_name',
    'registered_city',
    'delivery_man_id',
    'delivery_man_name',
    'pickup_city',
    'delivery_city',
    'route_type',
    'order_pickup_date',
    'order_delivery_date',
    'aging_hours',
    'sla_limit_hours',
    'sla_breached',
    'has_city_change',
    'city_change_reason',
  ];
  const escape = (val: string | number | boolean | null) => {
    const s = val === null ? '' : String(val);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = list.map((o) =>
    [
      o.order_id,
      o.order_status,
      o.customer_id,
      o.customer_name,
      o.registered_city,
      o.delivery_man_id,
      o.delivery_man_name,
      o.pickup_city,
      o.delivery_city,
      o.route_type,
      o.order_pickup_date,
      o.order_delivery_date,
      o.aging_hours,
      o.sla_limit_hours,
      o.sla_breached ? 'Yes' : 'No',
      o.has_city_change ? 'Yes' : 'No',
      o.city_change_reason,
    ]
      .map(escape)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

