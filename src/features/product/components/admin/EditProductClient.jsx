"use client";
import { runTask } from '@/lib/runTask';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import ProductForm from '@/features/product/components/admin/ProductForm';
import { updateProductAction } from '@/features/product/product-actions';
import { useOnChange } from '@/hooks/useClientState';

export default function EditProductClient({ id, product, options }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  // The page may render again while someone is typing. Only a product that really changed refills the form.
  const [initialData, setInitialData] = useState(product);
  useOnChange(product.updatedAt, () => setInitialData(product));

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

  return <ProductForm initialData={initialData} onSubmit={handleSubmit} isEditing={true} saving={saving} {...options} />;
}
