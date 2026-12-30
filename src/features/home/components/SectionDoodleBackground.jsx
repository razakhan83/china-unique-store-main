import { getCategoryFamily } from '@/features/category/category-family';

// Four motifs per family, each drawn in a 48 x 48 box with the same 1.5 stroke and round ends.
const MOTIFS = {
  brand: [
    'M11 17h26l2 22a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3zM18 23v-9a6 6 0 0 1 12 0v9',
    'M24 9c1.5 10 5 13.5 15 15-10 1.5-13.5 5-15 15-1.5-10-5-13.5-15-15 10-1.5 13.5-5 15-15z',
    'M8 18h32v7H8zM11 25h26v15H11zM24 18v22M24 18c-8 0-10-9-5-9 3 0 5 5 5 9zM24 18c8 0 10-9 5-9-3 0-5 5-5 9z',
    'M25 8h13a2 2 0 0 1 2 2v13L25 38a3 3 0 0 1-4 0L10 27a3 3 0 0 1 0-4zM33 12.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5z',
  ],
  kitchen: [
    'M10 21h28v14a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5zM7 21h34M13 21c1-5 5-7 11-7s10 2 11 7M24 14v-4M21 10h6M10 27H5.5M38 27h4.5',
    'M24 28c-7-4-9-9-9-13a9 9 0 0 1 18 0c0 4-2 9-9 13zM24 28c-3-5-4-9-4-13 0-5 2-9 4-9s4 4 4 9c0 4-1 8-4 13zM22 28h4v13a2 2 0 0 1-4 0z',
    'M15 23v19M15 23c-4 0-6-4-6-8.5S11 6 15 6s6 4 6 8.5-2 8.5-6 8.5zM28 6v8a5 5 0 0 0 10 0V6M33 6v36',
    'M13 18h22a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM11 22H6a2 2 0 0 0 0 4h5M37 22h5a2 2 0 0 1 0 4h-5',
  ],
  stationery: [
    'M19 13h10v20l-5 9-5-9zM19 33h10M19 13V9a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v4M24 18v10',
    'M14 7h20a2 2 0 0 1 2 2v30a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM9 14h6M9 21h6M9 28h6M9 35h6M21 16h9M21 22h6',
    'M31 15v18a7 7 0 0 1-14 0V14a5 5 0 0 1 10 0v18a2.5 2.5 0 0 1-5 0V17',
    'M8 18h32a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM12 18v4M18 18v7M24 18v4M30 18v7M36 18v4',
  ],
  decor: [
    'M17 8h14l6 15H11zM24 23v15M15 41c0-2 4-3 9-3s9 1 9 3zM31 23v6',
    'M19 25h10M20 25c0 4-5 5-5 10 0 4 3 7 6 7h6c3 0 6-3 6-7 0-5-5-6-5-10M24 25V11M24 18c-5 0-7-3-7-7 5 0 7 3 7 7zM24 14c0-4 2-7 7-7 0 5-3 7-7 7z',
    'M9 9h30v30H9zM15 15h18v18H15zM15 29l6-6 5 5 3-2 4 3M28 19.5h.01',
    'M24 8a16 16 0 1 0 0 32 16 16 0 1 0 0-32zM24 15v9l6 4M24 11.5v.01M36.5 24h.01M24 36.5v.01M11.5 24h.01',
  ],
  drinkware: [
    'M20 6h8v5h-8zM20 11c0 4-4 5-4 10v17a4 4 0 0 0 4 4h8a4 4 0 0 0 4-4V21c0-5-4-6-4-10M16 25h16M16 33h16',
    'M10 21h21v14a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5zM31 25h3a5 5 0 0 1 0 10h-3M17 15c-2-3 2-5 0-8M25 15c-2-3 2-5 0-8',
    'M13 17h22l-3 23a2 2 0 0 1-2 2H18a2 2 0 0 1-2-2zM11 17h26M25 17l3-11h6M14.5 27h19',
    'M14 22h20c4 5 4 11 0 17a3 3 0 0 1-2 1H16a3 3 0 0 1-2-1c-4-6-4-12 0-17zM11 29c-5 0-3-6-7-7M37 25c7-1 8 9 0 10M16 22c1-4 4-6 8-6s7 2 8 6M24 16v-3',
  ],
  beauty: [
    'M17 25h14v16H17zM20 25v-6h8v6M20 19v-7l8-5v12M17 31h14',
    'M24 5a11.5 11.5 0 1 0 0 23 11.5 11.5 0 1 0 0-23zM22 28v13a2 2 0 0 0 4 0V28M18 17a6 6 0 0 1 5-6',
    'M16 21h16a3 3 0 0 1 3 3v15a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3V24a3 3 0 0 1 3-3zM21 21v-5h6v5M24 16v-6M17 13c0-2 1-3 3-3h8M18 31h12',
    'M20 21h8v5h-8zM21 26h6v13a3 3 0 0 1-6 0zM20 21c-2-6-1-11 4-15 5 4 6 9 4 15M24 12v5',
  ],
  tech: [
    'M9 28v-3a15 15 0 0 1 30 0v3M9 27h3a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3 5 5 0 0 1-5-5v-5a2 2 0 0 1 2-2zM39 27h-3a3 3 0 0 0-3 3v6a3 3 0 0 0 3 3 5 5 0 0 0 5-5v-5a2 2 0 0 0-2-2z',
    'M17 6h14a3 3 0 0 1 3 3v30a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3zM22 11h4M21 37h6',
    'M16 17h16v7a8 8 0 0 1-16 0zM20 17V8M28 17V8M24 32v3a5 5 0 0 1-10 0c0-3-2-4-6-4',
    'M18 32c0-5-5-7-5-14a11 11 0 0 1 22 0c0 7-5 9-5 14zM19 37h10M21 41h6M20 19l4 4 4-4M24 23v9',
  ],
  toys: [
    'M9 23h30v16H9zM13 23v-5h8v5M27 23v-5h8v5M9 31h30',
    'M24 14a13 13 0 1 0 0 26 13 13 0 1 0 0-26zM12.5 21a5.5 5.5 0 1 1 6-7M35.5 21a5.5 5.5 0 1 0-6-7M19.5 25v.01M28.5 25v.01M20 31c1 3 7 3 8 0',
    'M24 5l12 14-12 16-12-16zM24 5v30M12 19h24M24 35c5 3-4 4 0 8',
    'M24 8a16 16 0 1 0 0 32 16 16 0 1 0 0-32zM10 17c9 4 19 4 28 0M10 31c9-4 19-4 28 0',
  ],
  bath: [
    'M17 25h12a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3V28a3 3 0 0 1 3-3zM19 25v-7h8v7M17 18V9h11a4 4 0 0 1 4 4v5zM17 13h-5M8 9H7M8 13H6M8 17H7',
    'M13 23a11 11 0 0 1 22 0zM24 12V6h11M18 28v4M24 29v5M30 28v4M18 37v2M24 39v2M30 37v2',
    'M10 27h28a5 5 0 0 1 0 12H10a5 5 0 0 1 0-12zM15 33h18M17 14a4 4 0 1 0 0 8 4 4 0 1 0 0-8zM29 8a5 5 0 1 0 0 10 5 5 0 1 0 0-10z',
    'M8 23c0-5 6-8 16-8s16 3 16 8v3H8zM12 26v9M18 26v9M24 26v9M30 26v9M36 26v9',
  ],
  storage: [
    'M8 17l16-8 16 8v16l-16 8-16-8zM8 17l16 8 16-8M24 25v16',
    'M8 21h32l-4 19H12zM14 21c1-8 5-12 10-12s9 4 10 12M18 27v7M24 27v7M30 27v7',
    'M24 19L6 32a2 2 0 0 0 1 4h34a2 2 0 0 0 1-4zM24 19v-3c4-1 5-3 4-6s-8-3-8 1',
    'M14 8h20v6H14zM16 14c-3 2-4 4-4 7v15a5 5 0 0 0 5 5h14a5 5 0 0 0 5-5V21c0-3-1-5-4-7M18 24h12v8H18z',
  ],
  travel: [
    'M12 16h24a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3V19a3 3 0 0 1 3-3zM18 16v-6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v6M16 16v24M32 16v24',
    'M24 10L6 39h36zM24 23l-8 16M24 23l8 16M24 10l3-4M24 10l-3-4',
    'M24 8a16 16 0 1 0 0 32 16 16 0 1 0 0-32zM30 18l-4 8-8 4 4-8z',
    'M7 25a17 17 0 0 1 34 0zM24 8V5M24 25v12a4 4 0 0 0 8 0M18 25c0-8 2-13 6-17 4 4 6 9 6 17',
  ],
};

// Half-drop repeat: every second column sits half a step lower, and the pairs swap places
// across the tile so the same motif never lines up. Nothing crosses the edge of the tile.
const PLACES = [
  [0, 0, 0, -8], [1, 0, 96, 6],
  [2, 96, 48, 8], [3, 96, 144, -10],
  [1, 192, 0, -6], [0, 192, 96, 8],
  [3, 288, 48, 10], [2, 288, 144, -8],
];

const TILE_CACHE = new Map();

function getFamilyTileDataUri(family) {
  if (TILE_CACHE.has(family)) return TILE_CACHE.get(family);
  const paths = MOTIFS[family] || MOTIFS.brand;
  const body = PLACES.map(([motif, x, y, turn]) => {
    const d = paths[motif] || paths[0];
    return `<g transform="translate(${x + 24} ${y}) rotate(${turn} 24 24)"><path d="${d}"/></g><circle cx="${x + 48}" cy="${(y + 72) % 192}" r="1.5"/>`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="384" height="192" viewBox="0 0 384 192" fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const uri = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  TILE_CACHE.set(family, uri);
  return uri;
}

/** A tiled line drawing for the category, in the brand color. Fills the nearest positioned parent and
 *  fades out at its top and bottom. */
export default function SectionDoodleBackground({ categoryLabel = '' }) {
  const label = String(categoryLabel || '').toLowerCase();
  const family = getCategoryFamily(label);
  const tileMask = getFamilyTileDataUri(family);

  return (
    <div aria-hidden="true" className="section-tint-pattern pointer-events-none absolute inset-0 size-full overflow-hidden">
      <div
        className="size-full bg-primary opacity-10"
        style={{
          maskImage: tileMask,
          WebkitMaskImage: tileMask,
          maskRepeat: 'repeat',
          WebkitMaskRepeat: 'repeat',
          maskSize: '384px 192px',
          WebkitMaskSize: '384px 192px',
        }}
      />
    </div>
  );
}
