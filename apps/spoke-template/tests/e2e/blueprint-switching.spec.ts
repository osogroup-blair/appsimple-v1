import { expect, test, type Page } from '@playwright/test';

const SPOKE_URL = 'http://localhost:11404';
const TEST_EMAIL = 'ide-agent@system.local';
const TEST_PASSWORD = 'idepassword123';

type BlueprintVersion = {
  id: string;
  version: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  label?: string | null;
};

type BlueprintSummary = {
  id: string;
  name: string;
  versions?: BlueprintVersion[];
};

type StoredBlueprintState = {
  project?: { project_name?: string } | null;
  activeBlueprintId?: string | null;
  activeVersionId?: string | null;
  activeVersionStatus?: string | null;
};

async function login(page: Page) {
  await page.goto(`${SPOKE_URL}/auth/login`);
  await page.waitForSelector('[data-testid="login-page"][data-ready="true"]', { timeout: 15000 });
  await page.fill('[data-testid="login-email"]', TEST_EMAIL);
  await page.fill('[data-testid="login-password"]', TEST_PASSWORD);
  await page.click('[data-testid="login-submit"]');
  await page.waitForURL('**/', { timeout: 15000 });
}

async function getAuthToken(page: Page) {
  return page.evaluate(() => localStorage.getItem('admin-token') || localStorage.getItem('auth_token'));
}

async function getBlueprints(page: Page): Promise<BlueprintSummary[]> {
  const token = await getAuthToken(page);
  expect(token, 'expected auth token to exist after login').toBeTruthy();

  const response = await page.request.get(`${SPOKE_URL}/api/admin/blueprints?applicationId=spoke-template`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'x-app-source': 'admin-app',
      'X-App-Source': 'admin-app',
    },
  });

  expect(response.ok(), `failed to list blueprints: ${response.status()}`).toBe(true);
  return response.json();
}

async function getRuntimeActiveBlueprintId(page: Page): Promise<string | null> {
  const response = await page.request.get(`${SPOKE_URL}/api/apps/spoke-template/manifest`, {
    headers: { 'x-app-source': 'spoke-template' },
  });
  expect(response.ok(), `failed to load spoke manifest: ${response.status()}`).toBe(true);
  const payload = await response.json();
  return payload?.data?.activeBlueprint?.blueprintId ?? null;
}

async function getStoredBlueprintState(page: Page): Promise<StoredBlueprintState> {
  return page.evaluate(() => {
    const raw = localStorage.getItem('blueprint-v4-storage');
    if (!raw) return {};
    try {
      return JSON.parse(raw).state || {};
    } catch {
      return {};
    }
  });
}

async function openDesignTime(page: Page) {
  await page.goto(`${SPOKE_URL}/admin/design-time`);
  await expect(page.locator('body')).toContainText(/Blueprint Management Hub|SOLUTION BLUEPRINT/, { timeout: 20000 });
}

async function switchToBlueprintHub(page: Page) {
  const switchButton = page.getByText('Switch Blueprint', { exact: false });
  if (await switchButton.isVisible().catch(() => false)) {
    await switchButton.click();
  }
  await expect(page.getByText('Blueprint Management Hub')).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('heading', { name: 'Active Blueprint' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Alternative Blueprints' })).toBeVisible();
}

async function openArchitectureViaAppNavigation(page: Page) {
  await page.locator('main a[href="/admin/design-time/architecture"]').click();
  await expect(page.getByTestId('page-architecture')).toBeVisible({ timeout: 20000 });
}

test.describe('Spoke Design-Time Blueprint Switching', () => {
  test('shows the blueprint hub without duplicating the active blueprint and renders locked architecture', async ({ page }) => {
    const consoleFailures: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') consoleFailures.push(msg.text());
    });
    page.on('pageerror', err => consoleFailures.push(err.message));

    await login(page);

    const blueprints = await getBlueprints(page);
    const activeBlueprint = blueprints.find(bp => bp.versions?.some(v => v.status === 'PUBLISHED'));
    const activeDraft = activeBlueprint?.versions?.find(v => v.status === 'DRAFT');
    const activePublished = activeBlueprint?.versions?.find(v => v.status === 'PUBLISHED');

    test.skip(
      !activeBlueprint || !activePublished || !activeDraft,
      'Requires one active published spoke-template blueprint and its draft.'
    );

    const runtimeActiveBefore = await getRuntimeActiveBlueprintId(page);
    expect(runtimeActiveBefore).toBe(activeBlueprint!.id);

    await openDesignTime(page);
    await switchToBlueprintHub(page);

    const activeSection = page.locator('xpath=//h2[contains(.,"Active Blueprint")]/ancestor::div[contains(@class,"space-y-4")][1]');
    const alternativeSection = page.locator('xpath=//h2[contains(.,"Alternative Blueprints")]/ancestor::div[contains(@class,"space-y-4")][1]');

    await expect(activeSection.getByText(activeBlueprint!.name, { exact: true })).toBeVisible();
    await expect(alternativeSection.getByText(activeBlueprint!.name, { exact: true })).toHaveCount(0);
    await expect(activeSection.getByRole('button', { name: 'Iterate on Draft' })).toBeVisible();

    const viewActiveButton = activeSection.getByRole('button', { name: 'View Active' });
    await expect(viewActiveButton).toBeVisible();
    await viewActiveButton.click();

    await expect(page.getByTestId('page-design-overview')).toBeVisible({ timeout: 20000 });
    await expect.poll(() => getStoredBlueprintState(page)).toMatchObject({
      activeBlueprintId: activeBlueprint!.id,
      activeVersionId: activePublished!.id,
      activeVersionStatus: 'PUBLISHED',
    });

    await openArchitectureViaAppNavigation(page);
    await expect(page.getByText('Design Locked')).toBeVisible();
    await page.getByRole('button', { name: /Information/ }).click();
    await expect(page.getByRole('heading', { name: /Business Objects/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Add Object/ })).toHaveCount(0);
    await page.getByRole('button', { name: /Process/ }).click();
    await expect(page.getByRole('heading', { name: /Flow Items/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Add Flow/ })).toHaveCount(0);
    await page.getByRole('button', { name: /Resources/ }).click();
    await expect(page.getByRole('heading', { name: /Architecture Components/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Add Component/ })).toHaveCount(0);

    await openDesignTime(page);
    await switchToBlueprintHub(page);
    const iterateButton = activeSection.getByRole('button', { name: 'Iterate on Draft' });
    await expect(iterateButton).toBeVisible();
    await iterateButton.click();

    await expect(page.getByTestId('page-design-overview')).toBeVisible({ timeout: 20000 });
    await expect.poll(() => getStoredBlueprintState(page)).toMatchObject({
      activeBlueprintId: activeBlueprint!.id,
      activeVersionId: activeDraft!.id,
      activeVersionStatus: 'DRAFT',
    });

    await page.goto(SPOKE_URL);
    await expect(page.locator('#playwright-app-ready')).toBeAttached({ timeout: 15000 });
    const runtimeActiveAfter = await getRuntimeActiveBlueprintId(page);
    expect(runtimeActiveAfter).toBe(runtimeActiveBefore);

    const targetedConsoleFailures = consoleFailures.filter(message =>
      message.includes('Shield is not defined') ||
      message.includes('SpokeBlueprintLoader') ||
      message.includes('load loop')
    );
    expect(targetedConsoleFailures).toEqual([]);
  });

  test('keeps an alternative draft selection stable across refresh and architecture navigation', async ({ page }) => {
    await login(page);

    const blueprints = await getBlueprints(page);
    const activeBlueprint = blueprints.find(bp => bp.versions?.some(v => v.status === 'PUBLISHED'));
    const alternativeDraftBlueprint = blueprints.find(
      bp => bp.id !== activeBlueprint?.id && bp.versions?.some(v => v.status === 'DRAFT')
    );
    const alternativeDraft = alternativeDraftBlueprint?.versions?.find(v => v.status === 'DRAFT');

    test.skip(
      !activeBlueprint || !alternativeDraftBlueprint || !alternativeDraft,
      'Requires one active published spoke-template blueprint and one alternative draft blueprint.'
    );

    await openDesignTime(page);
    await switchToBlueprintHub(page);

    const alternativeSection = page.locator('xpath=//h2[contains(.,"Alternative Blueprints")]/ancestor::div[contains(@class,"space-y-4")][1]');
    const editDraftButtons = alternativeSection.getByRole('button', { name: 'Edit Draft' });
    expect(await editDraftButtons.count(), 'expected at least one alternative draft edit button').toBeGreaterThan(0);
    await editDraftButtons.first().click();

    await expect(page.getByTestId('page-design-overview')).toBeVisible({ timeout: 20000 });
    await expect.poll(() => getStoredBlueprintState(page)).toMatchObject({
      activeBlueprintId: alternativeDraftBlueprint!.id,
      activeVersionId: alternativeDraft!.id,
      activeVersionStatus: 'DRAFT',
    });

    await page.reload();
    await expect(page.getByTestId('page-design-overview')).toBeVisible({ timeout: 20000 });
    await expect.poll(() => getStoredBlueprintState(page)).toMatchObject({
      activeBlueprintId: alternativeDraftBlueprint!.id,
      activeVersionId: alternativeDraft!.id,
      activeVersionStatus: 'DRAFT',
    });

    await openArchitectureViaAppNavigation(page);
    await expect.poll(() => getStoredBlueprintState(page)).toMatchObject({
      activeBlueprintId: alternativeDraftBlueprint!.id,
    });
  });
});
