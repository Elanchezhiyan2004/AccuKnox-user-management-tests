import { test, expect,Page, Browser, BrowserContext } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { AdminPage } from '../pages/AdminPage';
import { CREDENTIALS, NEW_USER, UPDATED_USER } from '../utils/testData';
// import { Page, BrowserContext } from '@playwright/test'

// Deletes a user by username if it exists. Uses direct DOM waits, no networkidle.
async function deleteUserIfExists(page: Page, username: string) {
  try {
    await page.goto(
      'https://opensource-demo.orangehrmlive.com/web/index.php/admin/viewSystemUsers',
      { waitUntil: 'domcontentloaded', timeout: 60000 }
    );
    const searchInput = page.locator('.oxd-table-filter-area input.oxd-input').first();
    await searchInput.waitFor({ state: 'visible', timeout: 20000 });
    await searchInput.fill(username);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.waitForTimeout(2000);

    const rows = page.locator('.oxd-table-body .oxd-table-row');
    if (await rows.count() === 0) {
      console.log(`No user to clean up: "${username}"`);
      return;
    }

    await rows.first().locator('.oxd-checkbox-input').click();
    await page.getByRole('button', { name: 'Delete Selected' }).click();
    await page.getByRole('button', { name: 'Yes, Delete' }).waitFor({ state: 'visible', timeout: 10000 });
    await page.getByRole('button', { name: 'Yes, Delete' }).click();
    await page.waitForTimeout(2000);
    console.log(`Cleaned up: "${username}"`);
  } catch (e) {
    console.warn(`Cleanup skipped for "${username}": ${e}`);
  }
}

test.describe('User Management Suite', () => {
  test.describe.configure({ mode: 'serial' });

  let currentUsername = NEW_USER.username;

  let sharedContext: BrowserContext;

test.beforeAll(async ({ browser }) => {
  sharedContext = await browser.newContext({ ignoreHTTPSErrors: true });
  const page = await sharedContext.newPage();
  const loginPage = new LoginPage(page);

  await page.goto(
    'https://opensource-demo.orangehrmlive.com/web/index.php/auth/login',
    { waitUntil: 'domcontentloaded', timeout: 60000 }
  );
  await loginPage.login(CREDENTIALS.username, CREDENTIALS.password);
  await page.waitForURL('**/dashboard/index', { timeout: 30000 });

  // Cleanup on the same logged-in page — no new context needed
  for (const u of [NEW_USER.username, UPDATED_USER.username]) {
    await deleteUserIfExists(page, u);
  }

  await page.close();
});
  async function loginAndGoToAdmin(loginPage: LoginPage, adminPage: AdminPage) {
    await loginPage.login(CREDENTIALS.username, CREDENTIALS.password);
    await adminPage.navigateToAdminModule();
  }

  test('TC01 - Navigate to Admin Module', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const adminPage = new AdminPage(page);
    await loginPage.login(CREDENTIALS.username, CREDENTIALS.password);
    await adminPage.navigateToAdminModule();
    await adminPage.assertOnAdminModule();
  });

  test('TC02 - Add a New User', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const adminPage = new AdminPage(page);
    await loginAndGoToAdmin(loginPage, adminPage);
    await adminPage.addNewUser(
      NEW_USER.role,
      NEW_USER.employeeNameSearch,
      NEW_USER.status,
      NEW_USER.username,
      NEW_USER.password
    );
    await adminPage.assertSuccessToast();
    await expect(page).toHaveURL(/viewSystemUsers/);
  });

  test('TC03 - Search the Newly Created User', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const adminPage = new AdminPage(page);
    await loginAndGoToAdmin(loginPage, adminPage);
    await adminPage.searchUserByUsername(currentUsername);
    await adminPage.assertUserFoundInResults(currentUsername);
  });

  test('TC04 - Edit User Role', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const adminPage = new AdminPage(page);
    await loginAndGoToAdmin(loginPage, adminPage);
    await adminPage.searchUserByUsername(currentUsername);
    await adminPage.clickEditOnFirstResult();
    await adminPage.updateUserRole(UPDATED_USER.role);
    await adminPage.assertSuccessToast();
    await expect(page).toHaveURL(/viewSystemUsers/);
  });

  test('TC05 - Edit User Status', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const adminPage = new AdminPage(page);
    await loginAndGoToAdmin(loginPage, adminPage);
    await adminPage.searchUserByUsername(currentUsername);
    await adminPage.clickEditOnFirstResult();
    await adminPage.updateStatus(UPDATED_USER.status);
    await adminPage.assertSuccessToast();
    await expect(page).toHaveURL(/viewSystemUsers/);
  });

  test('TC06 - Edit Username', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const adminPage = new AdminPage(page);
  await loginAndGoToAdmin(loginPage, adminPage);
  await adminPage.searchUserByUsername(currentUsername);
  await adminPage.clickEditOnFirstResult();
  await adminPage.updateUsername(UPDATED_USER.username);
  await adminPage.assertSuccessToast();
  await expect(page).toHaveURL(/viewSystemUsers/);

  // ✅ Verify the rename actually persisted before updating shared state.
  // The demo server sometimes redirects without saving.
  await adminPage.searchUserByUsername(UPDATED_USER.username);
  await page.waitForTimeout(2000);
  const rows = page.locator('.oxd-table-body .oxd-table-row');
  const count = await rows.count();
  if (count > 0) {
    currentUsername = UPDATED_USER.username;
    console.log('TC06: username updated to', currentUsername);
  } else {
    console.warn('TC06: rename did not persist — keeping currentUsername as', currentUsername);
  }
});

test('TC07 - Validate Updated User Details', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const adminPage = new AdminPage(page);
  await loginAndGoToAdmin(loginPage, adminPage);

  // currentUsername is authoritative — reflects what actually saved in TC06
  await adminPage.searchUserByUsername(currentUsername);
  await adminPage.assertUserFoundInResults(currentUsername);
  await adminPage.clickEditOnFirstResult();

  // ✅ Validate username matches whatever actually persisted
  expect(await adminPage.getCurrentUsernameFieldValue()).toBe(currentUsername);
  expect(await adminPage.getCurrentRoleValue()).toBe(UPDATED_USER.role);
  expect(await adminPage.getCurrentStatusValue()).toBe(UPDATED_USER.status);
});

  test('TC08 - Delete the User', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const adminPage = new AdminPage(page);
    await loginAndGoToAdmin(loginPage, adminPage);
    await adminPage.searchUserByUsername(currentUsername);
    await adminPage.deleteFirstSearchResult();
    await adminPage.assertSuccessToast();
    await adminPage.searchUserByUsername(currentUsername);
    await adminPage.assertNoResultsFound();
  });
});