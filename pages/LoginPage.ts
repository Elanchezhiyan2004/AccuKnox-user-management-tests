import { Page, expect } from '@playwright/test';

export class LoginPage {
  constructor(private page: Page) {}

  private usernameInput = () => this.page.locator('input[name="username"]');
  private passwordInput = () => this.page.locator('input[name="password"]');
  private loginButton = () => this.page.getByRole('button', { name: 'Login' });

  async goto() {
  await this.page.goto('/web/index.php/auth/login', { waitUntil: 'domcontentloaded', timeout: 60000 });
}

  async login(username: string, password: string) {
  await this.goto();
  // ✅ If already logged in (storageState), skip login form entirely
  if (!this.page.url().includes('/auth/login')) return;
  await this.usernameInput().waitFor({ state: 'visible', timeout: 30000 });
  await this.usernameInput().fill(username);
  await this.passwordInput().fill(password);
  await this.loginButton().click();
  await this.page.waitForURL(/\/web\/index\.php\/(?!auth)/, { timeout: 30000 });
}

  async assertLoginPageVisible() {
    await expect(this.page.getByRole('button', { name: 'Login' })).toBeVisible();
  }
}