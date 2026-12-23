import 'server-only';
import { Readable } from 'node:stream';
import ExcelJS from 'exceljs';
import { revalidatePath, revalidateTag } from 'next/cache';

import { categoryTags } from '@/features/category/category-cache';
import { dashboardTags } from '@/features/dashboard/dashboard-cache';
import { homeTags } from '@/features/home/home-cache';
import { productTags } from '@/features/product/product-cache';
import mongooseConnect from '@/lib/mongooseConnect';
import Category from '@/models/Category';
import Product from '@/models/Product';

const slugify = (text) => {
    return (text || '').toString().toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^\w\-]+/g, '')
        .replace(/\-\-+/g, '-')
        .replace(/^-+/, '')
        .replace(/-+$/, '');
};

/** Adds every product in a .csv or .xlsx file as a hidden product. A bad file changes nothing. */
export async function importProductsFromFile(file) {
    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = new ExcelJS.Workbook();
    
    const fileName = file.name.toLowerCase();
    if (fileName.endsWith('.csv')) {
        await workbook.csv.read(Readable.from([buffer]));
    } else if (fileName.endsWith('.xlsx')) {
        await workbook.xlsx.load(buffer);
    } else {
        return { success: false, message: 'Invalid file format. Please upload a .csv or .xlsx file' };
    }

    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
        return { success: false, message: 'Empty workbook' };
    }

    await mongooseConnect();

    const headersRow = worksheet.getRow(1).values;
    // ExcelJS rows are 1-indexed and often leave index 0 empty.
    // Let's normalize headers to lowercase for flexible matching.
    const headers = Array.isArray(headersRow) 
        ? headersRow.map(h => h ? String(h).toLowerCase().trim() : '')
        : [];
        
    const nameIdx = headers.indexOf('name');
    const priceIdx = headers.indexOf('price');
    const categoryIdx = headers.indexOf('category');
    const imageUrlIdx = headers.indexOf('imageurl');

    if (nameIdx === -1 || priceIdx === -1 || categoryIdx === -1 || imageUrlIdx === -1) {
        return { 
            success: false, 
            message: 'Invalid template. Required columns: Name, Price, Category, ImageUrl' 
        };
    }

    // Validate the whole file before writing anything.
    const rows = [];
    let rowNum = 2; // Start from row 2 (after headers)

    while (true) {
        const row = worksheet.getRow(rowNum);
        if (!row.hasValues) break;

        const rowValues = row.values;
        const name = String(rowValues[nameIdx] || '').trim();
        const price = Number(rowValues[priceIdx]);
        const categoryStr = String(rowValues[categoryIdx] || '').trim();
        const imageUrl = String(rowValues[imageUrlIdx] || '').trim();

        if (!name || isNaN(price) || !categoryStr) {
            // Skip invalid rows or stop if empty
            if (!name && !categoryStr && !imageUrl) {
                break;
            }
            return { success: false, message: `Invalid data at row ${rowNum}. Name, Price, Category are required.` };
        }

        rows.push({ name, price, imageUrl, categoryNames: categoryStr.split(',').map(c => c.trim()).filter(Boolean) });
        rowNum++;
    }

    if (rows.length === 0) {
        return { success: false, message: 'No valid products found in the file' };
    }

    const [allCategories, existingProducts] = await Promise.all([
        Category.find({}, 'name').lean(),
        Product.find({}, 'slug').lean(),
    ]);
    const categoryMap = new Map(allCategories.map(cat => [cat.name.toLowerCase(), cat._id]));
    const missing = new Map();
    for (const catName of rows.flatMap(row => row.categoryNames)) {
        const key = catName.toLowerCase();
        if (!categoryMap.has(key) && !missing.has(key)) missing.set(key, { name: catName, slug: slugify(catName) });
    }
    if (missing.size > 0) {
        const created = await Category.insertMany([...missing.values()]);
        created.forEach(cat => categoryMap.set(cat.name.toLowerCase(), cat._id));
    }

    // Also covers repeated names within the file.
    const usedSlugs = new Set(existingProducts.map(product => product.slug));
    const productsToInsert = rows.map(({ name, price, imageUrl, categoryNames }) => {
        const baseSlug = slugify(name);
        let slug = baseSlug;
        for (let counter = 1; usedSlugs.has(slug); counter++) slug = `${baseSlug}-${counter}`;
        usedSlugs.add(slug);

        return {
            Name: name,
            Price: price,
            Category: categoryNames.map(catName => categoryMap.get(catName.toLowerCase())),
            Images: imageUrl ? [{ url: imageUrl, blurDataURL: '', publicId: '' }] : [],
            slug,
            showOnStore: false, // Default to hidden for bulk uploads
            StockStatus: 'In Stock',
            stockQuantity: 0,
            discountPercentage: 0,
            isDiscounted: false,
            isNewArrival: false,
            isBestSelling: false,
            Description: '',
            shortDescription: '',
        };
    });

    await Product.insertMany(productsToInsert);

    revalidateTag(productTags.all, { expire: 0 });
    revalidateTag(dashboardTags.all, { expire: 0 });
    revalidateTag(categoryTags.all, { expire: 0 });
    revalidateTag(homeTags.sections, { expire: 0 });
    revalidatePath('/admin/products');

    return { 
        success: true, 
        message: `Successfully imported ${productsToInsert.length} products!`,
        count: productsToInsert.length
    };
}
