export type OrderStatus = 'Delivery' | 'Return' | 'Lost';

export interface CustomerRecord {
  id: number;
  name: string;
  address: string;
  area: string;
  zone: string;
  registered_city: string;
}

export interface DeliveryManRecord {
  id: number;
  name: string;
  working_area: string;
  joining_date: string;
}

export interface OrderRecord {
  order_id: number;
  order_status: OrderStatus;
  customer_id: number;
  delivery_man_id: number;
  pickup_city: string;
  delivery_city: string;
  order_pickup_date: string;
  order_delivery_date: string;
}

export interface OrderLogRecord {
  id: number;
  order_id: number;
  current_status: string;
  description: string;
  city: string;
  log_creation_time: string;
  log_update_time: string;
}

export interface EnrichedOrder extends OrderRecord {
  customer_name: string;
  customer_address: string;
  registered_city: string;
  location_mismatch: boolean;
  delivery_man_name: string;
  delivery_man_area: string;
  delivery_man_joining_date: string;
  pickup_date_only: string;
  delivery_date_only: string;
  aging_hours: number;
  sla_limit_hours: 24 | 48;
  route_type: 'Same-City' | 'Inter-City';
  sla_breached: boolean;
  has_city_change: boolean;
  city_change_reason: string | null;
  city_change_route: string | null;
  has_unreachable_hold: boolean;
  hold_count: number;
}

export interface DashboardFilters {
  dateFrom: string;
  dateTo: string;
  deliveryCity: string;
  pickupCity: string;
  status: 'All' | OrderStatus;
  slaStatus: 'All' | 'Within SLA' | 'SLA Breached';
  cityChange: 'All' | 'Yes' | 'No';
}

export interface KpiSummary {
  totalOrders: number;
  deliveredOrders: number;
  returnedOrders: number;
  lostOrders: number;
  deliverySuccessRate: number;
  returnRate: number;
  avgDailyReturnRatio: number;
  lostRate: number;
  slaBreachedOrders: number;
  slaMetOrders: number;
  slaBreachRate: number;
  slaComplianceRate: number;
  avgAgingHours: number;
  sameCityOrders: number;
  interCityOrders: number;
  sameCityBreached: number;
  interCityBreached: number;
  cityChangeOrders: number;
  cityChangeBreached: number;
  nonCityChangeBreached: number;
  distinctDeliveryDays: number;
}

export interface CityMetric {
  city: string;
  totalOrders: number;
  delivered: number;
  returned: number;
  lost: number;
  successRate: number;
  returnRate: number;
  lostRate: number;
  slaBreached: number;
  slaBreachRate: number;
  avgAgingHours: number;
  cityChangeCount: number;
}

export interface DriverMetric {
  id: number;
  name: string;
  working_area: string;
  joining_date: string;
  tenureDays: number;
  totalOrders: number;
  delivered: number;
  returned: number;
  lost: number;
  successRate: number;
  returnRatio: number;
  slaBreached: number;
  slaBreachRate: number;
  avgAgingHours: number;
  isHighRisk: boolean; // tenure > 30 days && returnRatio > 20%
}

export interface TimeSeriesPoint {
  date: string;
  label: string;
  total: number;
  delivered: number;
  returned: number;
  lost: number;
  successRate: number;
  returnRatio: number;
  slaBreachRate: number;
}

export interface AgingBucket {
  bucket: string;
  withinSla: number;
  breachedSla: number;
  total: number;
}

export interface RouteMetric {
  route: string;
  pickup_city: string;
  delivery_city: string;
  route_type: 'Same-City' | 'Inter-City';
  totalOrders: number;
  delivered: number;
  returned: number;
  successRate: number;
  slaBreachRate: number;
  avgAgingHours: number;
}

export interface RepeatCustomerRow {
  customer_id: number;
  customer_name: string;
  registered_city: string;
  order_count: number;
  delivered_count: number;
  returned_count: number;
}

export interface LocationMismatchRow {
  customer_id: number;
  customer_name: string;
  registered_city: string;
  delivery_city: string;
  all_mismatched_cities: string[];
  mismatched_order_count: number;
}

export interface TopCityDriverRow {
  delivery_city: string;
  delivery_man_id: number;
  delivery_man_name: string;
  delivered_orders: number;
  city_rank: number;
}

export interface CityChangeOrderRow {
  order_id: number;
  city_change_reason: string;
  city_change_route: string;
  pickup_city: string;
  delivery_city: string;
  final_order_status: OrderStatus;
  order_aging_hours: number;
  sla_limit_hours: 24 | 48;
  sla_breached: boolean;
}

