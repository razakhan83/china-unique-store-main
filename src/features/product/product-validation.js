import mongoose from 'mongoose';
import { z } from 'zod';

// The forms send numbers, but older callers may send the text of the field.
const amount = (message) =>
  z.union([z.number(), z.string()], message).refine((value) => Number.isFinite(Number(value)) && Number(value) >= 0, message);
const flag = z.union([z.boolean(), z.enum(['true', 'false'])]);
const PRICE_MESSAGE = 'Please enter a valid price.';
const QUANTITY_MESSAGE = 'Please enter a valid stock quantity.';
const STOCK_STATUSES = ['In Stock', 'Out of Stock'];

export const productIdSchema = z.string('Product ID is required.').trim().min(1, 'Product ID is required.').max(500, 'Product not found');

/** Fields that are not listed pass through: the action cleans each one it saves. */
const productFields = {
  Name: z.string('Please provide a product name').trim().min(1, 'Please provide a product name'),
  Price: amount(PRICE_MESSAGE).refine((value) => Number(value) > 0, PRICE_MESSAGE),
  Description: z.string().nullish(),
  Images: z.array(z.unknown(), 'Please provide at least one product image').min(1, 'Please provide at least one product image'),
  Category: z.union([z.string(), z.array(z.string())], 'Please provide valid categories'),
  compareAtPrice: amount('Please enter a valid compare-at price.').nullish(),
  stockQuantity: amount(QUANTITY_MESSAGE).nullish(),
};
export const productFormSchema = z.looseObject(productFields, 'Please provide the product details');

/** The stock, the marketing flags or the discount. */
export const productPatchSchema = z.looseObject({
  stockQuantity: amount(QUANTITY_MESSAGE).optional(),
  StockStatus: z.enum(STOCK_STATUSES, 'Invalid stock status.').optional(),
  isNewArrival: flag.optional(),
  isBestSelling: flag.optional(),
  isFeatured: flag.optional(),
  featuredPriority: z.coerce.number('Invalid priority.').optional(),
  discountPercentage: amount('Please enter a valid discount.').nullish(),
});

export const featuredOrderSchema = z.array(productIdSchema, 'Invalid product list.');

const selectedIdsSchema = z
  .array(z.string(), 'Please select at least one product.')
  .transform((ids) => ids.filter((id) => mongoose.Types.ObjectId.isValid(id)))
  // An empty filter would change, or delete, every product.
  .refine((ids) => ids.length > 0, 'Please select at least one product.');

export const bulkUpdateSchema = z.object({
  action: z.enum(['live', 'hidden', 'in-stock', 'out-of-stock', 'delete'], 'Invalid action provided.'),
  productIds: selectedIdsSchema,
});

const optionalAmount = (message) => z.union([z.literal(''), amount(message)]).nullish();

export const bulkEditSchema = z.object({
  productIds: selectedIdsSchema,
  price: optionalAmount(PRICE_MESSAGE),
  compareAtPrice: optionalAmount('Please enter a valid compare-at price.'),
  stockQuantity: optionalAmount(QUANTITY_MESSAGE),
  StockStatus: z.union([z.literal(''), z.enum(STOCK_STATUSES)], 'Invalid stock status.').nullish(),
  discountPercentage: optionalAmount('Please enter a valid discount.'),
});
