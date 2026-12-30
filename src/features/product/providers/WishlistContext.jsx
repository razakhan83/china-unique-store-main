'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useSession } from 'next-auth/react';

import { postMetaEvent } from '@/features/analytics/analytics-client-tracking';
import { addToWishlistAction, mergeWishlistAction, removeFromWishlistAction } from '@/features/product/product-actions';

/**
 * The wishlist lives in a small store instead of React state, so a heart only re-renders
 * when its own product changes. Guests are saved in localStorage; signed-in shoppers on
 * the server, and a guest list is merged into the account at sign-in.
 */

const GUEST_IDS_KEY = 'china_unique_guest_wishlist';
const GUEST_ITEMS_KEY = 'china_unique_guest_wishlist_items';
const EMPTY_STATE = { ids: [], idSet: new Set(), items: [], isLoading: false };

// The default is used where there is no provider, such as the product preview in the admin.
const WishlistContext = createContext({
  store: { getState: () => EMPTY_STATE, subscribe: () => () => {} },
  toggleWishlist: async () => ({ success: false, isWishlisted: false }),
});

function getItemId(product) {
  return String(product?._id || product?.id || product?.slug || '').trim();
}

function readStoredArray(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readGuestWishlist() {
  const ids = readStoredArray(GUEST_IDS_KEY).map((id) => String(id).trim()).filter(Boolean);
  return {
    ids,
    idSet: new Set(ids),
    items: readStoredArray(GUEST_ITEMS_KEY),
    isLoading: false,
  };
}

function saveGuestWishlist({ ids, items }) {
  try {
    localStorage.setItem(GUEST_IDS_KEY, JSON.stringify(ids));
    localStorage.setItem(GUEST_ITEMS_KEY, JSON.stringify(items));
  } catch (error) {
    console.error('Failed to save wishlist to local storage', error);
  }
}

function clearGuestWishlist() {
  localStorage.removeItem(GUEST_IDS_KEY);
  localStorage.removeItem(GUEST_ITEMS_KEY);
}

function withProduct(state, itemId, product) {
  const { ids, items } = withoutProduct(state, itemId);
  const nextIds = [itemId, ...ids];
  const saved = { ...product, _id: itemId, id: product.id || itemId, slug: product.slug || itemId };
  return { ...state, ids: nextIds, idSet: new Set(nextIds), items: [saved, ...items] };
}

function withoutProduct(state, itemId) {
  const nextIds = state.ids.filter((id) => id !== itemId);
  return {
    ...state,
    ids: nextIds,
    idSet: new Set(nextIds),
    items: state.items.filter((item) => getItemId(item) !== itemId),
  };
}

async function fetchWishlist() {
  const response = await fetch('/api/wishlist', { cache: 'no-store' });
  return response.json();
}

/** Turns the answer of a wishlist request or action into the state kept in the store. */
async function readWishlist(request) {
  const result = await request;
  if (!result?.success) throw new Error(result?.error || 'Wishlist request failed');

  const ids = Array.isArray(result.data?.ids) ? result.data.ids : [];
  return {
    ids,
    idSet: new Set(ids),
    items: Array.isArray(result.data?.items) ? result.data.items : [],
    isLoading: false,
  };
}

function trackAddToWishlist(product, itemId) {
  const eventId = crypto.randomUUID?.() ?? `${Date.now()}-${itemId}`;
  const customData = {
    content_ids: [itemId],
    content_name: product.Name || product.name || 'Product',
    content_type: 'product',
    value: Number(product.discountedPrice ?? product.Price ?? product.price ?? 0),
    currency: 'PKR',
  };

  window.fbq?.('track', 'AddToWishlist', customData, { eventID: eventId });
  postMetaEvent({
    eventName: 'AddToWishlist',
    eventId,
    eventSourceUrl: window.location.href,
    customData,
  });
}

function createWishlistStore() {
  let state = typeof window === 'undefined' ? EMPTY_STATE : readGuestWishlist();
  const listeners = new Set();

  return {
    getState: () => state,
    setState(nextState) {
      state = nextState;
      listeners.forEach((notify) => notify());
    },
    subscribe(notify) {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
  };
}

export function WishlistProvider({ children }) {
  const { status } = useSession();
  const [store] = useState(createWishlistStore);
  const isSignedIn = status === 'authenticated';

  useEffect(() => {
    if (status === 'loading') return undefined;

    if (!isSignedIn) {
      // Guest state was already read when the store initialized; avoid re-reading and notifying every card.
      return undefined;
    }

    const guest = readGuestWishlist();
    let ignore = false;
    store.setState({ ...store.getState(), isLoading: true });

    const request = guest.ids.length > 0
      ? readWishlist(mergeWishlistAction(guest.ids)).then((saved) => {
          clearGuestWishlist();
          return saved;
        })
      : readWishlist(fetchWishlist());

    request
      .catch((error) => {
        console.error('Failed to load wishlist', error);
        return guest;
      })
      .then((nextState) => {
        if (!ignore) store.setState(nextState);
      });

    return () => {
      ignore = true;
    };
  }, [isSignedIn, status, store]);

  const toggleWishlist = useCallback(
    async (product) => {
      const itemId = getItemId(product);
      if (!itemId) return { success: false, isWishlisted: false };

      const before = store.getState();
      const wasSaved = before.idSet.has(itemId);
      const toggled = wasSaved ? withoutProduct(before, itemId) : withProduct(before, itemId, product);
      store.setState(toggled);

      if (!isSignedIn) {
        saveGuestWishlist(toggled);
      } else {
        try {
          store.setState(await readWishlist(wasSaved ? removeFromWishlistAction(itemId) : addToWishlistAction(itemId)));
        } catch (error) {
          console.error('Failed to update wishlist', error);
          const current = store.getState();
          store.setState(wasSaved ? withProduct(current, itemId, product) : withoutProduct(current, itemId));
          return { success: false, isWishlisted: wasSaved };
        }
      }

      if (!wasSaved) trackAddToWishlist(product, itemId);
      return { success: true, isWishlisted: !wasSaved };
    },
    [isSignedIn, store],
  );

  const value = useMemo(() => ({ store, toggleWishlist }), [store, toggleWishlist]);

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

function useWishlistState(select) {
  const { store } = useContext(WishlistContext);
  return useSyncExternalStore(
    store.subscribe,
    () => select(store.getState()),
    () => select(EMPTY_STATE),
  );
}

export function useWishlistToggle() {
  return useContext(WishlistContext).toggleWishlist;
}

/** True when this product is saved. O(1) Set lookup; re-renders only when that changes. */
export function useIsWishlisted(product) {
  const itemId = getItemId(product);
  return useWishlistState((state) => state.idSet.has(itemId));
}

export function useWishlistItems() {
  return useWishlistState((state) => state.items);
}

export function useWishlistCount() {
  return useWishlistState((state) => state.ids.length);
}

export function useIsWishlistLoading() {
  return useWishlistState((state) => state.isLoading);
}
