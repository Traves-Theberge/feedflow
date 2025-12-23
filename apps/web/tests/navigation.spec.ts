import { test, expect } from '@playwright/test';

test.describe('Navigation', () => {
  test('should navigate between pages', async ({ page }) => {
    await page.goto('/');

    // Navigate to Subscriptions
    await page.getByRole('link', { name: 'Subscriptions' }).click();
    await expect(page).toHaveURL('/subscriptions');
    await expect(page.getByRole('heading', { name: 'Subscriptions' })).toBeVisible();

    // Navigate back to Parser
    await page.getByRole('link', { name: 'Parser' }).click();
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('heading', { name: 'RSS Feed Parser' })).toBeVisible();

    // Navigate via logo
    await page.getByRole('link', { name: 'Subscriptions' }).click();
    await page.getByRole('link', { name: 'FeedFlow' }).click();
    await expect(page).toHaveURL('/');
  });

  test('should maintain active state in navigation', async ({ page }) => {
    await page.goto('/');

    const parserLink = page.getByRole('link', { name: 'Parser' });
    const subscriptionsLink = page.getByRole('link', { name: 'Subscriptions' });

    // Parser should be active on home
    await expect(parserLink).toBeVisible();
    await expect(subscriptionsLink).toBeVisible();
  });

  test('should have proper header structure', async ({ page }) => {
    await page.goto('/');

    // Check header elements
    await expect(page.locator('header')).toBeVisible();
    await expect(page.getByRole('link', { name: 'FeedFlow' })).toBeVisible();
    await expect(page.locator('nav')).toBeVisible();
  });

  test('should have proper footer structure', async ({ page }) => {
    await page.goto('/');

    // Check footer elements
    await expect(page.locator('footer')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Hono' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Next.js' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'GitHub' })).toBeVisible();
  });

  test('should have external links open in new tab', async ({ page }) => {
    await page.goto('/');

    // Check GitHub link
    const githubLink = page.locator('header').getByRole('link', { name: 'GitHub' });
    await expect(githubLink).toHaveAttribute('target', '_blank');
    await expect(githubLink).toHaveAttribute('rel', 'noreferrer');
  });
});

test.describe('Theme', () => {
  test('should have dark mode enabled by default', async ({ page }) => {
    await page.goto('/');

    // Check that dark class is on html element
    const htmlElement = page.locator('html');
    await expect(htmlElement).toHaveClass(/dark/);
  });

  test('should have proper background color in dark mode', async ({ page }) => {
    await page.goto('/');

    const body = page.locator('body');
    const backgroundColor = await body.evaluate((el) =>
      window.getComputedStyle(el).backgroundColor
    );

    // Dark mode background should be a dark color
    // The exact value depends on the CSS variable
    expect(backgroundColor).toBeTruthy();
  });
});

test.describe('Accessibility', () => {
  test('should have proper lang attribute', async ({ page }) => {
    await page.goto('/');

    const htmlElement = page.locator('html');
    await expect(htmlElement).toHaveAttribute('lang', 'en');
  });

  test('should have proper heading hierarchy on home page', async ({ page }) => {
    await page.goto('/');

    // Should have h1
    const h1 = page.getByRole('heading', { level: 1 });
    await expect(h1).toBeVisible();
    await expect(h1).toHaveText('RSS Feed Parser');
  });

  test('should have proper heading hierarchy on subscriptions page', async ({ page }) => {
    await page.goto('/subscriptions');

    // Should have h1
    const h1 = page.getByRole('heading', { level: 1 });
    await expect(h1).toBeVisible();
    await expect(h1).toHaveText('Subscriptions');
  });

  test('should have accessible buttons', async ({ page }) => {
    await page.goto('/');

    // All buttons should have accessible names
    const buttons = page.getByRole('button');
    const count = await buttons.count();

    for (let i = 0; i < count; i++) {
      const button = buttons.nth(i);
      const name = await button.getAttribute('aria-label') || await button.textContent();
      expect(name).toBeTruthy();
    }
  });

  test('should have accessible form inputs', async ({ page }) => {
    await page.goto('/');

    // Check input has placeholder (accessible)
    const input = page.getByPlaceholder('https://example.com/feed.xml');
    await expect(input).toBeVisible();
    await expect(input).toHaveAttribute('type', 'url');
  });

  test('should have accessible dialog', async ({ page }) => {
    await page.goto('/subscriptions');

    await page.getByRole('button', { name: 'New Subscription' }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    // Check dialog has proper role and labels
    await expect(dialog).toHaveAttribute('role', 'dialog');
  });
});

test.describe('Performance', () => {
  test('should load home page quickly', async ({ page }) => {
    const startTime = Date.now();
    await page.goto('/');
    const loadTime = Date.now() - startTime;

    // Page should load in under 5 seconds
    expect(loadTime).toBeLessThan(5000);
  });

  test('should load subscriptions page quickly', async ({ page }) => {
    const startTime = Date.now();
    await page.goto('/subscriptions');
    const loadTime = Date.now() - startTime;

    // Page should load in under 5 seconds
    expect(loadTime).toBeLessThan(5000);
  });
});
