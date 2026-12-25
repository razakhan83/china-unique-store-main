import { withKeys } from '@/lib/withKeys';
import CategoryPillCard from '@/features/category/components/CategoryPillCard';
import SectionHeader from '@/features/home/components/SectionHeader';

/** Swipes on phones and tablets. From 1024px every category fits side by side. */
export default function HomeCategoriesGrid({ title = 'Shop by category', categories = [] }) {
  const displayedCategories = Array.isArray(categories) ? categories.slice(0, 8) : [];
  if (displayedCategories.length === 0) return null;

  return (
    <section className="py-8 md:py-10">
      <div className="store-container">
        <SectionHeader title={title} viewAllHref="/categories" viewAllLabel="categories" className="mb-3 md:mb-4" />
        <ul className="hide-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4 py-1 md:-mx-6 md:scroll-px-6 md:gap-4 md:px-6 lg:mx-0 lg:grid lg:auto-cols-[minmax(0,12rem)] lg:grid-flow-col lg:overflow-visible lg:px-0">
          {withKeys(displayedCategories, (category) => category._id || category.id).map(({ item: category, key }, index) => (
            <li key={key} className="w-[29%] shrink-0 snap-start sm:w-[21%] md:w-[17%] lg:w-auto">
              <CategoryPillCard category={category} index={index} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
