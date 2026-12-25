// A number is shown only once it is big enough to mean something.
const MIN_REAL_COUNT = 25;
const MIN_REVIEWS_FOR_PERCENT = 10;

// Rounds down so "1,230+" is always true.
function toSafeCount(value) {
  const n = Math.max(0, Math.floor(Number(value) || 0));
  return n >= 100 ? Math.floor(n / 10) * 10 : n;
}

function buildStats({ deliveredOrders, customers, reviewCount, positiveReviewCount }) {
  const stats = [];
  if (deliveredOrders >= MIN_REAL_COUNT) {
    stats.push({ label: 'Orders delivered', value: `${toSafeCount(deliveredOrders).toLocaleString('en-PK')}+` });
  }
  if (customers >= MIN_REAL_COUNT) {
    stats.push({ label: 'Customers served', value: `${toSafeCount(customers).toLocaleString('en-PK')}+` });
  }
  if (reviewCount >= MIN_REVIEWS_FOR_PERCENT) {
    stats.push({ label: 'Positive reviews', value: `${Math.round((positiveReviewCount / reviewCount) * 100)}%` });
  }
  return stats;
}

export default function StoreHighlights({
  deliveredOrders = 0,
  customers = 0,
  reviewCount = 0,
  positiveReviewCount = 0,
  storeName,
}) {
  const stats = buildStats({ deliveredOrders, customers, reviewCount, positiveReviewCount });

  return (
    <section className="border-y border-border bg-card py-8 md:py-10">
      <div className="store-container flex flex-col gap-6 md:flex-row md:items-center md:justify-between md:gap-12">
        <div className="max-w-xl">
          <h2 className="type-section text-foreground">Why choose {storeName}?</h2>
          <p className="mt-2 text-sm text-muted-foreground md:text-base">
            Kitchenware, gadgets and home essentials delivered across Pakistan, with Cash on Delivery and WhatsApp support from a real team.
          </p>
        </div>
        {stats.length > 0 ? (
          <dl className="flex shrink-0 divide-x divide-border">
            {stats.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse px-5 first:pl-0 last:pr-0 md:px-8">
                <dt className="text-xs text-muted-foreground md:text-sm">{stat.label}</dt>
                <dd className="type-page text-primary tabular-nums">{stat.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
    </section>
  );
}
