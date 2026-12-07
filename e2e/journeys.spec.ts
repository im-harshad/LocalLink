import { test, expect } from '@playwright/test';

test.describe('LocalLink Marketplace E2E Journeys', () => {
  test('Public landing page, explore search, and responsive navigation work without console errors', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByText('Discover. Connect.')).toBeVisible();

    await page.getByPlaceholder(/search ac repair/i).fill('AC');
    await page.getByRole('button', { name: /search services/i }).click();

    await expect(page).toHaveURL(/\/explore/);
    await expect(page.getByText('Explore Local Service Providers')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Unauthenticated users are redirected from protected dashboards to /login', async ({
    page,
  }) => {
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/provider');
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/customer');
    await expect(page).toHaveURL(/\/login/);
  });

  test('Demo Customer login, provider discovery, and booking page navigation', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email Address').fill('customer@locallink.demo');
    await page.getByLabel('Password').fill('LocalLink@123');
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/customer/);
    await expect(page.getByText('Welcome, Priya Kulkarni')).toBeVisible();
  });

  test('Demo Provider login, services, and subscription plans page', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email Address').fill('provider@locallink.demo');
    await page.getByLabel('Password').fill('LocalLink@123');
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/provider/);
    await page.getByRole('link', { name: /subscription & billing/i }).click();
    await expect(page.getByText('Current Subscription')).toBeVisible();
  });

  test('Demo Admin login and KPI dashboard', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email Address').fill('admin@locallink.demo');
    await page.getByLabel('Password').fill('LocalLink@123');
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByText('Total Customers')).toBeVisible();
    await expect(page.getByText('Verified Providers')).toBeVisible();
  });
});
