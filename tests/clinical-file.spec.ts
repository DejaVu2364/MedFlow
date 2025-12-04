import { test, expect } from '@playwright/test';

test.describe('Clinical File Module', () => {
    test.setTimeout(90000); // Higher timeout for complex interactions

    let patientName: string;

    test.beforeEach(async ({ page }) => {
        // 1. Login
        await page.goto('/login');
        await page.fill('[data-testid="login-email-input"]', 'doctor@medflow.ai');
        await page.fill('[data-testid="login-password-input"]', 'password123');
        await page.click('[data-testid="login-submit-button"]');
        await expect(page.getByTestId('dashboard-title')).toBeVisible({ timeout: 20000 });

        // 2. Register a fresh patient for this test suite
        await page.click('[data-testid="nav-reception"]');
        const timestamp = Date.now();
        patientName = `ClinicalTest${timestamp}`;
        await page.fill('[data-testid="patient-name-input"]', patientName);
        await page.fill('[data-testid="patient-age-input"]', '40');
        await page.selectOption('select[name="gender"]', 'Female');
        await page.fill('input[name="contact"]', '555-2222');
        await page.fill('[data-testid="complaint-input"]', 'Abdominal Pain');
        await page.fill('[data-testid="duration-value-input"]', '3');
        await page.selectOption('[data-testid="duration-unit-select"]', 'days');
        await page.click('[data-testid="add-complaint-button"]');

        await page.$eval('form[data-testid="registration-form"]', (form: HTMLFormElement) => form.requestSubmit());
        await expect(page.getByTestId('dashboard-title')).toBeVisible({ timeout: 20000 });

        // 3. Navigate to Patient Detail -> Clinical File
        const patientCard = page.locator('h4', { hasText: patientName }).first();
        await expect(patientCard).toBeVisible();
        await patientCard.click({ force: true });

        const clinicalTab = page.getByRole('button', { name: 'Clinical File' }).first();
        await expect(clinicalTab).toBeVisible({ timeout: 10000 });
        await clinicalTab.click();
        await expect(page.getByText('Presenting Complaint')).toBeVisible();
    });

    test('should allow editing HPI and using auto-format', async ({ page }) => {
        // Expand HPI section
        await page.click('text=History of Present Illness');

        // Type in HPI
        const hpiInput = page.getByTestId('hpi-input');
        await expect(hpiInput).toBeVisible();
        await hpiInput.fill('Patient reports severe pain in RLQ started 3 days ago.');

        // Test Template Badges
        await page.click('text=+ Onset');
        await expect(hpiInput).toHaveValue(/Onset:/);

        // Save
        await page.click('button:has-text("Save")');
        // Verify value persists (re-opening if it auto-collapsed)
        // Note: The UI might collapse on save.
        if (await hpiInput.isHidden()) {
            await page.click('text=History of Present Illness');
        }
        await expect(hpiInput).toContainText('Patient reports severe pain');
    });

    test('should allow adding associated symptoms', async ({ page }) => {
        await page.click('text=Associated Symptoms');

        // Click a badge
        await page.click('text=+ Fever');
        // The badge renders "Fever" (without the +). We check if it exists in the selected list.
        await expect(page.locator('.badge, .inline-flex', { hasText: /^Fever$/ }).first()).toBeVisible();

        // Add custom symptom
        const input = page.getByPlaceholder('Type symptom and press Enter...');
        await input.fill('Chills');
        await input.press('Enter');

        await expect(page.getByText('Chills')).toBeVisible();
    });

    test('should record allergies', async ({ page }) => {
        await page.click('text=Allergies');

        await page.click('text=Add Allergy');
        const substanceInput = page.getByPlaceholder('Substance');
        await substanceInput.fill('Penicillin');

        // Verify it exists
        await expect(substanceInput).toHaveValue('Penicillin');
    });

    test('should fill GPE details', async ({ page }) => {
        await page.click('text=General Physical Exam');

        // Select Appearance
        const appearanceSelect = page.locator('select').first(); // First select in this section
        await appearanceSelect.selectOption('Ill-looking');

        // Check flags
        await page.click('text=Pallor');

        // Generate AI Summary (mock/simulate click)
        const aiButton = page.getByText('Generate Summary');
        if (await aiButton.isVisible()) {
            await aiButton.click();
            // The loading state "Summarizing..." might be too fast to catch.
            // We just wait for the result or the loading state to disappear.
            await expect(page.getByText('AI Summary:')).toBeVisible({ timeout: 15000 });
        }
    });

    test('should allow sign-off flow', async ({ page }) => {
        // Scroll to bottom
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

        const signOffButton = page.getByText('Sign Off & Generate Plan');
        await expect(signOffButton).toBeVisible();

        // Verify alert/confirm logic
        page.on('dialog', dialog => dialog.accept());
        await signOffButton.click();

        // Should eventually show "Clinical File Signed"
        await expect(page.getByText('Clinical File Signed')).toBeVisible({ timeout: 15000 });

        // Inputs should be disabled
        await page.click('text=History of Present Illness');
        const hpiInput = page.getByTestId('hpi-input');
        await expect(hpiInput).toBeDisabled();
    });
});
