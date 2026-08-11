import { test, expect } from '@playwright/test';

test.describe('End-to-End Form Binding Workflow', () => {

  test('should create a contact form entirely through the UI and submit data', async ({ page }) => {
    // 1. Log in
    await page.goto('http://localhost:11404/auth/login');
    
    await page.waitForSelector('[data-testid="login-email"]', { timeout: 10000 });
    await page.fill('[data-testid="login-email"]', 'ide-agent@system.local');
    await page.fill('[data-testid="login-password"]', 'idepassword123');
    await page.click('[data-testid="login-submit"]');
    
    // After direct login to /auth/login, it redirects to /
    await page.waitForURL('**/', { timeout: 10000 });
    
    // 2. Go to Admin Dashboard explicitly
    await page.goto('http://localhost:11404/admin');
    await page.waitForSelector('text=PLATFORM SERVICES', { timeout: 15000 });

    // 2. Create Sitemap Node
    await page.goto('http://localhost:11404/admin/site-structure/navigation');
    await page.waitForSelector('button:has-text("Add Node")', { timeout: 10000 });
    
    await page.click('button:has-text("Add Node")');
    await page.waitForTimeout(1000); // Wait for API and UI transition
    
    const rightPanelInputs = page.locator('.w-\\[400px\\] input');
    if (await rightPanelInputs.count() >= 2) {
      await rightPanelInputs.nth(0).fill('Contact Us');
      await rightPanelInputs.nth(0).blur(); // Trigger save
      await page.waitForTimeout(500);
      await rightPanelInputs.nth(1).fill('/admin/contact-e2e');
      await rightPanelInputs.nth(1).blur();
      await page.waitForTimeout(500);
    }

    // 3. Create Forms Binding
    await page.goto('http://localhost:11404/admin/bindings/forms');
    await page.waitForSelector('button:has-text("New Binding")', { timeout: 10000 });
    
    await page.click('button:has-text("New Binding")');
    await page.waitForTimeout(500);

    const nameInput = page.locator('input').first();
    await nameInput.fill('contact-binding-e2e');

    // Default target schema is FormSubmission, so we just add field mapping
    await page.click('button:has-text("Add Field Mapping")');
    const sourceInputs = page.locator('input[placeholder="e.g. customerEmail"]');
    await sourceInputs.last().fill('email');
    const targetInputs = page.locator('input[placeholder="Inbox JSON Key"]');
    await targetInputs.last().fill('email');

    await page.click('button:has-text("Save Binding Configuration")');
    await page.waitForTimeout(1500);

    // 4. Create Advanced Page
    await page.goto('http://localhost:11404/admin/site-structure/pages');
    await page.waitForSelector('button:has-text("Create Page")', { timeout: 10000 });
    await page.click('button:has-text("Create Page")');
    await page.waitForSelector('text=Create New Page');
    
    await page.fill('input[placeholder="e.g. User Dashboard"]', 'Contact Us');
    await page.fill('input[placeholder="e.g. /admin/dashboard"]', '/admin/contact-e2e');
    await page.click('[data-testid="select-page-component"]');
    await page.click('text=Advanced IDE');
    await page.click('button:has-text("Create Page")');

    await page.waitForSelector('text=Advanced Page Builder', { timeout: 15000 });
    await page.waitForTimeout(2000); // Give Monaco time to init

    // 5. Inject Form JSX into Monaco Editor
    const formCode = `
export default function ContactPage() {
  const handleSubmit = (e) => {
    e.preventDefault();
      fetch('/api/public/forms/contact-binding-e2e/submit', { 
      method: 'POST', 
      headers: {'Content-Type': 'application/json'}, 
      body: JSON.stringify({ email: e.target.email.value })
    })
    .then(res => res.json())
    .then(data => {
       if (data.success) {
           const statusNode = document.getElementById('status-msg');
           if (statusNode) statusNode.innerText = 'Success! Added contact.';
       }
    });
  };
  return (
    <div className="p-8 max-w-md mx-auto bg-white rounded shadow border mt-10 text-black">
      <h1 className="text-2xl mb-4 font-bold text-slate-800">Contact Us</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <input name="email" type="email" placeholder="Enter your email" className="border border-slate-300 p-2 rounded text-slate-800" required />
        <button type="submit" className="bg-blue-600 text-white p-2 rounded font-bold hover:bg-blue-700" id="submit-btn">Submit</button>
      </form>
      <div id="status-msg" className="mt-4 text-emerald-600 font-bold"></div>
    </div>
  );
}`;
    
    await page.evaluate((code) => {
      // @ts-ignore
      if (window.monaco) {
        // @ts-ignore
        const models = window.monaco.editor.getModels();
        if (models.length > 0) {
          models[0].setValue(code);
        }
      }
    }, formCode);
    
    await page.click('button:has-text("Save Page")');
    await page.waitForTimeout(1500);

    // 6. Test the Live Page!
    await page.goto('http://localhost:11404/admin/contact-e2e');
    
    // Wait for the form to render
    const emailInput = page.locator('input[name="email"]');
    await expect(emailInput).toBeVisible({ timeout: 10000 });

    await emailInput.fill('test-live@example.com');
    await page.click('button[id="submit-btn"]');

    // Verify success message
    const statusMsg = page.locator('text=Success! Added contact.');
    await expect(statusMsg).toBeVisible({ timeout: 10000 });
  });

});
