import { test, expect } from '@playwright/test';

test.describe('Visual Readiness Audit', () => {
    test.setTimeout(90000);

    test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width: 1920, height: 1080 });
        await page.goto('/');
    });

    test('capture screenshots of critical workflows', async ({ page }) => {
        // 1. Login Page
        // Use a known state where we are logged out if possible, but the app auto-logs in via mock/cache in some envs.
        // Assuming we start at login or dashboard.
        const loginInput = page.locator('[data-testid="login-email-input"]');
        if (await loginInput.isVisible()) {
            await page.screenshot({ path: 'screenshots/1_login_page.png' });
            await loginInput.fill('doctor@medflow.ai');
            await page.fill('[data-testid="login-password-input"]', 'password123');
            await page.click('[data-testid="login-submit-button"]');
        }
        await expect(page.getByTestId('dashboard-title')).toBeVisible({ timeout: 20000 });

        // 2. Dashboard
        await page.screenshot({ path: 'screenshots/2_dashboard.png' });

        // 3. Reception (Registration)
        await page.click('[data-testid="nav-reception"]');
        await expect(page.locator('[data-testid="register-patient-button"]')).toBeVisible();
        await page.fill('[data-testid="patient-name-input"]', 'VisualTest Patient');
        await page.fill('[data-testid="patient-age-input"]', '50');
        await page.selectOption('select[name="gender"]', 'Female');
        await page.fill('input[name="contact"]', '555-0000');
        await page.fill('[data-testid="complaint-input"]', 'Visual verification test');
        await page.fill('[data-testid="duration-value-input"]', '1');
        await page.selectOption('[data-testid="duration-unit-select"]', 'days');
        await page.click('[data-testid="add-complaint-button"]');

        await page.screenshot({ path: 'screenshots/3_reception_form.png' });

        await page.$eval('form[data-testid="registration-form"]', (form: HTMLFormElement) => form.requestSubmit());
        await expect(page.getByTestId('dashboard-title')).toBeVisible({ timeout: 20000 });

        // 4. Patient Detail
        const patientCard = page.locator('h4', { hasText: 'VisualTest Patient' });
        await expect(patientCard).toBeVisible();
        await patientCard.click({ force: true });
        await expect(page.getByRole('button', { name: 'MedView' }).first()).toBeVisible();

        await page.screenshot({ path: 'screenshots/4_patient_detail_summary.png' });

        // 5. Rounds Tab
        const roundsTab = page.getByRole('button', { name: 'Rounds' }).first();
        await roundsTab.click({ force: true });
        await expect(page.getByText('Daily Progress Note (SOAP)')).toBeVisible({ timeout: 15000 });

        await page.screenshot({ path: 'screenshots/5_rounds_tab.png' });

        // 6. Discharge Summary
        // Navigate
        await page.locator('button', { hasText: 'Discharge' }).first().click();
        await expect(page).toHaveURL(/\/discharge/, { timeout: 15000 });
        await expect(page.locator('h1', { hasText: 'Discharge Summary' })).toBeVisible({ timeout: 20000 });

        // Wait for content to settle
        await page.waitForTimeout(2000);
        await page.screenshot({ path: 'screenshots/6_discharge_summary.png' });
    });
});
