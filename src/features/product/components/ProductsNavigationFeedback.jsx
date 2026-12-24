"use client";

import { createContext, useCallback, useContext, useMemo, useState, useTransition } from "react";

import { ProductsGridSkeleton } from "@/features/product/components/ProductsInfiniteGrid";
import { cn } from "@/lib/utils";

const ProductsNavigationFeedbackContext = createContext(null);

export function ProductsNavigationFeedbackProvider({ children }) {
  const [isPending, startTransition] = useTransition();
  const [clickedCategoryId, setClickedCategoryId] = useState(null);

  // The transition ends when the new results are ready, so a finished click needs no clean-up.
  const pendingCategoryId = isPending ? clickedCategoryId : null;

  const startCategoryTransition = useCallback((categoryId, navigate) => {
    setClickedCategoryId(categoryId);
    startTransition(navigate);
  }, []);

  const value = useMemo(
    () => ({ isPending, pendingCategoryId, startCategoryTransition }),
    [isPending, pendingCategoryId, startCategoryTransition]
  );

  return (
    <ProductsNavigationFeedbackContext.Provider value={value}>
      {children}
    </ProductsNavigationFeedbackContext.Provider>
  );
}

export function useProductsNavigationFeedback() {
  const context = useContext(ProductsNavigationFeedbackContext);

  if (!context) {
    throw new Error("useProductsNavigationFeedback must be used within ProductsNavigationFeedbackProvider");
  }

  return context;
}

export function ProductsPendingResults({ children }) {
  const { isPending } = useProductsNavigationFeedback();

  return (
    <div className="relative">
      <div
        aria-hidden={isPending}
        className={cn(
          "transition-opacity duration-150 ease-out",
          isPending ? "pointer-events-none opacity-0" : "opacity-100"
        )}
      >
        {children}
      </div>

      {isPending ? (
        <div className="absolute inset-0 z-10 bg-background">
          <ProductsGridSkeleton />
        </div>
      ) : null}
    </div>
  );
}
