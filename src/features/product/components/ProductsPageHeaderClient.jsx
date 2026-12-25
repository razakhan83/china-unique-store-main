'use client';

import { scrollBehavior } from '@/lib/motion';
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Spinner } from "@/components/ui/spinner";
import { useProductsNavigationFeedback } from "@/features/product/components/ProductsNavigationFeedback";
import { useIntentPrefetch } from "@/hooks/useIntentPrefetch";
import { cn } from "@/lib/utils";

// 36px like the other toolbar controls, with a 44px tap area on phones.
const chipClassName =
  "relative cursor-pointer rounded-full after:absolute after:-inset-1 after:content-[''] md:after:hidden";

function buildTitle(activeCategory, categories, searchTerm, price = "all") {
  if (price === "under300" || price === "under-300" || price === "dollar-store" || price === "dollar") {
    return "Dollar store (under Rs 300)";
  }
  if (activeCategory === "new-arrivals") return "New arrivals";
  if (activeCategory && activeCategory !== "all") {
    return categories.find((category) => category.id === activeCategory || category.slug === activeCategory || category._id === activeCategory)?.label || "Products";
  }
  if (searchTerm) return "Search results";
  return "All products";
}

function buildCategoryHref(categoryId, searchTerm, sort) {
  const params = new URLSearchParams();
  if (searchTerm) {
    params.set("search", searchTerm);
  }
  if (sort && sort !== "newest") {
    params.set("sort", sort);
  }
  if (categoryId !== "all") {
    params.set("category", categoryId);
  }
  const queryString = params.toString();
  return queryString ? `/products?${queryString}` : "/products";
}

export default function ProductsPageHeaderClient({
  categories,
  activeCategory = "all",
  searchTerm = "",
  sort = "newest",
  price = "all",
}) {
  const router = useRouter();
  const intentProps = useIntentPrefetch();
  const categoryNavRef = useRef(null);
  const { pendingCategoryId, startCategoryTransition } = useProductsNavigationFeedback();
  const categoryButtons = [
    { id: "all", label: "All items" },
    ...categories
      .filter(c => c.id !== 'special-offers' && c.id !== 'new-arrivals' && c.slug !== 'special-offers' && c.slug !== 'new-arrivals' && c.id !== 'featured' && c.id !== 'best-sellers'),
  ];
  const effectiveActiveCategory = pendingCategoryId ?? activeCategory;
  const pageTitle = buildTitle(activeCategory, categories, searchTerm, price);

  useEffect(() => {
    const nav = categoryNavRef.current;
    if (!nav) return;

    const activePill = nav.querySelector("[data-active='true']");
    if (!activePill) return;

    nav.scrollTo({
      left: activePill.offsetLeft - nav.clientWidth / 2 + activePill.clientWidth / 2,
      behavior: scrollBehavior(),
    });
  }, [activeCategory]);

  function centerCategoryPill(target) {
    const nav = categoryNavRef.current;
    if (!nav || !(target instanceof HTMLElement)) return;

    nav.scrollTo({
      left: target.offsetLeft - nav.clientWidth / 2 + target.clientWidth / 2,
      behavior: scrollBehavior(),
    });
  }

  function handleCategoryClick(categoryId, href, event) {
    const target = event.currentTarget;
    centerCategoryPill(target);
    startCategoryTransition(categoryId, () => {
      router.push(href, { scroll: false });
    });
  }

  return (
    <div>
      <div
        className="products-page-bar fixed inset-x-0 top-[calc(56px+var(--announcement-height))] z-30 translate-y-0 border-b border-border bg-background transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] in-data-[nav-hidden=true]:-translate-y-[calc(56px+var(--announcement-height))] md:hidden"
      >
          <div
            ref={categoryNavRef}
            className="relative flex gap-2 overflow-x-auto px-4 py-2.5 hide-scrollbar"
          >
            {categoryButtons.map((category) => {
              const isActive = effectiveActiveCategory === category.id;
              const isLoading = pendingCategoryId === category.id;
              const href = buildCategoryHref(category.id, searchTerm, sort);
              return (
                <button
                  key={category.id}
                  type="button"
                  data-active={isActive}
                  aria-pressed={isActive}
                  disabled={isLoading}
                  {...intentProps(href)}
                  onClick={(event) => handleCategoryClick(category.id, href, event)}
                  className={cn(
                    buttonVariants({ variant: isActive ? "soft" : "outline", size: "sm" }),
                    chipClassName,
                    isActive && "border-primary/30"
                  )}
                >
                  {isLoading ? (
                    <Spinner />
                  ) : null}
                  {category.label}
                </button>
              );
            })}
          </div>
      </div>

      <div className="h-14 md:hidden" aria-hidden="true" />

      <div className="store-container pt-4 md:pt-6">
        <Breadcrumb className="products-page-meta mb-2">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/">Home</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{pageTitle}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <h1 className="products-page-heading type-page text-foreground">
          {pageTitle}
        </h1>

        {searchTerm ? (
          <div className="mt-3 flex">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const params = new URLSearchParams();
                if (activeCategory && activeCategory !== "all") {
                  params.set("category", activeCategory);
                }
                if (sort && sort !== "newest") {
                  params.set("sort", sort);
                }
                const qs = params.toString();
                router.push(qs ? `/products?${qs}` : "/products");
              }}
              className={cn(chipClassName, "min-w-0 max-w-full shrink")}
              aria-label={`Clear search for ${searchTerm}`}
            >
              <span className="truncate">Search: &ldquo;{searchTerm}&rdquo;</span>
              <X data-icon="inline-end" aria-hidden />
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
