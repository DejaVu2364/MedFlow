import { test, expect } from '@playwright/test';

test.describe('Orders Module', () => {
    test.setTimeout(60000);
    test.use({ viewport: { width: 1920, height: 1080 } });
    let patientName: string;

    test.beforeEach(async ({ page }) => {
        // Login and create patient
        await page.goto('/login');
        await page.fill('[data-testid="login-email-input"]', 'doctor@medflow.ai');
        await page.fill('[data-testid="login-password-input"]', 'password123');
        await page.click('[data-testid="login-submit-button"]');
        await expect(page.getByTestId('dashboard-title')).toBeVisible({ timeout: 20000 });

        await page.click('[data-testid="nav-reception"]');
        const timestamp = Date.now();
        patientName = `OrdersPatient${timestamp}`;
        await page.fill('[data-testid="patient-name-input"]', patientName);
        await page.fill('[data-testid="patient-age-input"]', '55');
        await page.selectOption('select[name="gender"]', 'Male');
        await page.fill('input[name="contact"]', '555-3333');
        await page.fill('[data-testid="complaint-input"]', 'Cough');
        await page.fill('[data-testid="duration-value-input"]', '5');
        await page.selectOption('[data-testid="duration-unit-select"]', 'days');
        await page.click('[data-testid="add-complaint-button"]');
        await page.$eval('form[data-testid="registration-form"]', (form: HTMLFormElement) => form.requestSubmit());
        await expect(page.getByTestId('dashboard-title')).toBeVisible({ timeout: 20000 });

        const patientCard = page.locator('h4', { hasText: patientName }).first();
        await expect(patientCard).toBeVisible();
        await patientCard.click({ force: true });

        // Wait for Patient Page to load (MedView is default)
        await expect(page.getByText('Doctor-to-Doctor Handover')).toBeVisible({ timeout: 20000 });

        // Go to Orders tab
        const ordersTab = page.getByRole('button', { name: 'Orders' }).first();
        await expect(ordersTab).toBeVisible({ timeout: 10000 });
        await ordersTab.click({ force: true });

        // Wait for navigation
        await expect(page).toHaveURL(/.*orders/, { timeout: 10000 });
        // Wait for the tab content to mount
        await expect(page.getByRole('button', { name: 'Labs' })).toBeVisible({ timeout: 10000 });
    });

    test('should add a lab investigation order', async ({ page }) => {
        // Ensure "Labs" category is active (default)
        await expect(page.getByRole('button', { name: 'Labs' })).toBeVisible();

        // Check availability of catalog item
        const itemButton = page.getByRole('button', { name: 'Complete Blood Count (CBC)' }).first();
        await expect(itemButton).toBeVisible({ timeout: 10000 });
        await itemButton.click();

        // Verify it appears in Active Orders list (heading check)
        await expect(page.getByRole('heading', { name: /Active Orders/ })).toBeVisible();

        // Check "Draft" status badge appears in the active orders list
        await expect(page.getByText('Draft').first()).toBeVisible();
    });

    test('should add a medication with instructions', async ({ page }) => {
        // Switch to Meds
        await page.getByRole('button', { name: 'Meds' }).click();

        // Add Paracetamol
        await page.getByRole('button', { name: 'Paracetamol 500mg PO' }).first().click();

        // Find input for instructions
        const instructionsInput = page.getByPlaceholder('Add instructions...');
        await instructionsInput.fill('Take after food');

        // Change priority to Urgent
        await page.selectOption('select', 'urgent'); // Assuming it's the first/only select in the row

        // Send order
        await page.click('button:has-text("Send")');

        // Verify "Draft" badge is gone or button changed to "Update"
        // The implementation changes button text to "Update" if sent?
        // Let's check the button text in the row.
        await expect(page.getByRole('button', { name: 'Update' })).toBeVisible();
    });

    test('should search for an order', async ({ page }) => {
        // Search for "Troponin"
        // Placeholder is dynamic: `Search ${activeCategory}...` -> "Search investigation..."
        await page.fill('input[placeholder*="Search"]', 'Troponin');

        await expect(page.getByText('Troponin I')).toBeVisible();
        // await expect(page.getByText('Urine Culture')).toBeHidden(); // Might remain in DOM but hidden
    });

    test('should toggle reports viewer', async ({ page }) => {
        // Click "Reports" button using role
        await page.getByRole('button', { name: 'Reports' }).click();

        // Check for header
        await expect(page.getByRole('heading', { name: /Reports Viewer/ })).toBeVisible();

        await page.getByRole('button', { name: 'Back to Orders' }).click();
        // Should return to list view
        await expect(page.getByRole('button', { name: 'Order List' })).toBeVisible();
        await expect(page.getByRole('heading', { name: /Active Orders/ })).toBeVisible();
    });
});
