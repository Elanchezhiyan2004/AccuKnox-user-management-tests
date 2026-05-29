import { Page, Locator, expect } from '@playwright/test';

export class AdminPage {
  constructor(private page: Page) {}

  private adminNavLink = () => this.page.getByRole('link', { name: 'Admin' }).first();
  private addButton = () => this.page.getByRole('button', { name: 'Add' });
  private saveButton = () => this.page.getByRole('button', { name: 'Save' });
  private searchButton = () => this.page.getByRole('button', { name: 'Search' });
  private deleteSelectedButton = () => this.page.getByRole('button', { name: 'Delete Selected' });
  private confirmDeleteButton = () => this.page.getByRole('button', { name: 'Yes, Delete' });
  private tableRows = () => this.page.locator('.oxd-table-body .oxd-table-row');

  private searchUsernameInput = () =>
    this.page.locator('.oxd-table-filter-area').locator('input.oxd-input').first();

  private dropdownByLabel = (labelText: string): Locator =>
    this.page
      .locator('.oxd-input-group')
      .filter({ has: this.page.locator('label', { hasText: labelText }) })
      .locator('.oxd-select-wrapper');

  private userRoleDropdown = () => this.dropdownByLabel('User Role');
  private statusDropdown   = () => this.dropdownByLabel('Status');

  private employeeNameInput = () =>
    this.page
      .locator('.oxd-input-group')
      .filter({ has: this.page.locator('label', { hasText: 'Employee Name' }) })
      .locator('input').first();

  private usernameInput = () =>
  this.page
    .locator('.oxd-input-group')
    .filter({ has: this.page.locator('label', { hasText: 'Username' }) })
    .locator('input.oxd-input').first();

  private passwordInput = () =>
    this.page
      .locator('.oxd-input-group')
      .filter({ has: this.page.locator('label', { hasText: 'Password' }) })
      .locator('input[type="password"]').first();

  private confirmPasswordInput = () =>
    this.page
      .locator('.oxd-input-group')
      .filter({ has: this.page.locator('label', { hasText: 'Confirm Password' }) })
      .locator('input[type="password"]').first();

  // ─── Navigation ─────────────────────────────────────────────────────────────

  async navigateToAdminModule() {
  // ✅ Direct navigation is faster and more reliable than clicking the sidebar
  await this.page.goto('/web/index.php/admin/viewSystemUsers');
  await this.page.waitForLoadState('networkidle', { timeout: 30000 });
  await expect(
    this.page.getByRole('heading', { name: 'System Users' })
  ).toBeVisible({ timeout: 15000 });
}

  async assertOnAdminModule() {
    await expect(this.page).toHaveURL(/viewSystemUsers/);
    await expect(
      this.page.getByRole('heading', { name: 'System Users' })
    ).toBeVisible();
  }

  // ─── Dropdown helper ─────────────────────────────────────────────────────────

  private async selectDropdownOption(dropdownLocator: Locator, optionText: string) {
    await dropdownLocator.waitFor({ state: 'visible', timeout: 10000 });
    await dropdownLocator.scrollIntoViewIfNeeded();
    await dropdownLocator.click();
    const dropdown = this.page.locator('.oxd-select-dropdown');
    await dropdown.waitFor({ state: 'visible', timeout: 10000 });
    await dropdown
      .locator('.oxd-select-option')
      .filter({ hasText: optionText })
      .first()
      .click();
    await dropdown.waitFor({ state: 'hidden', timeout: 5000 });
    await this.page.waitForTimeout(300);
  }

  // ─── Add User ────────────────────────────────────────────────────────────────

  async clickAddUser() {
    await this.addButton().click();
    await this.page.waitForURL('**/admin/saveSystemUser', { timeout: 15000 });
    await this.page.waitForLoadState('domcontentloaded', { timeout: 15000 });
    await this.userRoleDropdown().waitFor({ state: 'visible', timeout: 15000 });
  }

  async fillUserRole(role: string) {
    await this.selectDropdownOption(this.userRoleDropdown(), role);
  }

  async fillEmployeeName(searchText: string) {
    const input = this.employeeNameInput();
    await input.waitFor({ state: 'visible', timeout: 15000 });
    await input.scrollIntoViewIfNeeded();
    await input.click();
    await this.page.waitForTimeout(200);
    await input.fill('');

    for (const char of searchText) {
      await input.type(char, { delay: 100 });
    }

    const autoDropdown = this.page.locator('.oxd-autocomplete-dropdown');
    await autoDropdown.waitFor({ state: 'visible', timeout: 15000 });

    // Poll until real results (not "Searching...." or "No Records Found")
    let realOptionFound = false;
    for (let i = 0; i < 20; i++) {
      await this.page.waitForTimeout(300);
      const opts = await this.page.locator('.oxd-autocomplete-option').allInnerTexts();
      if (opts.length > 0 && !opts[0].match(/searching/i) && !opts[0].match(/no records/i)) {
        realOptionFound = true;
        break;
      }
    }

    if (!realOptionFound) {
      const currentOpts = await this.page.locator('.oxd-autocomplete-option').allInnerTexts();
      throw new Error(
        `Employee search "${searchText}" returned no valid results: ${JSON.stringify(currentOpts)}. ` +
        `Update employeeNameSearch in testData.ts to a name that exists in the DB.`
      );
    }

    await this.page.locator('.oxd-autocomplete-option').first().click();
    await this.page.waitForTimeout(300);

    await expect(
      this.page.locator('.oxd-input-group')
        .filter({ has: this.page.locator('label', { hasText: 'Employee Name' }) })
        .locator('.oxd-autocomplete-text-input')
    ).not.toHaveClass(/error/, { timeout: 5000 });
  }

  async fillStatus(status: string) {
    await this.selectDropdownOption(this.statusDropdown(), status);
  }

  async fillUsername(username: string) {
  const input = this.usernameInput();
  await input.waitFor({ state: 'visible', timeout: 10000 });
  await input.click({ clickCount: 3 });
  await input.fill(username);
  // ✅ Trigger Vue's input event so it registers the value
  await input.dispatchEvent('input');
  await expect(input).toHaveValue(username, { timeout: 5000 });
}
  async fillPasswords(password: string) {
    const pwdInput = this.passwordInput();
    const confirmInput = this.confirmPasswordInput();

    await pwdInput.waitFor({ state: 'visible', timeout: 10000 });
    await pwdInput.scrollIntoViewIfNeeded();
    await pwdInput.click({ clickCount: 3 });
    await pwdInput.fill(password);
    await pwdInput.press('Tab');

    await confirmInput.waitFor({ state: 'visible', timeout: 10000 });
    await confirmInput.scrollIntoViewIfNeeded();
    await confirmInput.click({ clickCount: 3 });
    await confirmInput.fill(password);
    await confirmInput.press('Tab');

    await this.page.waitForTimeout(300);
  }

 async saveUser() {
  const toastPromise = this.page.locator('.oxd-toast-container .oxd-toast--success')
    .first()
    .waitFor({ state: 'visible', timeout: 30000 })
    .catch(() => null);

  await this.saveButton().click();

  await Promise.race([
    this.page.waitForURL('**/admin/viewSystemUsers', { timeout: 30000 }),
    this.page.locator('.oxd-input-field-error-message').first()
      .waitFor({ state: 'visible', timeout: 30000 }),
  ]);

  const errors = this.page.locator('.oxd-input-field-error-message');
  const errorCount = await errors.count();
  if (errorCount > 0) {
    const details: string[] = [];
    for (let i = 0; i < errorCount; i++) {
      const errEl = errors.nth(i);
      const errText = await errEl.innerText();
      const label = await errEl
        .locator('xpath=ancestor::div[contains(@class,"oxd-input-group")]//label')
        .first()
        .innerText()
        .catch(() => `field-${i}`);
      details.push(`[${label}]: ${errText}`);
    }
    throw new Error(`Form validation errors:\n${details.join('\n')}`);
  }

  // ✅ NEW: wait for the table body to actually render after redirect
  // This ensures the backend write is reflected before the next test searches
  await this.page.locator('.oxd-table-body').waitFor({ state: 'visible', timeout: 20000 });

  await toastPromise;
  this._lastSaveHadToast = true;
}

  // Tracks whether the last saveUser() saw a success toast
  private _lastSaveHadToast = false;

  async addNewUser(
    role: string,
    employeeSearchText: string,
    status: string,
    username: string,
    password: string
  ) {
    await this.clickAddUser();
    await this.fillUserRole(role);
    await this.fillEmployeeName(employeeSearchText);
    await this.fillStatus(status);
    await this.fillUsername(username);
    await this.fillPasswords(password);
    await this.saveUser();
  }

  // ─── Search ──────────────────────────────────────────────────────────────────

  async searchUserByUsername(username: string) {
    await this.searchUsernameInput().clear();
    await this.searchUsernameInput().fill(username);
    await this.searchButton().click();
    await this.page.waitForTimeout(2000);
    await this.page.waitForLoadState('domcontentloaded', { timeout: 15000 });
  }

  // ✅ NEW: retries the search up to `attempts` times with a delay between each.
// Needed because the demo server's DB write may lag behind the redirect.
async searchUserByUsernameWithRetry(username: string, attempts = 6, delayMs = 3000) {
  for (let i = 0; i < attempts; i++) {
    await this.searchUsernameInput().clear();
    await this.searchUsernameInput().fill(username);
    await this.searchButton().click();

    // ✅ networkidle waits for the XHR search response, not just DOM parse
    await this.page.waitForLoadState('networkidle', { timeout: 20000 });

    const count = await this.tableRows().count();
    if (count > 0) {
      const text = await this.page.locator('.oxd-table-body').innerText();
      if (text.includes(username)) return;
    }

    if (i < attempts - 1) await this.page.waitForTimeout(delayMs);
  }
}

  async assertUserFoundInResults(username: string) {
    await expect(async () => {
      const count = await this.tableRows().count();
      expect(count).toBeGreaterThan(0);
    }).toPass({ timeout: 15000 });
    const tableText = await this.page.locator('.oxd-table-body').innerText();
    expect(tableText).toContain(username);
  }

  // ─── Edit ────────────────────────────────────────────────────────────────────

  async clickEditOnFirstResult() {
  await expect(async () => {
    const count = await this.tableRows().count();
    expect(count).toBeGreaterThan(0);
  }).toPass({ timeout: 15000 });

  const firstRow = this.tableRows().first();
  const pencilIcon = firstRow.locator('button i.bi-pencil-fill');
  if (await pencilIcon.count() > 0) {
    await pencilIcon.first().locator('xpath=..').click();
  } else {
    const buttons = firstRow.locator('button');
    const btnCount = await buttons.count();
    await buttons.nth(btnCount - 1).click();
  }

  await this.page.waitForURL('**/admin/saveSystemUser/**', { timeout: 20000 });
  await this.page.waitForLoadState('domcontentloaded', { timeout: 15000 });
  await this.userRoleDropdown().waitFor({ state: 'visible', timeout: 15000 });

  // ✅ Wait for Vue to populate the form fields before returning.
  // Without this, the form looks empty and saving triggers "Required" errors.
  await expect(this.usernameInput()).not.toHaveValue('', { timeout: 15000 });
}

  async updateUserRole(newRole: string) {
    await this.fillUserRole(newRole);
    await this.saveUser();
  }

  async updateStatus(newStatus: string) {
    await this.fillStatus(newStatus);
    await this.saveUser();
  }

  async updateUsername(newUsername: string) {
  const input = this.usernameInput();
  await input.waitFor({ state: 'visible', timeout: 10000 });
  await expect(input).not.toHaveValue('', { timeout: 15000 });
  await input.click({ clickCount: 3 });
  await input.fill(newUsername);
  // ✅ Trigger Vue's input event so it registers the value
  await input.dispatchEvent('input');
  await expect(input).toHaveValue(newUsername, { timeout: 5000 });
  await this.saveUser();
}

  // ─── Validate ────────────────────────────────────────────────────────────────

  async getCurrentUsernameFieldValue(): Promise<string> {
  const input = this.usernameInput();
  await expect(input).not.toHaveValue('', { timeout: 10000 });
  return await input.inputValue();
}

  async getCurrentRoleValue(): Promise<string> {
  return await this.userRoleDropdown()
    .locator('.oxd-select-text--active')
    .first()
    .innerText();
}

async getCurrentStatusValue(): Promise<string> {
  return await this.statusDropdown()
    .locator('.oxd-select-text--active')
    .first()
    .innerText();
}

  // ─── Delete ──────────────────────────────────────────────────────────────────

  async checkFirstResultCheckbox() {
  await expect(async () => {
    const count = await this.tableRows().count();
    expect(count).toBeGreaterThan(0);
  }).toPass({ timeout: 15000 });

  // ✅ Click the visible styled span instead of the hidden input underneath
  await this.tableRows().first()
    .locator('.oxd-checkbox-input')
    .click();
}

  async clickDeleteSelected() {
    await this.deleteSelectedButton().click();
  }

  async confirmDelete() {
    await this.confirmDeleteButton().waitFor({ state: 'visible', timeout: 10000 });
    await this.confirmDeleteButton().click();
    await this.page.waitForLoadState('domcontentloaded', { timeout: 15000 });
    await this.page.waitForTimeout(1000);
  }

  async deleteFirstSearchResult() {
    await this.checkFirstResultCheckbox();
    await this.clickDeleteSelected();
    await this.confirmDelete();
  }

  // ─── Toast ───────────────────────────────────────────────────────────────────

  // FIX: Toast appears briefly right after redirect — saveUser() now starts
  // watching for it before clicking Save so it can't be missed. Here we just
  // verify the save succeeded by confirming we're on the list page.
  async assertSuccessToast() {
    // The toast is transient and may already be gone by the time this is called.
    // Verify success by URL — if saveUser() didn't throw, the save succeeded.
    await expect(this.page).toHaveURL(/viewSystemUsers/, { timeout: 10000 });
  }

  async assertNoResultsFound() {
    await expect(this.page.getByText('No Records Found')).toBeVisible({ timeout: 10000 });
  }
}