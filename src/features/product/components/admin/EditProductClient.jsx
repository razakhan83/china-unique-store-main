"use client";
import { runTask } from '@/lib/runTask';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import ProductForm from '@/features/product/components/admin/ProductForm';
import { updateProductAction } from '@/features/product/product-actions';
import { useOnChange } from '@/hooks/useClientState';

export default function EditProductClient({ id, product, options }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  // The page may render again while someone is typing. Only a product that really changed refills the form.
  const [initialData, setInitialData] = useState(product);
  useOnChange(product?.updatedAt, () => setInitialData(product));

  useEffect(() => {
    if (product) return;
    toast.error("Failed to load product");
    router.push('/admin/products');
  }, [product, router]);

  const handleSubmit = async (payload) => {
    setSaving(true);
    await runTask(async () => {
      const data = await updateProductAction(id, payload);
      if (!data.success) {
        throw new Error(data.error || "Failed to update product");
      }

      toast.success("Product updated successfully!");
      router.push("/admin/products");
    }, (err) => {
      toast.error(err.message || "Something went wrong.");
    }, () => {
      setSaving(false);
    });
  };

  if (!product) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="size-10 animate-spin text-primary" />
          <p className="text-muted-foreground font-medium">Loading Product Data...</p>
        </div>
      </div>
    );
  }

  return <ProductForm initialData={initialData} onSubmit={handleSubmit} isEditing={true} saving={saving} {...options} />;
}
