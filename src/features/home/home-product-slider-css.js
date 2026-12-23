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
  /* Only generate markers for distinct, reachable card positions. */
  @media (width < 48rem) {
    .track:has(> :nth-child(3)) { scroll-marker-group: after; }
    .track > :nth-last-child(n+2)::scroll-marker { content: attr(data-marker); }
  }
  @media (48rem <= width < 80rem) {
    .track:has(> :nth-child(4)) { scroll-marker-group: after; }
    .track > :nth-last-child(n+3)::scroll-marker { content: attr(data-marker); }
  }
  @media (width >= 80rem) {
    .track:has(> :nth-child(5)) { scroll-marker-group: after; }
    .track > :nth-last-child(n+4)::scroll-marker { content: attr(data-marker); }
  }

  .track::scroll-marker-group {
    display: flex;
    height: 32px;
    justify-content: safe center;
    overflow-x: auto;
    scrollbar-width: none;
    margin-top: 1rem;
    position: relative;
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
    background: radial-gradient(circle, currentColor 3px, transparent 3.5px);
    color: color-mix(in srgb, var(--color-foreground) 25%, transparent);
  }

  .track > div::scroll-marker:target-current {
    background: radial-gradient(circle, currentColor 4px, transparent 4.5px);
    color: var(--color-primary);
  }

  .track > div::scroll-marker:focus-visible { outline-offset: -2px; }

  @media (width >= 48rem) {
    .track:has(> :nth-child(4))::scroll-button(*) {
      position: absolute;
      top: 0;
      width: 2.25rem;
      height: 2.25rem;
      border-radius: 50%;
      background: var(--color-background);
      color: var(--color-primary);
      border: 1px solid color-mix(in srgb, currentColor 15%, transparent);
      font: 1.5rem/1 Arial, sans-serif;
      cursor: pointer;
    }
    .track:has(> :nth-child(4))::scroll-button(left) {
      right: 2.75rem;
      content: "‹" / "Previous products";
    }
    .track:has(> :nth-child(4))::scroll-button(right) {
      right: 0;
      content: "›" / "Next products";
    }
    .track::scroll-button(*):disabled { opacity: 0.4; cursor: default; }
    .track::scroll-button(*):enabled:hover { background: var(--color-primary); color: var(--color-primary-foreground); }
    .track::scroll-button(*):focus-visible { outline-offset: 3px; }
    .track:has(> :nth-child(4)) { margin-top: -1.125rem; }
    div:has(+ .track) { padding-right: 5.5rem; }
  }
  @media (width >= 80rem) {
    .track:not(:has(> :nth-child(5)))::scroll-button(*) { content: none; }
  }
  }
}
`;
