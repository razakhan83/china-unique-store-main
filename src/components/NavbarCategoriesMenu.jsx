'use client';

import { useRouter } from 'next/navigation';
import { Tag } from 'lucide-react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useIntentPrefetch } from '@/hooks/useIntentPrefetch';

/** Desktop categories menu. The trigger's look comes from the navbar, which shows it before this loads. */
export default function NavbarCategoriesMenu({ open, onOpenChange, hoverProps, triggerProps, categories }) {
  const router = useRouter();
  const intentProps = useIntentPrefetch();

  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <div {...hoverProps}>
        <DropdownMenuTrigger {...triggerProps} />
      </div>
      <DropdownMenuContent
        className="w-60 p-1 rounded-2xl bg-white border border-border shadow-lg"
        align="start"
        sideOffset={8}
        {...hoverProps}
      >
        {categories.map((category) => {
          const href = `/products?category=${category.slug || category.id || category._id}`;
          return (
          <DropdownMenuItem
            key={category.id || category._id}
            className="rounded-xl cursor-pointer hover:bg-muted text-foreground"
            {...intentProps(href)}
            onClick={() => {
              onOpenChange(false);
              router.push(href);
            }}
          >
            <Tag className="text-muted-foreground size-4" />
            <span>{category.label || category.name}</span>
          </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
