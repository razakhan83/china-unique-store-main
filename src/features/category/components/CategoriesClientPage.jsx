'use client';

import { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { Search, Tag, X } from 'lucide-react';

import Link from '@/components/IntentLink';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader } from '@/components/ui/empty';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group';
import { CLOUDINARY_IMAGE_PRESETS, optimizeCloudinaryUrl } from '@/lib/cloudinaryImage';
import { cn } from '@/lib/utils';

const SIDE_IMAGE_CLASS = 'absolute bottom-[14%] h-[52%] w-[42%]';

/** Up to three cut-out photos on a green tint: the first in front, the others behind it. */
function CategoryTile({ category, eager }) {
  const [front, left, right] = [category.image, category.secondaryImage, category.tertiaryImage]
    .filter(Boolean)
    .map((url) => optimizeCloudinaryUrl(url, CLOUDINARY_IMAGE_PRESETS.categoryCircle));
  const imageProps = {
    fill: true,
    sizes: '(min-width: 1024px) 170px, 30vw',
    loading: eager ? 'eager' : 'lazy',
    className: 'object-contain',
  };

  return (
    <Link
      href={`/products?category=${category.slug || category.id || category._id}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl bg-tint outline-none transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/65"
    >
      <span className="relative block aspect-4/3 w-full">
        {front ? (
          <>
            {left ? <span className={cn(SIDE_IMAGE_CLASS, 'left-[6%]')}><Image {...imageProps} alt="" src={left} /></span> : null}
            {right ? <span className={cn(SIDE_IMAGE_CLASS, 'right-[6%]')}><Image {...imageProps} alt="" src={right} /></span> : null}
            <span className="absolute inset-x-[22%] bottom-[8%] top-[10%]"><Image {...imageProps} alt="" src={front} /></span>
          </>
        ) : (
          <span className="flex size-full items-center justify-center">
            <Tag className="size-10 text-primary" strokeWidth={1.5} aria-hidden="true" />
          </span>
        )}
      </span>
      <span className="px-3 pb-3 text-sm font-semibold leading-snug text-foreground transition-colors wrap-anywhere group-hover:text-primary md:px-4 md:pb-4 md:text-base">
        {category.name || category.label}
      </span>
    </Link>
  );
}

export default function CategoriesClientPage({ initialCategories = [] }) {
  const [searchQuery, setSearchQuery] = useState('');
  const inputRef = useRef(null);

  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return initialCategories;
    const query = searchQuery.toLowerCase().trim();
    return initialCategories.filter((cat) =>
      cat.name.toLowerCase().includes(query)
    );
  }, [initialCategories, searchQuery]);

  return (
    <div className="store-container min-h-screen pb-16 pt-4 md:pt-6">
      <Breadcrumb className="mb-2">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/">Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Categories</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h1 className="type-page text-foreground">Shop by category</h1>
        <InputGroup className="md:max-w-sm">
          <InputGroupAddon>
            <Search aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            ref={inputRef}
            type="text"
            aria-label="Search categories"
            enterKeyHint="search"
            autoComplete="off"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search categories"
          />
          {searchQuery ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-sm"
                aria-label="Clear search"
                className="relative after:absolute after:-inset-1.5 after:content-['']"
                onClick={() => {
                  inputRef.current?.focus();
                  setSearchQuery('');
                }}
              >
                <X aria-hidden="true" />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
        <p role="status" className="sr-only">
          {searchQuery.trim() ? `${filteredCategories.length} ${filteredCategories.length === 1 ? 'category' : 'categories'} found` : ''}
        </p>
      </div>

      {filteredCategories.length === 0 ? (
        <Empty className="bg-card py-12">
          <EmptyHeader>
            <h2 className="type-title max-w-full wrap-anywhere">
              {searchQuery.trim() ? `No categories match “${searchQuery.trim()}”` : 'No categories yet'}
            </h2>
            <EmptyDescription>
              {searchQuery.trim() ? 'Try a different word, or see every category.' : 'You can still browse every product.'}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            {searchQuery.trim() ? (
              <Button variant="outline" onClick={() => setSearchQuery('')}>Show all categories</Button>
            ) : (
              <Button render={<Link href="/products" />} nativeButton={false}>View all products</Button>
            )}
          </EmptyContent>
        </Empty>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4">
          {filteredCategories.map((cat, index) => (
            <li key={cat._id}>
              <CategoryTile category={cat} eager={index < 6} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
