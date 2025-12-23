import { test, expect } from '@playwright/test';

test.describe('Home Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should display the page title and description', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'RSS Feed Parser' })).toBeVisible();
    await expect(page.getByText('Paste any RSS or Atom feed URL')).toBeVisible();
  });

  test('should display the input field and parse button', async ({ page }) => {
    await expect(page.getByPlaceholder('https://example.com/feed.xml')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Parse Feed' })).toBeVisible();
  });

  test('should display example feed buttons', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Hacker News' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'xkcd' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'TechCrunch' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Lobsters' })).toBeVisible();
  });

  test('should display empty state when no feed is loaded', async ({ page }) => {
    await expect(page.getByText('No feed loaded')).toBeVisible();
    await expect(
      page.getByText('Enter an RSS or Atom feed URL above')
    ).toBeVisible();
  });

  test('should fill input when clicking example feed', async ({ page }) => {
    await page.getByRole('button', { name: 'Hacker News' }).click();
    const input = page.getByPlaceholder('https://example.com/feed.xml');
    await expect(input).toHaveValue('https://hnrss.org/frontpage');
  });

  test('should show error toast when parsing without URL', async ({ page }) => {
    const input = page.getByPlaceholder('https://example.com/feed.xml');
    await input.fill('');
    await page.getByRole('button', { name: 'Parse Feed' }).click();
    await expect(page.getByText('Please enter a feed URL')).toBeVisible();
  });

  test('should have proper navigation links', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Parser' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Subscriptions' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'FeedFlow' })).toBeVisible();
  });

  test('should navigate to subscriptions page', async ({ page }) => {
    await page.getByRole('link', { name: 'Subscriptions' }).click();
    await expect(page).toHaveURL('/subscriptions');
    await expect(page.getByRole('heading', { name: 'Subscriptions' })).toBeVisible();
  });
});

test.describe('Home Page - Feed Parsing', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should show loading state when parsing feed', async ({ page }) => {
    const input = page.getByPlaceholder('https://example.com/feed.xml');
    await input.fill('https://xkcd.com/atom.xml');

    // Start parsing
    await page.getByRole('button', { name: 'Parse Feed' }).click();

    // Check for loading state
    await expect(page.getByText('Parsing...')).toBeVisible();
  });

  // Note: This test requires the API to be running
  test.skip('should parse and display feed items', async ({ page }) => {
    const input = page.getByPlaceholder('https://example.com/feed.xml');
    await input.fill('https://xkcd.com/atom.xml');
    await page.getByRole('button', { name: 'Parse Feed' }).click();

    // Wait for feed to be loaded
    await expect(page.getByText('items')).toBeVisible({ timeout: 10000 });

    // Check for output panel
    await expect(page.getByRole('heading', { name: 'Output' })).toBeVisible();

    // Check for format tabs
    await expect(page.getByRole('tab', { name: 'JSON' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Slack' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Discord' })).toBeVisible();
  });
});

test.describe('Home Page - Responsive Design', () => {
  test('should be responsive on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'RSS Feed Parser' })).toBeVisible();
    await expect(page.getByPlaceholder('https://example.com/feed.xml')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Parse Feed' })).toBeVisible();
  });

  test('should be responsive on tablet', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'RSS Feed Parser' })).toBeVisible();
    await expect(page.getByPlaceholder('https://example.com/feed.xml')).toBeVisible();
  });
});

test.describe('Home Page - Keyboard Navigation', () => {
  test('should submit form on Enter key', async ({ page }) => {
    await page.goto('/');
    const input = page.getByPlaceholder('https://example.com/feed.xml');
    await input.fill('https://example.com/feed.xml');
    await input.press('Enter');

    // Should start loading
    await expect(page.getByText('Parsing...')).toBeVisible();
  });

  test('should be keyboard accessible', async ({ page }) => {
    await page.goto('/');

    // Tab to input
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');

    // Input should be focused
    const input = page.getByPlaceholder('https://example.com/feed.xml');
    await expect(input).toBeFocused();
  });
});
