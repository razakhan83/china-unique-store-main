import { AdminTableSkeleton } from '@/components/admin/AdminSkeletons';
import AbandonedCartsClient from '@/features/cart/components/admin/AbandonedCartsClient';
import { getAbandonedCarts } from '@/features/cart/cart-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function AbandonedCarts() {
  await requireAdmin({ permission: 'viewOrders' });
  const carts = await getAbandonedCarts();

  return <AbandonedCartsClient initialCarts={carts} />;
}

export function AbandonedCartsSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight text-foreground md:text-xl">Abandoned Carts</h2>
      </div>
      <AdminTableSkeleton rows={8} />
    </div>
  );
}
