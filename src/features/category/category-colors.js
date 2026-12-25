// ── Category color palettes ──────────────────────────────────────────────────
// Eight pale fills around the brand green, for categories without a color of their own.
// The admin color picker offers the `hex` values, so they stay plain hex.
// ─────────────────────────────────────────────────────────────────────────────

const PALETTES = [
  // 0 – Mint
  {
    bg: 'bg-[#e6f3ee]',
    style: { backgroundColor: '#e6f3ee' },
    text: 'text-primary',
    badge: 'bg-primary-soft text-primary border-primary/20',
    border: 'border-border',
    accent: 'var(--color-primary)',
    hex: '#e6f3ee',
  },
  // 1 – Pale sage
  {
    bg: 'bg-[#eef4ee]',
    style: { backgroundColor: '#eef4ee' },
    text: 'text-primary',
    badge: 'bg-primary-soft text-primary border-primary/20',
    border: 'border-border',
    accent: 'var(--color-primary)',
    hex: '#eef4ee',
  },
  // 2 – Frosted mint
  {
    bg: 'bg-[#dff0e9]',
    style: { backgroundColor: '#dff0e9' },
    text: 'text-primary',
    badge: 'bg-primary-soft text-primary border-primary/20',
    border: 'border-border',
    accent: 'var(--color-primary)',
    hex: '#dff0e9',
  },
  // 3 – Mist
  {
    bg: 'bg-[#f0f5f3]',
    style: { backgroundColor: '#f0f5f3' },
    text: 'text-primary',
    badge: 'bg-primary-soft text-primary border-primary/20',
    border: 'border-border',
    accent: 'var(--color-primary)',
    hex: '#f0f5f3',
  },
  // 4 – Soft leaf
  {
    bg: 'bg-[#e9f4ea]',
    style: { backgroundColor: '#e9f4ea' },
    text: 'text-primary',
    badge: 'bg-primary-soft text-primary border-primary/20',
    border: 'border-border',
    accent: 'var(--color-primary)',
    hex: '#e9f4ea',
  },
  // 5 – Off-white
  {
    bg: 'bg-[#f5f9f7]',
    style: { backgroundColor: '#f5f9f7' },
    text: 'text-primary',
    badge: 'bg-primary-soft text-primary border-primary/20',
    border: 'border-border',
    accent: 'var(--color-primary)',
    hex: '#f5f9f7',
  },
  // 6 – Eucalyptus
  {
    bg: 'bg-[#e2efe9]',
    style: { backgroundColor: '#e2efe9' },
    text: 'text-primary',
    badge: 'bg-primary-soft text-primary border-primary/20',
    border: 'border-border',
    accent: 'var(--color-primary)',
    hex: '#e2efe9',
  },
  // 7 – Stone
  {
    bg: 'bg-[#edf2ef]',
    style: { backgroundColor: '#edf2ef' },
    text: 'text-primary',
    badge: 'bg-primary-soft text-primary border-primary/20',
    border: 'border-border',
    accent: 'var(--color-primary)',
    hex: '#edf2ef',
  },
];

// Named overrides — these guarantee a consistent colour for well-known categories
const CATEGORY_COLOR_MAP = {
  'kitchen accessories': PALETTES[0],
  'kitchen':             PALETTES[0],
  'kitchenware':         PALETTES[0],
  'home decor':          PALETTES[1],
  'home & living':       PALETTES[1],
  'health & beauty':     PALETTES[2],
  'beauty':              PALETTES[6],
  'personal care':       PALETTES[2],
  'fashion':             PALETTES[3],
  'clothing':            PALETTES[3],
  'apparel':             PALETTES[3],
  'stationery':          PALETTES[4],
  'office':              PALETTES[4],
  'toys & games':        PALETTES[4],
  'kids':                PALETTES[4],
  'electronics':         PALETTES[5],
  'gadgets':             PALETTES[5],
  'tech':                PALETTES[5],
  'sports & fitness':    PALETTES[7],
  'sports':              PALETTES[7],
  'pet supplies':        PALETTES[0],
  'automotive':          PALETTES[7],
  'tools':               PALETTES[7],
  'gifts':               PALETTES[6],
  'accessories':         PALETTES[3],
  'storage':             PALETTES[5],
  'lighting':            PALETTES[4],
  'baby':                PALETTES[2],
};

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return Math.abs(hash);
}

/** Returns a colour palette for a given category name.
 *  Falls back to a hash-based palette for unknown categories
 *  so every category still gets a distinct, consistent colour. */
export function getCategoryColor(categoryName) {
  if (!categoryName) return PALETTES[0];

  const key = categoryName.toLowerCase().trim();
  if (CATEGORY_COLOR_MAP[key]) return CATEGORY_COLOR_MAP[key];

  return PALETTES[hashString(key) % PALETTES.length];
}

/** Returns a colour palette by array position (0, 1, 2 …).
 *  Use this when you want guaranteed alternating colors regardless of
 *  category name — e.g. home page sections where the Nth section
 *  should always get the Nth palette color. */
export function getCategoryColorByIndex(index) {
  return PALETTES[Math.abs(index) % PALETTES.length];
}

