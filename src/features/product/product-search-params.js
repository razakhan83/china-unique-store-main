/** What the address of /products asks for. */
export function parseCatalogSearchParams(searchParams) {
  return {
    category: searchParams?.category || 'all',
    search: searchParams?.search || '',
    sort: searchParams?.sort || 'newest',
    price: searchParams?.price || 'all',
    inStockOnly: searchParams?.instock === 'true',
    layout: searchParams?.layout || 'grid4',
  };
}

/** What the address of /search asks for. The words are in ?q=, or ?search= in older links. */
export function parseSearchPageParams(searchParams) {
  return {
    category: searchParams?.category || 'all',
    search: String(searchParams?.q || searchParams?.search || '').trim(),
    sort: searchParams?.sort || 'newest',
    price: searchParams?.price || 'all',
    inStockOnly: searchParams?.instock === 'true',
    layout: searchParams?.layout || 'grid4',
  };
}

/** Changes with every filter, so the results start again with their placeholder. */
export const getProductFiltersKey = (filters) => JSON.stringify(filters);

const trimmed = (value, fallback = '') => String(value || fallback).trim() || fallback;
const toPage = (value) => Math.max(1, Number(value) || 1);

export function parseAdminProductsSearchParams(searchParams) {
  return {
    search: trimmed(searchParams?.search),
    status: trimmed(searchParams?.status, 'all'),
    stock: trimmed(searchParams?.stock, 'all'),
    category: trimmed(searchParams?.category, 'all'),
    sort: trimmed(searchParams?.sort, 'newest'),
    page: toPage(searchParams?.page),
  };
}

export function parseRestockSearchParams(searchParams) {
  return {
    page: toPage(searchParams?.page),
    status: searchParams?.status || 'all',
    productSearch: trimmed(searchParams?.product),
  };
}

export function parseTopProductsSearchParams(searchParams) {
  return { page: toPage(searchParams?.page) };
}
