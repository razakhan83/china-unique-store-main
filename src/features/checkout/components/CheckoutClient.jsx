'use client';

import { withKeys } from '@/lib/withKeys';
import { scrollBehavior } from '@/lib/motion';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useCallback, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronLeft } from 'lucide-react';
import { toast } from 'sonner';

import { validateCouponAction } from '@/features/coupon/coupon-actions';
import { getLastOrderDetailsAction, submitOrderAction } from '@/features/order/order-actions';

import CartLineItem from '@/features/cart/components/CartLineItem';
import OrderSuccessModal from '@/features/checkout/components/OrderSuccessModal';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import StoreLogo from '@/components/StoreLogo';
import {
  Combobox,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
} from '@/components/ui/combobox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty';
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useCartActions, useCartItems } from '@/features/cart/providers/CartContext';
import { PAKISTAN_CITIES } from '@/lib/cities';
import { trackInitiateCheckoutEvent, trackPurchaseEvent } from '@/features/analytics/analytics-client-tracking';
import { getPrimaryProductImage } from '@/features/product/product-images';
import { cn } from '@/lib/utils';
import { calculateCheckoutPricing } from '@/features/order/order-checkout-pricing';
import { formatPrice, getSellingPrice } from '@/features/product/product-pricing';
import { createWhatsAppUrl } from '@/lib/whatsapp';
import styles from '@/features/checkout/components/CheckoutClient.module.css';

const PRIORITY_CITY_KEYS = ['karachi', 'lahore', 'islamabad', 'hyderabad'];
const INITIAL_CITY_COUNT = PRIORITY_CITY_KEYS.length;
const SEARCH_RESULTS_LIMIT = 24;
const CHECKOUT_PROFILE_STORAGE_KEY = 'china_unique_items_checkout_profile_v1';
const CHECKOUT_SUCCESS_STORAGE_KEY = 'china_unique_items_checkout_success_v1';

const CHECKOUT_NAME_MAX = 30;
const CHECKOUT_ADDRESS_MIN = 5;
const CHECKOUT_ADDRESS_MAX = 250;
const CHECKOUT_NAME_PATTERN = /^[A-Za-z][A-Za-z .'-]*$/;

function isCheckoutName(value) {
  const clean = String(value || '').trim();
  return clean.length >= 2 && clean.length <= CHECKOUT_NAME_MAX && CHECKOUT_NAME_PATTERN.test(clean);
}

function isCheckoutAddress(value) {
  const length = String(value || '').trim().length;
  return length >= CHECKOUT_ADDRESS_MIN && length <= CHECKOUT_ADDRESS_MAX;
}

function createIdempotencyKey() {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `idemp_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function normalizeCitySearchValue(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

const POLICY_LINKS = [
  { href: '/refund-policy', label: 'Refund policy' },
  { href: '/shipping-policy', label: 'Shipping' },
  { href: '/privacy-policy', label: 'Privacy policy' },
  { href: '/terms-of-service', label: 'Terms of service' },
  { href: '/contact-us', label: 'Contact' },
];

/** A labelled input or textarea with its error, and a check mark once the value is valid. */
function CheckoutField({ control: Control = Input, id, label, error, isValid = false, className, ...props }) {
  return (
    <Field data-invalid={error ? 'true' : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="relative">
        <Control
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          {...props}
          className={cn('block', isValid && 'pr-10', className)}
        />
        {isValid ? (
          <Check className="pointer-events-none absolute top-3.5 right-3.5 size-4 text-success" strokeWidth={2.5} aria-hidden />
        ) : null}
      </div>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </Field>
  );
}

function formatCityLabel(city) {
  return city
    .toLowerCase()
    .split(' ')
    .map((word) => {
      if (!word) return word;
      if (word.startsWith('(') || word.includes('.')) return word.toUpperCase();
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

const CITY_OPTIONS = Array.from(new Map(PAKISTAN_CITIES.map((city) => [city.toLowerCase(), city])).values())
  .map((city) => ({
    value: formatCityLabel(city),
    label: formatCityLabel(city),
    sortKey: normalizeCitySearchValue(city),
  }))
  .sort((left, right) => {
    const leftPriority = PRIORITY_CITY_KEYS.indexOf(left.sortKey);
    const rightPriority = PRIORITY_CITY_KEYS.indexOf(right.sortKey);
    const normalizedLeftPriority = leftPriority === -1 ? Number.MAX_SAFE_INTEGER : leftPriority;
    const normalizedRightPriority = rightPriority === -1 ? Number.MAX_SAFE_INTEGER : rightPriority;

    if (normalizedLeftPriority !== normalizedRightPriority) {
      return normalizedLeftPriority - normalizedRightPriority;
    }

    return left.label.localeCompare(right.label, 'en-PK');
  });

const CITY_BY_NAME = new Map();
for (const city of CITY_OPTIONS) {
  const key = normalizeCitySearchValue(city.value);
  if (!CITY_BY_NAME.has(key)) CITY_BY_NAME.set(key, city);
}

function readCachedCheckoutProfile() {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(CHECKOUT_PROFILE_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (error) {
    console.error('Failed to read cached checkout profile', error);
    return null;
  }
}

async function safeReadJson(response) {
  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch (error) {
    console.error('Failed to parse JSON response', error);
    return null;
  }
}

function mergeCheckoutProfile(previous, nextProfile = {}, options = {}) {
  const { overwriteEmail = false } = options;

  return {
    ...previous,
    fullName: previous.fullName || nextProfile.name || nextProfile.fullName || '',
    phone: previous.phone || nextProfile.phone || '',
    email: overwriteEmail
      ? nextProfile.email || previous.email || ''
      : previous.email || nextProfile.email || '',
    city: previous.city || nextProfile.city || '',
    address: previous.address || nextProfile.address || nextProfile.addressOnly || '',
    landmark: previous.landmark || nextProfile.landmark || '',
  };
}

function persistGuestOrder(order) {
  if (typeof window === 'undefined' || !order?.orderId) return;

  try {
    const existingGuestOrders = JSON.parse(window.localStorage.getItem('guest_orders') || '[]');
    const newGuestOrder = {
      orderId: order.orderId,
      secureToken: order.secureToken || '',
      items: order.items || [],
      timestamp: Date.now(),
    };
    const updated = [newGuestOrder, ...existingGuestOrders.filter((o) => o.orderId !== order.orderId)].slice(0, 20);
    window.localStorage.setItem('guest_orders', JSON.stringify(updated));
  } catch (guestErr) {
    console.error('Failed to store guest order in localStorage', guestErr);
  }
}

function clearStoredSuccessfulOrder() {
  if (typeof window === 'undefined') return;

  try {
    window.sessionStorage.removeItem(CHECKOUT_SUCCESS_STORAGE_KEY);
  } catch (error) {
    console.error('Failed to clear checkout success state', error);
  }
}

function PaymentOption({ value, label, selected, onSelect, children }) {
  return (
    <div className={cn('rounded-lg border', selected ? 'border-primary bg-primary-soft' : 'border-field bg-card')}>
      <label className={cn('flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold', !selected && 'hover:bg-muted')}>
        <input
          type="radio"
          name="paymentMethod"
          id={`payment-${value}`}
          value={value}
          checked={selected}
          onChange={() => onSelect(value)}
          className="size-4 shrink-0 accent-primary"
        />
        {label}
      </label>
      {selected ? children : null}
    </div>
  );
}

function TotalRow({ label, note, children }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-muted-foreground">
        {label}
        {note ? <span className="block text-xs">{note}</span> : null}
      </dt>
      <dd className="shrink-0 font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

// ─── Order summary, shared by the two phone placements and the desktop panel ───
function OrderSummaryContent({
  cart,
  pricing,
  appliedCoupon,
  couponCodeInput,
  setCouponCodeInput,
  couponError,
  setCouponError,
  couponLoading,
  handleApplyCoupon,
  handleRemoveCoupon,
  handleRequestRemove,
  handleQuantityDecrease,
  handleQuantityIncrease,
}) {
  const {
    subtotal,
    shipping,
    total,
    isFreeShipping,
    isCitySelected,
    isKarachi,
    discountAmount,
  } = pricing;
  // The summary is on the page more than once, so its ids must differ.
  const couponId = useId();

  let deliveryNote = 'Calculated by city';
  if (isFreeShipping) deliveryNote = 'Free delivery promotion applied';
  else if (isCitySelected) deliveryNote = isKarachi ? 'Karachi standard delivery' : 'Delivery outside Karachi';

  return (
    <div>
      <ul className="divide-y divide-border">
        {withKeys(cart, (item) => item.id).map(({ item, key }) => (
          <li key={key} className="first:-mt-4">
            <CartLineItem
              item={item}
              onDecrease={handleQuantityDecrease}
              onIncrease={handleQuantityIncrease}
              onRemove={handleRequestRemove}
            />
          </li>
        ))}
      </ul>

      <div className="border-y border-border py-4">
        {appliedCoupon ? (
          <div className="flex min-h-11 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-sm font-semibold">{appliedCoupon.code}</span>
              <Badge variant="success">Applied</Badge>
            </div>
            <Button
              type="button"
              variant="ghost"
              onClick={handleRemoveCoupon}
              aria-label="Remove discount code"
              className="-mr-4 text-muted-foreground"
            >
              Remove
            </Button>
          </div>
        ) : (
          <form onSubmit={handleApplyCoupon} className="flex gap-2">
            <Input
              id={couponId}
              aria-label="Discount code"
              aria-invalid={Boolean(couponError)}
              aria-describedby={couponError ? `${couponId}-error` : undefined}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="Discount code"
              value={couponCodeInput}
              onChange={(e) => {
                setCouponCodeInput(e.target.value.toUpperCase());
                setCouponError('');
              }}
              className="flex-1"
            />
            <Button type="submit" variant="outline" loading={couponLoading} disabled={!couponCodeInput.trim()}>
              Apply
            </Button>
          </form>
        )}
        {couponError ? <p id={`${couponId}-error`} role="alert" className="mt-2 text-sm text-destructive">{couponError}</p> : null}
      </div>

      <dl className="flex flex-col gap-3 py-4 text-sm">
        <TotalRow label="Subtotal">{formatPrice(subtotal)}</TotalRow>
        {discountAmount > 0 ? (
          <TotalRow label={`Discount (${appliedCoupon?.code})`}>
            <span className="text-success">−{formatPrice(discountAmount)}</span>
          </TotalRow>
        ) : null}
        <TotalRow label="Delivery" note={deliveryNote}>
          {isFreeShipping ? (
            <span className="text-success">Free</span>
          ) : isCitySelected ? (
            formatPrice(shipping)
          ) : (
            <span className="font-normal text-muted-foreground">Select city</span>
          )}
        </TotalRow>
        {pricing.taxAmount > 0 ? (
          <TotalRow label={`Sales tax (${pricing.taxRatePercent}%)`} note="Standard store tax">
            {formatPrice(pricing.taxAmount)}
          </TotalRow>
        ) : null}
      </dl>

      <div className="border-t border-border pt-4">
        <div className="flex items-baseline justify-between gap-4">
          <span className="text-base font-semibold">Total</span>
          <span className="text-xl font-bold tabular-nums">{formatPrice(total)}</span>
        </div>
        {!isCitySelected && !isFreeShipping ? (
          <p className="mt-0.5 text-xs text-muted-foreground">Delivery is added once you choose a city</p>
        ) : null}
      </div>
    </div>
  );
}

export default function CheckoutClient({ settings, skeleton }) {
  const router = useRouter();
  const openSignIn = () => router.push('/auth/signin?callbackUrl=%2Fcheckout');
  const { data: session, status } = useSession();
  const { cart, isInitialized } = useCartItems();
  const { clearCart, addToCart, removeFromCart, updateQuantity } = useCartActions();
  const [itemToRemove, setItemToRemove] = useState(null);
  const [isRemoveModalOpen, setIsRemoveModalOpen] = useState(false);

  const handleRequestRemove = (item) => {
    setItemToRemove(item);
    setIsRemoveModalOpen(true);
  };

  const handleConfirmRemove = () => {
    if (itemToRemove) {
      removeFromCart(itemToRemove);
      toast.success(`${itemToRemove.Name || itemToRemove.name || 'Item'} removed from order`);
    }
    setIsRemoveModalOpen(false);
    setItemToRemove(null);
  };

  const handleQuantityDecrease = (item) => {
    if (item.quantity <= 1) {
      handleRequestRemove(item);
    } else {
      updateQuantity(item, item.quantity - 1);
    }
  };

  const handleQuantityIncrease = (item) => {
    updateQuantity(item, item.quantity + 1);
  };

  const hasHydratedCachedProfile = useRef(false);
  const [saveInfo, setSaveInfo] = useState(true);
  const [mobileOrderOpen, setMobileOrderOpen] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    city: '',
    address: '',
    landmark: '',
    instructions: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [orderState, setOrderState] = useState({ orderId: '', whatsappUrl: '' });
  const hasTrackedCheckoutView = useRef(false);
  const [citySearch, setCitySearch] = useState('');
  const submissionLockRef = useRef(false);
  const [initialKey] = useState(createIdempotencyKey);
  const idempotencyKeyRef = useRef(initialKey);

  useEffect(() => {
    clearStoredSuccessfulOrder();
  }, []);

  const [couponCodeInput, setCouponCodeInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');
  const isCodAllowed = settings?.codEnabled !== false;
  // Bank Deposit is offered only when it is switched on AND account details exist,
  // the same rule the server applies in submitOrderAction.
  const isBankDepositAvailable =
    settings?.bankDepositEnabled === true && String(settings?.bankDepositAccountDetails || '').trim().length > 0;
  const [paymentMethod, setPaymentMethod] = useState(isCodAllowed ? 'cod' : (isBankDepositAvailable ? 'bank' : 'cod'));

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.__addToCart = addToCart;
    }
    return () => {
      if (typeof window !== 'undefined') {
        delete window.__addToCart;
      }
    };
  }, [addToCart]);

  // Must run before hydration below, so the first render cannot overwrite saved details.
  useEffect(() => {
    if (!hasHydratedCachedProfile.current || !saveInfo) return;

    try {
      window.localStorage.setItem(
        CHECKOUT_PROFILE_STORAGE_KEY,
        JSON.stringify({
          fullName: formData.fullName,
          phone: formData.phone,
          email: formData.email,
          city: formData.city,
          address: formData.address,
          landmark: formData.landmark,
        }),
      );
    } catch (error) {
      console.error('Failed to persist checkout profile', error);
    }
  }, [
    formData.address,
    formData.city,
    formData.email,
    formData.fullName,
    formData.landmark,
    formData.phone,
    saveInfo,
  ]);

  useEffect(() => {
    if (hasHydratedCachedProfile.current) return;

    const cachedProfile = readCachedCheckoutProfile();
    if (cachedProfile) {
      setFormData((prev) => mergeCheckoutProfile(prev, cachedProfile));
    }

    hasHydratedCachedProfile.current = true;
  }, []);

  const userEmail = session?.user?.email;
  const userName = session?.user?.name;
  useEffect(() => {
    if (status !== 'authenticated') return;
    const controller = new AbortController();
    const syncData = async () => {

      const profileRequest = fetch('/api/user/settings', { cache: 'no-store', signal: controller.signal })
        .then(async (res) => (res.ok ? safeReadJson(res) : null))
        .then((settingsRes) => {
          if (controller.signal.aborted || !settingsRes) return;

          setFormData((prev) =>
            mergeCheckoutProfile(
              {
                ...prev,
                email: prev.email || userEmail || '',
              },
              {
                ...settingsRes,
                name: settingsRes?.name || userName || '',
                email: settingsRes?.email || userEmail || '',
              },
              { overwriteEmail: true },
            )
          );
        });

      const lastOrderRequest = getLastOrderDetailsAction().then((lastOrder) => {
        if (controller.signal.aborted || !lastOrder?.success) return;

        setFormData((prev) => mergeCheckoutProfile(prev, lastOrder));
      });

      await Promise.allSettled([profileRequest, lastOrderRequest]);
    };

    syncData();
    return () => controller.abort();
  }, [userName, userEmail, status]);

  const subtotal = useMemo(
    () =>
      cart.reduce((total, item) => {
        return total + getSellingPrice(item) * item.quantity;
      }, 0),
    [cart]
  );

  const selectedCity =
    CITY_BY_NAME.get(normalizeCitySearchValue(formData.city)) ?? null;
  const deferredCitySearch = useDeferredValue(citySearch);
  const normalizedCitySearch = normalizeCitySearchValue(deferredCitySearch);
  const visibleCityOptions = useMemo(() => {
    if (!normalizedCitySearch) {
      return CITY_OPTIONS.filter((city) => PRIORITY_CITY_KEYS.includes(city.sortKey)).slice(0, INITIAL_CITY_COUNT);
    }

    return CITY_OPTIONS.filter((city) => city.sortKey.includes(normalizedCitySearch)).slice(0, SEARCH_RESULTS_LIMIT);
  }, [normalizedCitySearch]);

  const hasFreeDeliveryProduct = useMemo(
    () => cart.some((item) => Boolean(item?.isFreeDelivery)),
    [cart]
  );

  const pricing = calculateCheckoutPricing({
    subtotal,
    city: formData.city,
    settings,
    appliedCoupon,
    hasFreeDeliveryProduct,
    items: cart,
  });
  const { total } = pricing;

  useEffect(() => {
    if (hasTrackedCheckoutView.current || cart.length === 0) return;
    trackInitiateCheckoutEvent({ cart, total });
    hasTrackedCheckoutView.current = true;
  }, [cart, total]);

  const abandonedSnapshotRef = useRef(null);
  const lastAbandonedPayloadRef = useRef('');
  useEffect(() => {
    abandonedSnapshotRef.current = {
      phone: formData.phone,
      name: formData.fullName,
      email: formData.email,
      city: formData.city,
      address: formData.address,
      landmark: formData.landmark,
      items: cart,
      totalAmount: pricing.total,
    };
  }, [formData, cart, pricing.total]);

  const syncAbandonedCart = useCallback(() => {
    const snapshot = abandonedSnapshotRef.current;
    if (!snapshot || !Array.isArray(snapshot.items) || snapshot.items.length === 0) return;

    const phone = String(snapshot.phone || '').replace(/\s+/g, '');
    if (!/^03\d{9}$/.test(phone)) return;

    const payload = {
      phone,
      name: snapshot.name,
      email: snapshot.email,
      city: snapshot.city,
      address: snapshot.address,
      landmark: snapshot.landmark,
      items: snapshot.items,
      totalAmount: snapshot.totalAmount,
    };
    const serialized = JSON.stringify(payload);
    if (serialized === lastAbandonedPayloadRef.current) return;
    lastAbandonedPayloadRef.current = serialized;

    fetch('/api/cart/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: serialized,
      keepalive: true,
    }).catch(() => {
      if (lastAbandonedPayloadRef.current === serialized) {
        lastAbandonedPayloadRef.current = '';
      }
    });
  }, []);

  useEffect(() => {
    const phone = String(formData.phone || '').replace(/\s+/g, '');
    if (!/^03\d{9}$/.test(phone) || cart.length === 0) return undefined;
    const timer = setTimeout(syncAbandonedCart, 400);
    return () => clearTimeout(timer);
  }, [formData.phone, cart.length, syncAbandonedCart]);

  useEffect(() => {
    const onPageHide = () => syncAbandonedCart();
    window.addEventListener('pagehide', onPageHide);
    return () => window.removeEventListener('pagehide', onPageHide);
  }, [syncAbandonedCart]);

  const debounceTimersRef = useRef({});

  const isNameValid = useMemo(() => isCheckoutName(formData.fullName), [formData.fullName]);

  const isPhoneValid = useMemo(() => {
    const clean = formData.phone.replace(/\s+/g, '');
    return /^03\d{9}$/.test(clean);
  }, [formData.phone]);

  const isAddressValid = useMemo(() => isCheckoutAddress(formData.address), [formData.address]);

  function validateFieldOnBlurOrDebounce(fieldName, rawValue) {
    const val = (rawValue ?? formData[fieldName] ?? '').trim();
    if (!val) return; // Don't show premature errors on blank inputs until user leaves or submits

    if (fieldName === 'fullName') {
      if (/\d/.test(val)) {
        setErrors((prev) => ({ ...prev, fullName: 'Use letters only, without numbers.' }));
      } else if (!CHECKOUT_NAME_PATTERN.test(val)) {
        setErrors((prev) => ({ ...prev, fullName: 'Use English letters only (A-Z).' }));
      } else if (val.length < 2) {
        setErrors((prev) => ({ ...prev, fullName: 'Enter at least 2 letters.' }));
      } else if (val.length > CHECKOUT_NAME_MAX) {
        setErrors((prev) => ({ ...prev, fullName: 'Use 30 characters or fewer.' }));
      } else {
        setErrors((prev) => ({ ...prev, fullName: '' }));
      }
    }

    if (fieldName === 'phone') {
      const clean = val.replace(/\s+/g, '');
      if (!clean.startsWith('03')) {
        setErrors((prev) => ({ ...prev, phone: 'Start the number with 03, for example 03001234567.' }));
      } else if (clean.length !== 11 || !/^\d+$/.test(clean)) {
        setErrors((prev) => ({ ...prev, phone: 'Enter all 11 digits, for example 03001234567.' }));
      } else {
        setErrors((prev) => ({ ...prev, phone: '' }));
      }
    }

    if (fieldName === 'address') {
      if (val.length < 5) {
        setErrors((prev) => ({ ...prev, address: 'Enter your complete address (at least 5 characters).' }));
      } else if (val.length > CHECKOUT_ADDRESS_MAX) {
        setErrors((prev) => ({ ...prev, address: 'Use 250 characters or fewer.' }));
      } else {
        setErrors((prev) => ({ ...prev, address: '' }));
      }
    }
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));

    // Instant clear if input becomes valid
    if (name === 'fullName' && isCheckoutName(value)) {
      setErrors((prev) => ({ ...prev, fullName: '' }));
    } else if (name === 'phone' && /^03\d{9}$/.test(value.replace(/\s+/g, ''))) {
      setErrors((prev) => ({ ...prev, phone: '' }));
    } else if (name === 'address' && isCheckoutAddress(value)) {
      setErrors((prev) => ({ ...prev, address: '' }));
    }

    // Debounced caution error check after user stops typing
    if (debounceTimersRef.current[name]) {
      clearTimeout(debounceTimersRef.current[name]);
    }
    debounceTimersRef.current[name] = setTimeout(() => {
      validateFieldOnBlurOrDebounce(name, value);
    }, 900);
  }

  function handleBlur(event) {
    const { name, value } = event.target;
    if (debounceTimersRef.current[name]) {
      clearTimeout(debounceTimersRef.current[name]);
    }
    validateFieldOnBlurOrDebounce(name, value);
    if (name === 'address') syncAbandonedCart();
  }

  function validateForm() {
    const nextErrors = {};
    const missingFields = [];

    const cleanName = formData.fullName.trim();
    if (!cleanName) {
      nextErrors.fullName = 'Enter your full name.';
      missingFields.push('Full name');
    } else if (!isCheckoutName(cleanName)) {
      nextErrors.fullName = 'Enter your name in English letters, up to 30 characters.';
      missingFields.push('Full name');
    }
    
    const cleanPhone = formData.phone.replace(/\s+/g, '');
    if (!cleanPhone) {
      nextErrors.phone = 'Enter your phone number.';
      missingFields.push('Phone number');
    } else if (!/^03\d{9}$/.test(cleanPhone)) {
      nextErrors.phone = 'Enter an 11-digit number, for example 03001234567.';
      missingFields.push('Phone number');
    }

    const cleanAddress = formData.address.trim();
    if (!cleanAddress) {
      nextErrors.address = 'Enter your complete address.';
      missingFields.push('Complete address');
    } else if (cleanAddress.length < CHECKOUT_ADDRESS_MIN || cleanAddress.length > CHECKOUT_ADDRESS_MAX) {
      nextErrors.address = 'Use between 5 and 250 characters for the address.';
      missingFields.push('Complete address (up to 250 characters)');
    }

    if (!formData.city.trim()) {
      nextErrors.city = 'Choose your city.';
      missingFields.push('City');
    }

    setErrors(nextErrors);

    if (missingFields.length > 0) {
      toast.error('Check these details', {
        description: missingFields.join(' • '),
        duration: 4500,
      });

      // Automatically scroll smoothly to the first missing field
      const firstFieldId = nextErrors.fullName ? 'fullName' : nextErrors.phone ? 'phone' : nextErrors.address ? 'address' : 'city';
      const element = document.getElementById(firstFieldId);
      if (element) {
        element.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
        element.focus?.({ preventScroll: true });
      }
      return false;
    }

    return true;
  }

  async function handleApplyCoupon(e) {
    e.preventDefault();
    if (!couponCodeInput.trim()) {
      setCouponError('Enter a discount code.');
      return;
    }

    setCouponLoading(true);
    setCouponError('');

    try {
      const res = await validateCouponAction(
        couponCodeInput,
        subtotal,
        formData.email || session?.user?.email || '',
        formData.phone || ''
      );

      if (res.success) {
        setAppliedCoupon(res.coupon);
        setCouponCodeInput('');
      } else {
        setCouponError(res.error || 'This discount code is not valid.');
      }
    } catch (error) {
      setCouponError('Unable to check this code. Check your connection and try again.');
    } finally {
      setCouponLoading(false);
    }
  }

  function handleRemoveCoupon() {
    setAppliedCoupon(null);
    setCouponError('');
  }

  function handleModalClose() {
    clearStoredSuccessfulOrder();
    idempotencyKeyRef.current = createIdempotencyKey();
    setOrderState({ orderId: '', whatsappUrl: '' });
    router.push('/');
  }

  function handlePlaceOrder(event) {
    event?.preventDefault?.();
    if (submissionLockRef.current || submitting || !isInitialized || !validateForm() || cart.length === 0) return;

    submissionLockRef.current = true;
    setSubmitting(true);
    setErrors((previous) => ({ ...previous, submit: '' }));

    const orderPayload = {
      customerEmail: formData.email,
      customerName: formData.fullName,
      customerPhone: formData.phone,
      customerAddress: formData.address,
      customerCity: formData.city,
      customerAddressOnly: formData.address,
      landmark: formData.landmark,
      notes: formData.instructions,
      updateProfile: true,
      paymentMethod,
      totalAmount: total,
      whatsappNumber: settings.whatsappNumber,
      couponCode: appliedCoupon?.code,
      items: cart.map((item) => ({
        productId: item.id || item._id || item.slug,
        slug: item.slug,
        packLabel: item.packLabel || '',
        variantId: item.variantId || '',
        variantName: item.variantName || '',
        name: item.Name || item.name,
        price: item.discountedPrice != null ? item.discountedPrice : item.Price || item.price,
        quantity: item.quantity,
        image: getPrimaryProductImage(item)?.url || '',
      })),
    };

    (async () => {
      let placed = false;
      try {
        let result = await submitOrderAction({
          ...orderPayload,
          idempotencyKey: idempotencyKeyRef.current,
        });

        if (result?.success && result.duplicate && !(result.orderRecordId && result.secureToken)) {
          idempotencyKeyRef.current = createIdempotencyKey();
          result = await submitOrderAction({
            ...orderPayload,
            idempotencyKey: idempotencyKeyRef.current,
          });
        }

        if (!result?.success || !result.orderId || (result.duplicate && !(result.orderRecordId && result.secureToken))) {
          setErrors((previous) => ({
            ...previous,
            submit: result?.error || 'Unable to place the order. Check your connection and try again.',
          }));
          return;
        }

        placed = true;
        trackPurchaseEvent({ orderId: result.orderId, cart, total: result.totalAmount || total });
        idempotencyKeyRef.current = createIdempotencyKey();
        persistGuestOrder(result);
        setOrderState(result);
        clearCart();
      } catch (error) {
        setErrors((previous) => ({
          ...previous,
          submit: error.message || 'Unable to place the order. Check your connection and try again.',
        }));
      } finally {
        if (!placed) {
          submissionLockRef.current = false;
          setSubmitting(false);
        }
      }
    })();
  }

  // The message sits above the button, which phones keep fixed on screen, so bring it into view.
  const submitErrorRef = useRef(null);
  useEffect(() => {
    if (errors.submit) submitErrorRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
  }, [errors.submit]);

  // ─── Loading / empty states ────────────────────────────────────────────────

  if (!isInitialized && !orderState.orderId) {
    return skeleton;
  }

  if (cart.length === 0 && !orderState.orderId) {
    return (
      <section className="flex min-h-[60vh] items-center justify-center px-4">
        <Empty className="max-w-md border-0">
          <EmptyHeader>
            <Image
              src="/undraw_empty-cart_574u.svg"
              alt=""
              width={150}
              height={150}
              className="mb-2 h-auto w-[150px] select-none"
              preload
            />
            <EmptyTitle role="heading" aria-level={1}><span className="type-section">Your cart is empty</span></EmptyTitle>
            <EmptyDescription>
              Browse our kitchenware and home finds, and add what you like.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button size="lg" onClick={() => router.push('/products')}>
              Continue shopping
            </Button>
          </EmptyContent>
        </Empty>
      </section>
    );
  }

  if (orderState.orderId) {
    return (
      <div className="min-h-[90vh] bg-muted">
        <OrderSuccessModal
          isOpen={!!orderState.orderId}
          onClose={handleModalClose}
          orderId={orderState.orderId}
          paymentMethod={orderState.paymentMethod}
          whatsappUrl={orderState.whatsappUrl}
        />
      </div>
    );
  }

  const summaryProps = {
    cart,
    pricing,
    appliedCoupon,
    couponCodeInput,
    setCouponCodeInput,
    couponError,
    setCouponError,
    couponLoading,
    handleApplyCoupon,
    handleRemoveCoupon,
    handleRequestRemove,
    handleQuantityDecrease,
    handleQuantityIncrease,
  };

  return (
    <div className={cn(submitting && 'pointer-events-none')}>
      <header className="sticky top-0 z-50 border-b border-border bg-background">
        <div className="store-container relative flex h-16 items-center justify-between">
          <Button type="button" variant="ghost" onClick={() => router.back()} aria-label="Back" className="z-10 -ml-3">
            <ChevronLeft data-icon="inline-start" />
            <span className="hidden sm:inline">Back</span>
          </Button>

          <div className="absolute left-1/2 flex -translate-x-1/2 items-center justify-center">
            <StoreLogo
              storeName={settings.storeName}
              lightLogoUrl={settings.lightLogoUrl}
              darkLogoUrl={settings.darkLogoUrl}
              logoScalePercent={settings.logoScalePercent * 0.85}
              variant="light-surface"
              compact
            />
          </div>

          <h1 className="type-title z-10">Checkout</h1>
        </div>
      </header>

      {/* Order summary at the top, folded, on phones and tablets */}
      <div data-surface="muted" className="border-b border-border bg-muted lg:hidden">
        <button
          type="button"
          id="mobile-order-summary-toggle"
          className="flex min-h-14 w-full items-center justify-between gap-3 px-4 text-sm font-semibold focus-visible:-outline-offset-2 md:px-6"
          onClick={() => setMobileOrderOpen((v) => !v)}
          aria-expanded={mobileOrderOpen}
          aria-controls="mobile-order-summary"
        >
          <span className="flex items-center gap-1.5 text-primary">
            {mobileOrderOpen ? 'Hide order summary' : 'Show order summary'}
            <ChevronDown className={cn('size-4 transition-[rotate] duration-200', mobileOrderOpen && 'rotate-180')} aria-hidden />
          </span>
          <span className="text-base font-bold whitespace-nowrap tabular-nums">{formatPrice(total)}</span>
        </button>

        {mobileOrderOpen ? (
          <div id="mobile-order-summary" className="px-4 pt-4 pb-6 md:px-6">
            <OrderSummaryContent {...summaryProps} />
          </div>
        ) : null}
      </div>

      <div className={styles.checkoutShell}>
        <div className={styles.leftPanel}>
          <div className={cn(styles.leftPanelInner, 'store-fade flex flex-col gap-8')}>
            <section aria-labelledby="checkout-contact">
              <div className="mb-4 flex items-center justify-between gap-4">
                <h2 id="checkout-contact" className="type-title">Contact</h2>
                {!session?.user ? (
                  <Button type="button" variant="link" onClick={() => openSignIn()} className="-my-3 -mr-4">
                    Sign in
                  </Button>
                ) : null}
              </div>

              <CheckoutField
                id="email"
                type="email"
                name="email"
                autoComplete="email"
                spellCheck={false}
                label="Email address (optional)"
                value={formData.email}
                onChange={handleChange}
                placeholder="name@example.com"
                readOnly={!!session?.user}
                className={session?.user ? 'cursor-not-allowed bg-muted' : ''}
              />

              {!session?.user ? (
                <p className="mt-2 text-sm text-muted-foreground">Sign in for live order tracking and saved details.</p>
              ) : null}
            </section>

            <section aria-labelledby="checkout-delivery">
              <h2 id="checkout-delivery" className="type-title mb-4">Delivery</h2>

              <FieldGroup className="gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <CheckoutField
                    id="fullName"
                    name="fullName"
                    autoComplete="name"
                    spellCheck={false}
                    label="Full name"
                    maxLength={CHECKOUT_NAME_MAX}
                    value={formData.fullName}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    isValid={isNameValid}
                    aria-required
                    error={errors.fullName}
                  />
                  <CheckoutField
                    id="phone"
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    label="Phone number"
                    value={formData.phone}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    isValid={isPhoneValid}
                    placeholder="03001234567"
                    aria-required
                    error={errors.phone}
                  />
                </div>

                <CheckoutField
                  control={Textarea}
                  id="address"
                  name="address"
                  autoComplete="street-address"
                  label="Complete address"
                  maxLength={CHECKOUT_ADDRESS_MAX}
                  rows={2}
                  value={formData.address}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  isValid={isAddressValid}
                  placeholder="House or shop number, street, area"
                  aria-required
                  error={errors.address}
                  className="min-h-20 resize-none"
                />

                <Field data-invalid={errors.city ? 'true' : undefined}>
                  <FieldLabel htmlFor="city">City</FieldLabel>
                  <Combobox
                    id="city"
                    items={CITY_OPTIONS}
                    filteredItems={visibleCityOptions}
                    value={selectedCity}
                    autoHighlight="always"
                    onInputValueChange={setCitySearch}
                    onValueChange={(city) => {
                      setFormData((previous) => ({ ...previous, city: city?.value || '' }));
                      setCitySearch('');
                      if (errors.city) {
                        setErrors((previous) => ({ ...previous, city: '' }));
                      }
                    }}
                  >
                    <ComboboxInput
                      placeholder="Search for your city"
                      aria-label="City"
                      aria-required
                      aria-invalid={Boolean(errors.city)}
                      aria-describedby={errors.city ? 'city-error' : undefined}
                      showClear={Boolean(formData.city)}
                    />
                    <ComboboxContent>
                      <ComboboxList>
                        <ComboboxEmpty className="px-3 py-4">No matching city. Check the spelling.</ComboboxEmpty>
                        <ComboboxGroup>
                          <ComboboxLabel>{normalizedCitySearch ? 'Search results' : 'Main cities'}</ComboboxLabel>
                          <ComboboxCollection>
                            {(city) => (
                              <ComboboxItem key={city.value} value={city} className="min-h-11 pl-2">
                                <span className="truncate">{city.label}</span>
                              </ComboboxItem>
                            )}
                          </ComboboxCollection>
                        </ComboboxGroup>
                      </ComboboxList>
                    </ComboboxContent>
                  </Combobox>
                  <FieldError id="city-error">{errors.city}</FieldError>
                </Field>

                <div className="flex items-center gap-3">
                  <Checkbox id="save-info" checked={saveInfo} onCheckedChange={setSaveInfo} />
                  <FieldLabel htmlFor="save-info" className="-my-3 py-3 font-normal">Save this information for next time</FieldLabel>
                </div>
              </FieldGroup>
            </section>

            <FieldSet className="gap-2">
              <FieldLegend className="mb-4"><span className="type-title">Payment</span></FieldLegend>
              {isCodAllowed ? (
                <PaymentOption value="cod" label="Cash on delivery (COD)" selected={paymentMethod === 'cod'} onSelect={setPaymentMethod} />
              ) : null}
              {isBankDepositAvailable ? (
                <PaymentOption value="bank" label="Bank deposit" selected={paymentMethod === 'bank'} onSelect={setPaymentMethod}>
                  <div className="px-4 pb-4 pl-11 text-sm">
                    <p className="font-medium break-words whitespace-pre-wrap tabular-nums">{settings.bankDepositAccountDetails}</p>
                    <p className="mt-3">
                      Send payment slip to:{' '}
                      <a
                        href={createWhatsAppUrl(settings?.whatsappNumber)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-primary underline underline-offset-4"
                      >
                        {settings?.whatsappNumber}
                      </a>
                    </p>
                  </div>
                </PaymentOption>
              ) : null}

              <div className="mt-3 flex items-center gap-3">
                <Checkbox id="billing-same" defaultChecked />
                <FieldLabel htmlFor="billing-same" className="-my-3 py-3 font-normal">Use shipping address as billing address</FieldLabel>
              </div>
            </FieldSet>

            {/* Order summary again, always open, above the button on phones */}
            <section aria-labelledby="checkout-summary" className="border-t border-border pt-8 md:hidden">
              <h2 id="checkout-summary" className="type-title mb-4">Order summary</h2>
              <OrderSummaryContent {...summaryProps} />
            </section>

            <div>
              {errors.submit ? (
                <div ref={submitErrorRef}>
                  <Alert variant="destructive" className="mb-4">
                    <AlertTitle>Unable to place order</AlertTitle>
                    <AlertDescription>{errors.submit}</AlertDescription>
                  </Alert>
                </div>
              ) : null}

              {/* Hidden submit trigger for form */}
              <form onSubmit={handlePlaceOrder}>
                <button aria-label="Place order" type="submit" id="checkout-submit" className="hidden" />
              </form>

              <Button
                id="place-order-desktop"
                type="button"
                size="lg"
                className="hidden w-full lg:flex"
                onClick={() => document.getElementById('checkout-submit')?.click()}
                loading={submitting}
                disabled={!isInitialized}
              >
                {submitting ? 'Placing order…' : 'Complete order'}
              </Button>

              <nav aria-label="Store policies" className="flex flex-wrap gap-x-5 text-sm text-muted-foreground lg:mt-3">
                {POLICY_LINKS.map(({ href, label }) => (
                  <Link key={href} href={href} className="inline-flex min-h-11 items-center underline-offset-4 hover:text-foreground hover:underline">
                    {label}
                  </Link>
                ))}
              </nav>
            </div>
          </div>
        </div>

        <aside aria-label="Order summary" data-surface="muted" className={styles.rightPanel}>
          <div className={cn(styles.rightPanelInner, 'store-fade')}>
            <h2 className="type-title mb-4">Order summary</h2>
            <OrderSummaryContent {...summaryProps} />
          </div>
        </aside>
      </div>

      {/* Fixed buy bar on phones and tablets */}
      <div className={styles.mobileCheckoutBar}>
        <div className={styles.mobileCheckoutInner}>
          <div className="min-w-0">
            <span className="block text-xs text-muted-foreground">
              {pricing.isCitySelected || pricing.isFreeShipping ? 'Total' : 'Total excl. delivery'}
            </span>
            <strong className="block text-lg leading-tight font-bold tabular-nums">{formatPrice(total)}</strong>
          </div>
          <Button
            id="place-order-mobile"
            type="button"
            size="lg"
            className="min-w-44"
            onClick={() => document.getElementById('checkout-submit')?.click()}
            loading={submitting}
            disabled={!isInitialized}
          >
            {submitting ? 'Placing order…' : 'Complete order'}
          </Button>
        </div>
      </div>

      <Dialog open={isRemoveModalOpen} onOpenChange={setIsRemoveModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="pr-10">
            <DialogTitle><span className="type-title">Remove this item?</span></DialogTitle>
            <DialogDescription>It will be taken out of your order and your cart.</DialogDescription>
          </DialogHeader>

          {itemToRemove ? (
            <div className="flex items-center gap-3">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                {getPrimaryProductImage(itemToRemove)?.url ? (
                  <Image
                    src={getPrimaryProductImage(itemToRemove).url}
                    alt=""
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-semibold">{itemToRemove.Name || itemToRemove.name}</p>
                <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                  Qty: {itemToRemove.quantity} · {formatPrice(getSellingPrice(itemToRemove) * itemToRemove.quantity)}
                </p>
              </div>
            </div>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsRemoveModalOpen(false);
                setItemToRemove(null);
              }}
            >
              Keep item
            </Button>
            <Button type="button" variant="destructive" onClick={handleConfirmRemove}>
              Remove item
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
