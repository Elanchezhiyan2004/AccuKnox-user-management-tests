import { test as setup } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { CREDENTIALS } from '../utils/testData';

setup('authenticate', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.login(CREDENTIALS.username, CREDENTIALS.password);
  await page.waitForURL(/\/web\/index\.php\/(?!auth)/, { timeout: 30000 });
  // ✅ Save session to auth.json — all tests reuse this
  await page.context().storageState({ path: 'auth.json' });
});