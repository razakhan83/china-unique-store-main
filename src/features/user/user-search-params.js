/** Filters of the admin customer list, from the URL. */
export function parseAdminUsersSearchParams(params) {
  return {
    search: String(params?.search || '').trim(),
    status: String(params?.status || 'all').trim() || 'all',
    type: String(params?.type || 'customers').trim() || 'customers',
    page: Math.max(1, Number(params?.page) || 1),
  };
}
