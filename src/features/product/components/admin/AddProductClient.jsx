"use client";
import { runTask } from '@/lib/runTask';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import ProductForm from '@/features/product/components/admin/ProductForm';
import { createProductAction } from '@/features/product/product-actions';

export default function AddProductClient({ options }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (payload) => {
    setSaving(true);
    await runTask(async () => {
      const data = await createProductAction(payload);
      if (!data.success) {
        throw new Error(data.error || "Failed to create product");
      }

      toast.success("Product created successfully!");
      router.push("/admin/products");
    }, (err) => {
      toast.error(err.message || "Something went wrong.");
    }, () => {
      setSaving(false);
    });
  };

  return <ProductForm onSubmit={handleSubmit} saving={saving} {...options} />;
}
