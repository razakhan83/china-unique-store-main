import { DEFAULT_ADMIN_FILTER_STATUS } from '@/features/order/order-status';

/** The admin orders URL as plain filter values. */
export function parseAdminOrdersSearchParams(params) {
  const search = String(params?.search || '').trim();
  const status = String(params?.status || DEFAULT_ADMIN_FILTER_STATUS).trim() || DEFAULT_ADMIN_FILTER_STATUS;
  const paymentFilter = String(params?.paymentFilter || 'all').trim();

  const isExplicitAllDates = params?.allDates === '1' || params?.startDate === 'all';
  const startDate = isExplicitAllDates ? '' : String(params?.startDate || '').trim();
  const endDate = isExplicitAllDates ? '' : String(params?.endDate || '').trim();

  const page = Math.max(1, Number(params?.page) || 1);
  const initialCreateOrder = params?.createOrder === '1';
  const isAllOrdersTab = status === 'all';
  const isDateFiltered = Boolean(startDate || endDate);
  // Every tab is paged. A date filter keeps larger pages so a day's orders can be bulk processed.
  const limit = isDateFiltered ? 200 : isAllOrdersTab ? 25 : 50;

  return { search, status, paymentFilter, startDate, endDate, page, limit, initialCreateOrder };
}
