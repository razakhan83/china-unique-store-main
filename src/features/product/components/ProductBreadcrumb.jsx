import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { SkeletonLines } from '@/components/ui/skeleton';
import { getProductCategories } from '@/features/product/product-categories';
import { getProductForPage } from '@/features/product/product-queries';

export async function ProductBreadcrumb({ slug }) {
  const product = await getProductForPage(slug);

  const primaryCategory = getProductCategories(product)[0];

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="/">Home</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink href="/products">Products</BreadcrumbLink>
        </BreadcrumbItem>
        {primaryCategory ? (
          <>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href={`/products?category=${primaryCategory.id}`}>
                {primaryCategory.name}
              </BreadcrumbLink>
            </BreadcrumbItem>
          </>
        ) : null}
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage className="line-clamp-1 wrap-anywhere">{product.Name}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}

export function ProductBreadcrumbSkeleton() {
  return <SkeletonLines className="text-sm" widths={['20rem']} />;
}
