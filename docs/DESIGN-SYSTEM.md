# Store design system

Applies to every shopper page. The admin panel keeps its own values in `src/app/admin/admin.css` and shares only the component files. Tokens live in `src/app/theme.css`, layout and type roles in `src/app/globals.css`, components in `src/components/ui` (shadcn, `base-nova`, on Base UI).

Character: a busy, friendly household shop. Green and white, product photos do the talking, display type has some personality, everything else stays quiet.

## Color

One green accent and neutrals tinted with the same hue (OKLCH 172). No blue, slate, gray or zinc. Use role tokens only: no palette classes (`bg-emerald-700`), no hex in components.

| Role | Token | Use |
| --- | --- | --- |
| Page | `background` | Default page and section background |
| Surface | `card` | Product cards, forms, panels |
| Tinted section | `tint` | Alternate home sections, light green; carries a vector pattern. Use `section-tint`, which fades the top and bottom edges into the page. Shop by Category tiles swap it for their own pastel with `data-category-tint` |
| Quiet fill | `muted` | Input groups, table heads, image placeholders |
| Hover fill | `accent` | Hover and highlighted menu rows |
| Brand | `primary` / `primary-foreground` | Footer, announcement bar, the one main action |
| Brand pressed or hovered | `primary-deep` | Hover of brand fills, lines on a brand surface |
| Brand pale | `primary-soft` | Selected chips, icon tiles, secondary buttons |
| Second text on brand | `primary-muted` | Footer body text (measured 6.7:1 on primary) |
| Text | `foreground`, `muted-foreground` | Never a border token, never below these two |
| Lines | `border` for dividers, `field` and `field-strong` for controls | |
| Status | `success`, `info`, `warning`, `destructive` | Text on `/10` fill of itself; warning uses `warning-foreground` text |
| Sale | `destructive` | Discount badge and "Save" only |
| Stars | `rating` | Review stars only |
| Loading | `skeleton` | Only through `Skeleton` |

One filled primary action per view. Peers use `outline`, `soft` or `ghost`. Status is never color alone.

## Type

Hanken Grotesk for body and controls. Bricolage Grotesque for headings only, never for prices, labels or paragraphs.

| Role | Class |
| --- | --- |
| Page title (one `h1`) | `type-page` |
| Section title | `type-section` |
| Panel, dialog or card title | `type-title` |
| Body | `text-base` for reading, `text-sm` for UI |
| Small | `text-xs`, the minimum |
| Price | `font-bold tabular-nums` in the body font; `text-2xl` on the product page only |

Only these steps: `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-xl` and the three `type-*` roles. No arbitrary sizes. Weights 400, 500, 600, 700. Sentence case; no all-caps labels. Body line height 1.5 to 1.6; text that wraps to three lines at least 1.4. Reading text capped near 65 characters.

## Controls

Buttons, inputs, selects and input groups share heights, so side by side they line up.

| Size | Height | Use |
| --- | --- | --- |
| `sm` | 36px | Toolbars, "View all", inline actions |
| default | 44px | Everything else |
| `lg` | 48px | Add to cart, checkout, the main action on a phone |

Use `Button`, or `buttonVariants()` on a link, with a variant: `default`, `soft`, `outline`, `ghost`, `inverse` (on brand surfaces), `link`, `destructive`. Do not restyle height, radius or color through `className`. Icon buttons are 44px on phones and always have an accessible name. Icons in buttons use `data-icon` and no size class. Hover changes color, not position.

## Shape and depth

`rounded-md` badges, `rounded-lg` controls (10px), `rounded-xl` cards (14px), `rounded-2xl` large panels (20px), `rounded-full` only for icon buttons, chips, avatars and dots. Nested corners: outer = inner + padding. A surface has a border or a shadow, not both. Shadows only on things that float. No cards inside cards.

## Layout

`store-container` for width and side padding, `store-section` for vertical rhythm. Spacing from the 4px scale: 8 inside a group, 16 between items, 24 to 32 between groups. Section headings align left with their action on the right. Centered headings only for empty and success states. No decorative icon above every heading, no gradient text, no badge-pill eyebrow.

Home product rows show 2, 3, 4 and 5 products (phone, 768px, 1024px, 1280px).

## Patterns

Drawn by us as SVG, one family of motifs per category (kitchen, stationery, decor, drinkware, beauty and so on), stroke only, in `primary` at low strength on `tint`. Each family also has its own pastel, used only on its Shop by Category tile (`category-family.js`, `theme.css`). Product photos sit on white (`card`), never on the section color. They appear only on the alternate, green product sections of home, fade out before each section edge and stay behind the content. Never behind text that is not on a card or a heading.

## Motion

- Color and opacity 150ms; panels 200 to 300ms in and shorter out; `--ease-out-soft`.
- Shapes and icons that turn into another (add to cart): `--ease-morph`, 300ms in and 200ms out.
- Animate `transform`, `scale`, `translate`, `rotate` and `opacity` only.
- Press feedback is `scale: 0.97` (global). No hover lift on buttons.
- Nothing animates on scroll except what helps orientation. Movement stops for reduced motion.
- Everything can be interrupted.

## Toasts

One `Toaster`, top right, 12px under the header and in line with the page edge; full width at the top on phones. Never at the bottom (navigation, buy bar, keyboard). Positions are `--toast-top` and `--toast-right` in `theme.css`. Do not pass `position` to a single toast. 4 seconds, 5 with an action.

## Loading

A skeleton has the same boxes, text sizes and gaps as what replaces it. Change both together.
