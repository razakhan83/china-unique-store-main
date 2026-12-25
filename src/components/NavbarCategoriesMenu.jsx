'use client';

import { useRouter } from 'next/navigation';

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
        className="w-60"
        align="start"
        sideOffset={8}
        {...hoverProps}
      >
        {categories.map((category) => {
          const href = `/products?category=${category.slug || category.id || category._id}`;
          return (
          <DropdownMenuItem
            key={category.id || category._id}
            className="cursor-pointer"
            {...intentProps(href)}
            onClick={() => {
              onOpenChange(false);
              router.push(href);
            }}
          >
            {category.label || category.name}
          </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
