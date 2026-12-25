// Customer-facing promises, in one place. Every page, FAQ and badge reads from here so
// the store never tells two different stories. The owner confirms these values.

// How soon after delivery a damaged or wrong item must be reported. The Refund Policy page,
// edited in the admin panel, states the same time.
export const CLAIM_WINDOW_DAYS = 7;
export const DELIVERY_DAYS_MAJOR_CITIES = '2–4';
export const DELIVERY_DAYS_OTHER_CITIES = '3–6';
export const DISPATCH_HOURS = 24;
