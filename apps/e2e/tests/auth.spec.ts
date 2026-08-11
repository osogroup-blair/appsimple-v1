import { test, expect } from '@playwright/test';

const TEST_EMAIL = 'ide-agent@system.local';
const TEST_PASSWORD = 'idepassword123';

test.describe('Authentication Flows', () => {

  test('AUTH-01 & AUTH-02: Admin App Login Flow', async ({ page }) => {
    // 1. Navigate
    await page.goto('http://localhost:11401/');
    
    // 2. Validate Render
    const emailInput = page.locator('[data-testid="login-email"]');
    await expect(emailInput).toBeVisible();

    // 3. Fill Credentials
    await emailInput.fill(TEST_EMAIL);
    await page.locator('[data-testid="login-password"]').fill(TEST_PASSWORD);
    
    // 4. Submit
    await page.locator('[data-testid="login-submit"]').click();

    // 5. Assert successful redirect to dashboard
    // The admin dashboard lands on /admin
    await expect(page).toHaveURL(/.*\/admin/);
    await expect(page.locator('text=Super Admin')).toBeVisible();
  });

  test('AUTH-03 & AUTH-04: Spoke Template Login Flow', async ({ page }) => {
    // 1. Navigate directly to login to avoid router race conditions
    await page.goto('http://localhost:11404/auth/login');
    
    // 2. Validate Render
    const emailInput = page.locator('[data-testid="login-email"]');
    await expect(emailInput).toBeVisible();

    // 3. Fill Credentials
    await emailInput.fill(TEST_EMAIL);
    await page.locator('[data-testid="login-password"]').fill(TEST_PASSWORD);
    
    // 4. Submit
    await page.locator('[data-testid="login-submit"]').click();

    // 5. Assert successful redirect
    // Spoke Template lands on / or /admin
    await expect(page).toHaveURL(/.*\/admin|.*\/dashboard|\//);
    await expect(page.locator('text=Super Admin')).toBeVisible();
  });

});
