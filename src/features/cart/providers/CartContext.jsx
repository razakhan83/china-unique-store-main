'use client';

import { createContext, startTransition, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { trackAddToCartEvent } from '@/features/analytics/analytics-client-tracking';
import { getSellingPrice } from '@/features/product/product-pricing';

const CART_STORAGE_KEY = 'china_unique_items_cart_v2';

const CartItemsContext = createContext(null);
const CartUiContext = createContext(null);
const CartActionsContext = createContext(null);

function getCartItemId(item) {
  const suffix = item?.variantId || item?.packLabel;
  if (item?.id && suffix && typeof item.id === 'string' && item.id.endsWith(suffix)) {
    return item.id;
  }
  const baseId = item?.slug || item?._id || item?.id || item?.productId || item?.Name || item?.name;
  return suffix ? `${baseId}-${suffix}` : baseId;
}

function normalizeCartItem(item) {
  const basePrice = Number(item.Price || item.price || 0);
  const discountPercentage = Math.max(0, Number(item.discountPercentage || 0));
  const isDiscounted = item.isDiscounted === true;
  const sellingPrice = getSellingPrice(item);
  const discountedPrice = sellingPrice < basePrice
    ? sellingPrice
    : (item.discountedPrice != null ? Number(item.discountedPrice) : null);

  const packLabel = item.packLabel || '';
  const variantId = item.variantId ? String(item.variantId).trim() : '';
  const variantName = item.variantName ? String(item.variantName).trim() : '';
  const originalName = item.originalName || item.Name || item.name || 'Untitled Product';
  let finalName = originalName;
  if (packLabel && !originalName.includes(`(${packLabel})`)) {
    finalName = `${originalName} (${packLabel})`;
  } else if (variantName && !originalName.includes(`(${variantName})`)) {
    finalName = `${originalName} (${variantName})`;
  }

  const resolvedCatalogId = String(item._id || item.productId || item.id || item.slug || '').trim();

  return {
    id: getCartItemId(item),
    slug: item.slug || '',
    _id: resolvedCatalogId,
    productId: resolvedCatalogId,
    Name: finalName,
    originalName,
    packLabel,
    variantId,
    variantName,
    Price: basePrice,
    discountedPrice,
    discountPercentage,
    isDiscounted,
    isFreeDelivery: item.isFreeDelivery === true,
    Category: Array.isArray(item.Category) ? item.Category : item.Category ? [item.Category] : [],
    Images: item.Images || [],
    quantity: Math.max(1, Number(item.quantity || 1)),
  };
}

function mergeCartItems(currentCart, nextItem) {
  const existingIndex = currentCart.findIndex((item) => item.id === nextItem.id);
  if (existingIndex > -1) {
    const nextCart = [...currentCart];
    nextCart[existingIndex] = {
      ...nextCart[existingIndex],
      quantity: nextCart[existingIndex].quantity + nextItem.quantity,
    };
    return nextCart;
  }

  return [...currentCart, nextItem];
}

function saveCart(items) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ version: 2, items }));
  } catch (error) {
    console.error('Failed to persist cart to local storage', error);
  }
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const [activeCategory, setActiveCategory] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const hasReadCart = useRef(false);
  const skipNextSave = useRef(true);

  // Runs again when the browser's Back button returns to a store page that Next.js kept in memory.
  useEffect(() => {
    const isFirstRead = !hasReadCart.current;
    hasReadCart.current = true;
    let storedItems = null;
    try {
      const stored = localStorage.getItem(CART_STORAGE_KEY);
      const parsed = stored ? JSON.parse(stored) : null;
      if (Array.isArray(parsed?.items)) {
        storedItems = parsed.items.map(normalizeCartItem);
      }
    } catch (error) {
      console.error('Failed to load cart from local storage', error);
    }

    // A transition lets the rest of the page finish hydrating before the cart fills in.
    startTransition(() => {
      // Keep anything the shopper managed to add before the stored cart was first read. After that,
      // the stored cart already holds everything, so merging again would double the quantities.
      if (storedItems) setCart((added) => (isFirstRead ? added.reduce(mergeCartItems, storedItems) : storedItems));
      setIsInitialized(true);
    });
  }, []);

  useEffect(() => {
    if (!isInitialized) return;
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    saveCart(cart);
  }, [cart, isInitialized]);

  const actions = useMemo(
    () => ({
      setActiveCategory,
      setIsCartOpen,
      setIsSidebarOpen,
      openCart() {
        setIsSidebarOpen(false);
        setIsCartOpen(true);
      },
      openSidebar() {
        setIsCartOpen(false);
        setIsSidebarOpen(true);
      },
      async addToCart(product, qtyToAdd = 1, options = {}) {
        const { silent = false } = options;
        const normalized = normalizeCartItem({ ...product, quantity: qtyToAdd });
        if (!normalized.id) {
          toast.error('This item could not be added to the cart.');
          return { success: false, error: 'Invalid product' };
        }

        setCart((prev) => mergeCartItems(prev, normalized));

        try {
          const catalogProductId = String(normalized._id || normalized.productId || normalized.id || normalized.slug || '').trim();
          trackAddToCartEvent({
            productId: catalogProductId,
            name: normalized.Name,
            category: Array.isArray(normalized.Category) ? normalized.Category.join(', ') : '',
            value: getSellingPrice(normalized),
            quantity: normalized.quantity,
          });
        } catch (error) {
          console.error('Failed to track add to cart event', error);
        }

        if (!silent) {
          // One id, so adding several items in a row updates a single message instead of stacking.
          toast.success('Added to your cart', {
            id: 'cart-added',
            duration: 5000,
            action: {
              label: 'View cart',
              onClick: () => {
                setIsSidebarOpen(false);
                setIsCartOpen(true);
              },
            },
          });
        }

        return { success: true, item: normalized };
      },
      removeFromCart(product) {
        const itemId = getCartItemId(product);
        startTransition(() => {
          setCart((prev) => prev.filter((item) => item.id !== itemId));
        });
        return { success: true };
      },
      updateQuantity(product, newQuantity) {
        const itemId = getCartItemId(product);
        const safeQuantity = Math.max(0, Number(newQuantity) || 0);

        if (safeQuantity < 1) {
          const itemName = product?.Name || product?.name || 'Item';
          startTransition(() => {
            setCart((prev) => prev.filter((item) => item.id !== itemId));
          });
          // Inside the cart panel the row visibly disappears, and a message would cover its
          // close button. Elsewhere it replaces the "added" message instead of stacking on it.
          if (document.querySelector('[role="dialog"]:not([hidden])')) {
            toast.dismiss('cart-added');
          } else {
            toast.success(`${itemName} removed from cart`, { id: 'cart-added', action: undefined });
          }
          return { success: true };
        }

        startTransition(() => {
          setCart((prev) =>
            prev.map((item) =>
              item.id === itemId ? { ...item, quantity: safeQuantity } : item
            )
          );
        });
        return { success: true };
      },
      replaceCart(items) {
        const nextCart = Array.isArray(items) ? items.map(normalizeCartItem) : [];
        startTransition(() => {
          setCart(nextCart);
        });
        return { success: true, cart: nextCart };
      },
      clearCart() {
        try {
          localStorage.removeItem(CART_STORAGE_KEY);
        } catch (error) {
          console.error('Failed to clear cart from local storage', error);
          toast.error('Could not clear your cart right now.');
          return { success: false, error: 'Failed to clear cart' };
        }
        setCart([]);
        return { success: true, cart: [] };
      },
    }),
    []
  );

  const cartItemsValue = useMemo(
    () => ({
      cart,
      cartCount: cart.reduce((total, item) => total + item.quantity, 0),
      isInitialized,
    }),
    [cart, isInitialized]
  );

  const cartUiValue = useMemo(
    () => ({
      activeCategory,
      isCartOpen,
      isSidebarOpen,
    }),
    [activeCategory, isCartOpen, isSidebarOpen]
  );

  return (
    <CartActionsContext.Provider value={actions}>
      <CartUiContext.Provider value={cartUiValue}>
        <CartItemsContext.Provider value={cartItemsValue}>{children}</CartItemsContext.Provider>
      </CartUiContext.Provider>
    </CartActionsContext.Provider>
  );
}

export function useCartItems() {
  return useContext(CartItemsContext);
}

export function useCartUi() {
  return useContext(CartUiContext);
}

export function useCartActions() {
  return useContext(CartActionsContext);
}
