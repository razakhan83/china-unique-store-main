import { clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The type-* roles set size, weight, leading and tracking, so they replace a component's default ones.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: { "type-role": ["type-page", "type-section", "type-title"] },
    conflictingClassGroups: { "type-role": ["font-size", "font-weight", "leading", "tracking"] },
  },
});

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
