import { cacheLife, cacheTag } from 'next/cache';
import mongooseConnect from '@/lib/mongooseConnect';
import Category from '@/models/Category';
import CategoriesClientPage from './CategoriesClientPage';

export const metadata = {
  title: 'Categories',
  description: 'Explore all product categories at China Unique Store. Browse kitchen accessories, home decor, electronics, health & beauty, toys, and more.',
  alternates: { canonical: '/categories' },
};

async function getCategoriesData() {
  try {
    await mongooseConnect();

    const categories = await Category.find({ isEnabled: true, slug: { $ne: 'special-offers' } })
      .sort({ sortOrder: 1, name: 1 })
      .lean();

    return categories.map((cat, idx) => ({
      _id: cat._id.toString(),
      id: cat.slug || cat._id.toString(),
      name: cat.name,
      slug: cat.slug,
      image: cat.image || '',
      secondaryImage: cat.secondaryImage || '',
      tertiaryImage: cat.tertiaryImage || '',
      index: idx,
    }));
  } catch (error) {
    console.error('Failed to load categories page data:', error);
    return [];
  }
}

export default async function CategoriesPage() {
  'use cache';
  cacheLife('foreverish');
  cacheTag('categories');

  const categories = await getCategoriesData();

  return <CategoriesClientPage initialCategories={categories} />;
}
