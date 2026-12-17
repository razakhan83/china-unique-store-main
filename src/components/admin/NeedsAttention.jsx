import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

/** The jobs waiting today. Each row opens the screen where the job is done. */
export default function NeedsAttention({ todo, canViewOrders, canViewProducts }) {
  if (!todo) return null;

  const rows = [
    canViewOrders && { label: 'Bank payments to verify', count: todo.bankPending, href: '/admin/orders?status=all&paymentFilter=bank-pending' },
    canViewOrders && { label: 'New orders to process', count: todo.newOrders, href: '/admin/orders?status=Order%20Confirmed' },
    canViewOrders && { label: 'Waiting to be packed', count: todo.inProcess, href: '/admin/orders?status=In%20Process' },
    canViewOrders && { label: 'Packed, ready for courier', count: todo.packed, href: '/admin/orders?status=Packed' },
    canViewProducts && { label: 'Sold-out products in the store', count: todo.outOfStock, href: '/admin/products' },
  ].filter((row) => row && row.count > 0);

  const noPhoto = canViewProducts ? todo.noPhoto : [];
  if (!canViewOrders && !canViewProducts) return null;

  return (
    <section aria-labelledby="needs-attention" className="admin-surface rounded-xl border border-border/80 bg-card p-4">
      <h2 id="needs-attention" className="text-[13px] font-semibold text-foreground">Needs attention</h2>

      {rows.length === 0 && noPhoto.length === 0 ? (
        <p className="mt-2 text-[13px] text-muted-foreground">Nothing is waiting on you.</p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {rows.map((row) => (
            <li key={row.label}>
              <Link href={row.href} className="group flex min-h-11 items-center gap-3 text-[13px] text-foreground hover:text-primary">
                <span className="w-10 shrink-0 text-base font-bold tabular-nums">{row.count}</span>
                <span className="flex-1">{row.label}</span>
                <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </li>
          ))}
          {noPhoto.map((product) => (
            <li key={product.id}>
              <Link href={`/admin/products/edit/${product.id}`} className="group flex min-h-11 items-center gap-3 text-[13px] text-foreground hover:text-primary">
                <span className="w-10 shrink-0 text-xs font-semibold text-muted-foreground">Photo</span>
                <span className="min-w-0 flex-1 truncate">{product.name} has no usable photo</span>
                <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
