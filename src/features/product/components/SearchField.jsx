"use client";

import { withKeys } from '@/lib/withKeys';
import Image from "next/image";
import { ArrowRight, Search, X } from "lucide-react";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { CLOUDINARY_IMAGE_PRESETS, optimizeCloudinaryUrl } from "@/lib/cloudinaryImage";
import { getProductCategoryNames } from "@/features/product/product-categories";
import { getPrimaryProductImage } from "@/features/product/product-images";
import { formatPrice, getSellingPrice } from "@/features/product/product-pricing";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

export default function SearchField({
  value,
  onChange,
  onSubmit,
  onClear,
  onFocus,
  isFocused,
  products = [],
  categories = [],
  trending = [],
  isLoading = false,
  placeholder = "Search products",
  onSelectCategory,
  onSelectProduct,
}) {
  const hasQuery = Boolean(value.trim());
  const showDiscovery = isFocused && !hasQuery && (categories.length > 0 || trending.length > 0);
  const showResults = isFocused && hasQuery;

  return (
    <div className="relative w-full">
      <form onSubmit={onSubmit} className="flex w-full items-center">
        <InputGroup className="hover:border-field-strong">
          <InputGroupAddon align="inline-start" className="pl-3.5">
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            type="text"
            value={value}
            onChange={onChange}
            onFocus={onFocus}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onSubmit?.(e);
              }
            }}
            aria-label={placeholder}
            // The field's own white would cover the outline of the group.
            className="h-full focus-visible:bg-transparent"
            placeholder={placeholder}
          />
          {value ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-sm" onClick={onClear} aria-label="Clear search">
                <X />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
        <button type="submit" className="sr-only" tabIndex={-1} aria-hidden="true">
          Search
        </button>
      </form>

      {showDiscovery ? (
        <div className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-xl bg-popover shadow-lg ring-1 ring-foreground/10">
          <div className="flex flex-col gap-4 p-4">
            {categories.length > 0 ? (
              <div className="flex flex-col gap-2">
                <p className="text-sm font-semibold">Popular categories</p>
                <div className="flex flex-wrap gap-2">
                  {categories.map((category) => (
                    <Button
                      key={category.id || category.slug || category.label}
                      type="button"
                      variant="soft"
                      size="sm"
                      onClick={() => onSelectCategory(category)}
                      className="rounded-full font-medium"
                    >
                      {category.label || category.name}
                    </Button>
                  ))}
                </div>
              </div>
            ) : null}

            {trending.length > 0 ? (
              <div className="flex flex-col gap-2">
                <p className="text-sm font-semibold">Trending products</p>
                <ul className="-mx-2">
                  {withKeys(trending, (product) => product._id || product.id).map(({ item: product, key }) => (
                    <li key={key}>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => onSelectProduct(product)}
                        className="w-full min-w-0 justify-between gap-3 px-2 font-normal"
                      >
                        <span className="truncate">{product.Name || product.name}</span>
                        <ArrowRight className="size-4 text-muted-foreground" />
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {showResults ? (
        <div className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-xl bg-popover shadow-lg ring-1 ring-foreground/10">
          {isLoading ? (
            <ul className="p-1.5">
              {[1, 2, 3, 4].map((i) => (
                <li key={i} className="flex w-full items-center gap-3 px-2.5 py-2">
                  <Skeleton className="size-12 rounded-lg shrink-0" />
                  <div className="min-w-0 flex-1 flex flex-col gap-2">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                  <Skeleton className="h-4 w-14 shrink-0" />
                </li>
              ))}
            </ul>
          ) : products.length ? (
            <ul className="p-1.5">
              {withKeys(products, (product) => product._id || product.id).map(({ item: product, key }) => {
                const primaryImage = getPrimaryProductImage(product);
                const primaryImageSrc = primaryImage?.url
                  ? optimizeCloudinaryUrl(primaryImage.url, CLOUDINARY_IMAGE_PRESETS.searchSuggestion)
                  : "";

                return (
                <li key={key}>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => onSelectProduct(product)}
                    className="h-auto w-full min-w-0 gap-3 px-2.5 py-2 text-left font-normal"
                  >
                    <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-muted">
                      {primaryImageSrc ? (
                        <Image
                          src={primaryImageSrc}
                          alt=""
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">{product.Name || product.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {getProductCategoryNames(product).join(", ") || "Uncategorized"}
                      </p>
                    </div>
                    {/* A timed deal may have just ended, so its price is left to the product page. */}
                    {product.discountType !== "time-based" && getSellingPrice(product) > 0 ? (
                      <span className="shrink-0 text-sm font-semibold text-foreground tabular-nums">{formatPrice(getSellingPrice(product))}</span>
                    ) : (
                      <ArrowRight className="size-4 text-muted-foreground" />
                    )}
                  </Button>
                </li>
                );
              })}
              <li>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={onSubmit}
                  className="w-full min-w-0 text-primary hover:text-primary"
                >
                  <span className="truncate">See all results for &ldquo;{value.trim()}&rdquo;</span>
                  <ArrowRight data-icon="inline-end" />
                </Button>
              </li>
            </ul>
          ) : (
            <p className="px-4 py-5 text-sm text-muted-foreground" role="status">
              {`No products found for “${value.trim()}”`}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
