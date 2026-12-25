// How many products are visible at each width. Keep in step with the basis classes in HomeProductSlider.
const ARROW_RANGES = [
  ['48rem <= width < 64rem', 3],
  ['64rem <= width < 80rem', 4],
  ['width >= 80rem', 5],
];

/** Arrows, and room for them in the header, only when there are more products than fit. */
function arrowsCss(range, visible) {
  const track = `.track:has(> :nth-child(${visible + 1}))`;
  return `
  @media (${range}) {
    ${track}::scroll-button(left) { content: "‹" / "Previous products"; }
    ${track}::scroll-button(right) { content: "›" / "Next products"; }
    div:has(+ .track > :nth-child(${visible + 1})) { padding-right: 5.5rem; }
  }`;
}

/**
 * Styles for the home product rows. The home page puts them straight into its HTML, so they
 * never hold up the first paint as a separate request. They are kept as text because older
 * CSS parsers in the build break the Overflow 5 selectors (::scroll-marker, ::scroll-button).
 */
export const HOME_PRODUCT_SLIDER_CSS = `
.home-product-track {
  display: flex;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  user-select: none;
  margin: -1.5rem 0 -1.5rem -0.75rem;
  padding-block: 1.5rem;
  outline-offset: -1rem;
}

@media (width >= 48rem) {
  .home-product-track { margin-left: -1rem; }
}

@media (prefers-reduced-motion: no-preference) {
  .home-product-track { scroll-behavior: smooth; }
}

.home-product-track[data-dragging] {
  scroll-snap-type: none;
  scroll-behavior: auto;
  cursor: grabbing;
}

@supports selector(::scroll-button(right)) and selector(::scroll-marker:target-current) and (scroll-marker-group: after) {
  @scope (.home-product-section) {
  /* Phones swipe and get dots, one per reachable position. Wider screens get arrows instead. */
  @media (width < 48rem) {
    .track:has(> :nth-child(3)) { scroll-marker-group: after; }
    .track > :nth-last-child(n+2)::scroll-marker { content: attr(data-marker); }
  }

  .track::scroll-marker-group {
    display: flex;
    height: 32px;
    justify-content: safe center;
    overflow-x: auto;
    scrollbar-width: none;
    margin-top: 0.75rem;
  }

  .track > div::scroll-marker {
    display: block;
    box-sizing: border-box;
    flex: 0 0 24px;
    height: 32px;
    overflow: hidden;
    text-indent: 100%;
    white-space: nowrap;
    cursor: pointer;
    /* The fill keeps the pattern of a tinted row from running through the dots. */
    background: radial-gradient(circle, currentColor 3px, transparent 3.5px) var(--dots-background, transparent);
    color: color-mix(in srgb, var(--color-foreground) 25%, transparent);
  }

  .track > div::scroll-marker:target-current {
    background-image: radial-gradient(circle, currentColor 4px, transparent 4.5px);
    color: var(--color-primary);
  }

  .track > div::scroll-marker:focus-visible { outline-offset: -2px; }

  @media (width >= 48rem) {
    .track::scroll-button(*) {
      position: absolute;
      top: 0;
      width: 2.25rem;
      height: 2.25rem;
      border-radius: 50%;
      background: var(--color-background);
      color: var(--color-foreground);
      border: 1px solid var(--color-border);
      font: 1.5rem/1 Arial, sans-serif;
      cursor: pointer;
      transition: background-color 150ms, opacity 150ms;
    }
    .track::scroll-button(left) { right: 2.75rem; }
    .track::scroll-button(right) { right: 0; }
    .track::scroll-button(*):disabled { opacity: 0.5; cursor: default; }
    .track::scroll-button(*):enabled:hover { background: var(--color-muted); }
    .track::scroll-button(*):focus-visible { outline-offset: 3px; }
  }
${ARROW_RANGES.map(([range, visible]) => arrowsCss(range, visible)).join('')}
  }
}
`;
