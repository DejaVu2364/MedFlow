import { test, expect } from '@playwright/test';

test.describe('Mobile Responsiveness', () => {
    test.use({ viewport: { width: 375, height: 667 } }); // iPhone SE size

    test.beforeEach(async ({ page }) => {
        await page.goto('/login');
        await page.fill('[data-testid="login-email-input"]', 'doctor@medflow.ai');
        await page.fill('[data-testid="login-password-input"]', 'password123');
        await page.click('[data-testid="login-submit-button"]');
        await expect(page.getByTestId('dashboard-title')).toBeVisible({ timeout: 20000 });
    });

    test('dashboard should render correctly on mobile', async ({ page }) => {
        // Check if hamburger menu or similar exists (if implemented)
        // Or check if the grid stack is vertical.

        // In DashboardPage.tsx, the grid is `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`.
        // So on mobile, cards should be stacked.

        // We can check that the "Waiting Room" header is visible.
        await expect(page.getByText('Waiting Room').first()).toBeVisible();

        // Search bar should be visible
        await expect(page.getByPlaceholder('Search patients...')).toBeVisible();
    });

    test('patient detail navigation on mobile', async ({ page }) => {
        // Click first patient
        await page.click('h4 >> nth=0');

        // Check if Tabs are scrollable or stacked
        // The tabs container is `overflow-x-auto`.
        await expect(page.locator('.overflow-x-auto')).toBeVisible();

        // Navigate tabs
        await page.click('button:has-text("Vitals")');
        await expect(page.getByText('Quick Entry')).toBeVisible();
    });
});
