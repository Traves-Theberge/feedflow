import { test, expect } from '@playwright/test';

test.describe('Subscriptions Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/subscriptions');
  });

  test('should display the page title and description', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Subscriptions' })).toBeVisible();
    await expect(page.getByText('Manage webhook subscriptions for RSS feeds')).toBeVisible();
  });

  test('should display the new subscription button', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'New Subscription' })).toBeVisible();
  });

  test('should open create subscription dialog', async ({ page }) => {
    await page.getByRole('button', { name: 'New Subscription' }).click();

    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Create Subscription' })).toBeVisible();
    await expect(
      page.getByText('Set up a webhook subscription to receive feed updates')
    ).toBeVisible();
  });

  test('should display form fields in dialog', async ({ page }) => {
    await page.getByRole('button', { name: 'New Subscription' }).click();

    await expect(page.getByLabel('Feed URL')).toBeVisible();
    await expect(page.getByLabel('Webhook URL')).toBeVisible();
    await expect(page.getByLabel('Format')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancel' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create Subscription' })).toBeVisible();
  });

  test('should close dialog when clicking cancel', async ({ page }) => {
    await page.getByRole('button', { name: 'New Subscription' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
  });

  test('should validate feed URL format', async ({ page }) => {
    await page.getByRole('button', { name: 'New Subscription' }).click();

    // Fill with invalid URL
    await page.getByPlaceholder('https://example.com/feed.xml').fill('not-a-url');
    await page.getByPlaceholder('https://hooks.slack.com/...').fill('https://hooks.slack.com/test');

    await page.getByRole('button', { name: 'Create Subscription' }).click();

    // Should show validation error
    await expect(page.getByText('Please enter a valid URL')).toBeVisible();
  });

  test('should validate webhook URL format', async ({ page }) => {
    await page.getByRole('button', { name: 'New Subscription' }).click();

    // Fill with valid feed URL but invalid webhook URL
    await page.getByPlaceholder('https://example.com/feed.xml').fill('https://example.com/feed.xml');
    await page.getByPlaceholder('https://hooks.slack.com/...').fill('invalid-webhook');

    await page.getByRole('button', { name: 'Create Subscription' }).click();

    // Should show validation error
    await expect(page.getByText('Please enter a valid URL')).toBeVisible();
  });

  test('should validate required fields', async ({ page }) => {
    await page.getByRole('button', { name: 'New Subscription' }).click();

    // Submit without filling any fields
    await page.getByRole('button', { name: 'Create Subscription' }).click();

    // Should show validation errors
    await expect(page.getByText('URL is required').first()).toBeVisible();
  });

  test('should display format options in select', async ({ page }) => {
    await page.getByRole('button', { name: 'New Subscription' }).click();

    // Click on the format select
    await page.getByRole('combobox').click();

    // Check format options
    await expect(page.getByRole('option', { name: /Slack/ })).toBeVisible();
    await expect(page.getByRole('option', { name: /Discord/ })).toBeVisible();
    await expect(page.getByRole('option', { name: /Telegram/ })).toBeVisible();
    await expect(page.getByRole('option', { name: /JSON/ })).toBeVisible();
  });

  test('should allow selecting different formats', async ({ page }) => {
    await page.getByRole('button', { name: 'New Subscription' }).click();

    // Click on the format select
    await page.getByRole('combobox').click();

    // Select Discord
    await page.getByRole('option', { name: /Discord/ }).click();

    // The select should now show Discord
    await expect(page.getByRole('combobox')).toHaveText(/Discord/);
  });
});

test.describe('Subscriptions Page - Empty State', () => {
  test('should display empty state when no subscriptions exist', async ({ page }) => {
    await page.goto('/subscriptions');

    // Wait for loading to complete
    await page.waitForTimeout(1000);

    // Check for empty state or subscription list
    const emptyState = page.getByText('No subscriptions yet');
    const subscriptionList = page.locator('[data-testid="subscription-card"]');

    // One of these should be visible
    const hasEmptyState = await emptyState.isVisible().catch(() => false);
    const hasSubscriptions = (await subscriptionList.count()) > 0;

    expect(hasEmptyState || hasSubscriptions).toBe(true);
  });

  test('should show create button in empty state', async ({ page }) => {
    await page.goto('/subscriptions');
    await page.waitForTimeout(1000);

    const emptyState = page.getByText('No subscriptions yet');
    if (await emptyState.isVisible()) {
      await expect(
        page.getByRole('button', { name: 'Create your first subscription' })
      ).toBeVisible();
    }
  });
});

test.describe('Subscriptions Page - Responsive Design', () => {
  test('should be responsive on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/subscriptions');

    await expect(page.getByRole('heading', { name: 'Subscriptions' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'New Subscription' })).toBeVisible();
  });

  test('should have proper dialog on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/subscriptions');

    await page.getByRole('button', { name: 'New Subscription' }).click();

    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByLabel('Feed URL')).toBeVisible();
  });
});

test.describe('Subscriptions Page - Keyboard Accessibility', () => {
  test('should be keyboard accessible', async ({ page }) => {
    await page.goto('/subscriptions');

    // Tab to the New Subscription button
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');

    const button = page.getByRole('button', { name: 'New Subscription' });

    // Press Enter to open dialog
    await page.keyboard.press('Enter');

    // Dialog should be visible
    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('should trap focus within dialog', async ({ page }) => {
    await page.goto('/subscriptions');

    await page.getByRole('button', { name: 'New Subscription' }).click();

    // Tab through the dialog
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');

    // Focus should still be within dialog
    const focusedElement = await page.evaluate(() => {
      return document.activeElement?.closest('[role="dialog"]') !== null;
    });

    expect(focusedElement).toBe(true);
  });

  test('should close dialog with Escape key', async ({ page }) => {
    await page.goto('/subscriptions');

    await page.getByRole('button', { name: 'New Subscription' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).not.toBeVisible();
  });
});
