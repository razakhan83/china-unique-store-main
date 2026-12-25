// The first match wins, so "Home gadgets" is tech and "Beauty & storage" is storage.
const FAMILIES = [
  ['brand', /\b(new|arrivals?|featured|best|top rated|special|offers?|deals?|sale)\b/],
  ['drinkware', /\b(drinkware|drinks?|bottles?|mugs?|cups?|tumblers?|flasks?)\b/],
  ['storage', /\b(storage|organi[sz]\w*|racks?|baskets?)\b/],
  ['bath', /\b(bath\w*|clean\w*|laundry|toilet|shower|soap)\b/],
  ['kitchen', /\b(kitchen\w*|dining|cook\w*|pots?|pans?|knives|knife|bak\w+)\b/],
  ['toys', /\b(toys?|kids?|games?|baby|child\w*)\b/],
  ['travel', /\b(travel|outdoors?|camping|sports?|fitness|luggage)\b/],
  ['stationery', /\b(stationery|school|office|pens?|books?|art)\b/],
  ['beauty', /\b(beauty|health|personal care|makeup|cosmetics?|skin\w*|hair)\b/],
  ['tech', /\b(tech|gadgets?|electronics?|mobile|tools?|appliances?|automotive|car)\b/],
  ['decor', /\b(home|decor\w*|living|furniture|lighting|gifts?)\b/],
];

/** The family a category belongs to. It picks the pastel (data-category-tint in theme.css) and the line drawings. */
export function getCategoryFamily(label) {
  const text = String(label || '').toLowerCase();
  return FAMILIES.find(([, words]) => words.test(text))?.[0] || 'brand';
}
