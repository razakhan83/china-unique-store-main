import { instant } from '@next/playwright';
import { expect, test } from '@playwright/test';

// What shows at once, while everything that depends on the request is held back, and what follows.

test('products: the page frame shows first, then the products', async ({ page, baseURL }) => {
  const products = page.locator('.products-page-shell a[href^="/products/"]').filter({ visible: true });

  await instant(
    page,
    async () => {
      await page.goto('/products');
      await expect(page.getByRole('banner').first()).toBeVisible();
      await expect(page.locator('.products-page-shell')).toBeVisible();
      await expect(products).toHaveCount(0);
    },
    { baseURL },
  );

  await expect(products.first()).toBeVisible();
});

test('orders: the page frame shows first, then the order form for guests', async ({ page, baseURL }) => {
  const heading = page.getByRole('heading', { name: 'Track Your Order' });

  await instant(
    page,
    async () => {
      await page.goto('/orders');
      await expect(page.getByRole('banner').first()).toBeVisible();
      await expect(heading).toHaveCount(0);
    },
    { baseURL },
  );

  await expect(heading).toBeVisible();
});

test('sign in: the whole form is usable', async ({ page }) => {
  await page.goto('/auth/signin');
  await expect(page.getByRole('heading', { name: 'Sign In' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back' })).toBeVisible();
  await expect(page.getByRole('button', { name: /google/i })).toBeVisible();
});
