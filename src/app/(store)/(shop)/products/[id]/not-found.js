import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader } from '@/components/ui/empty';

export default function ProductNotFound() {
  return (
    <Empty className="min-h-[60vh] rounded-none border-none">
      <EmptyHeader>
        <h1 className="type-page">Product not found</h1>
        <EmptyDescription>This product doesn&apos;t exist or is no longer available.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button render={<Link href="/products" />} nativeButton={false}>
          Browse products
        </Button>
      </EmptyContent>
    </Empty>
  );
}
