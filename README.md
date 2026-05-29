# AccuKnox-user-management-tests

> **AccuKnox QA Trainee Practical Assessment — Problem Statement 1**  
> User Management E2E Flow (Manual + Automation)

Automated end-to-end test suite for the **Admin → User Management** module of OrangeHRM, built with **Playwright + TypeScript** using the **Page Object Model (POM)** pattern.

---

## 🔗 Application Under Test

| Field | Value |
|---|---|
| URL | https://opensource-demo.orangehrmlive.com/web/index.php/auth/login |
| Username | `Admin` |
| Password | `admin123` |

---

## 🧪 Test Cases

| ID | Scenario | Description |
|---|---|---|
| TC01 | Navigate to Admin Module | Login → click Admin in sidebar → verify System Users page loads |
| TC02 | Add a New User | Fill User Role, Employee Name, Status, Username, Password → Save |
| TC03 | Search Newly Created User | Enter username in search form → verify row appears in results |
| TC04 | Edit User Role | Open Edit form → change Role to Admin → Save → verify toast |
| TC05 | Edit User Status | Open Edit form → change Status to Disabled → Save → verify toast |
| TC06 | Edit Username | Open Edit form → update Username → Save → verify toast |
| TC07 | Validate Updated Details | Re-open Edit form → assert Role, Status, Username all match saved values |
| TC08 | Delete the User | Check row → Delete Selected → Confirm → verify No Records Found |

---

## 🏗️ Project Structure

```
AccuKnox-user-management-tests/
├── .github/
│   └── workflows/
│       └── ci.yml                  ← GitHub Actions pipeline
├── pages/
│   ├── LoginPage.ts                ← Login page POM
│   └── AdminPage.ts                ← Admin / User Management POM
├── tests/
│   └── userManagement.spec.ts      ← 8 test cases (TC01–TC08)
├── utils/
│   └── testData.ts                 ← Credentials & test data constants
├── playwright.config.ts
├── tsconfig.json
├── package.json
└── README.md
```

---

## 🛠️ Prerequisites

- **Node.js** v18 or later — https://nodejs.org
- **npm** v9 or later (bundled with Node.js)
- **Git** — https://git-scm.com

Verify installations:
```bash
node -v   # should print v18.x.x or higher
npm -v
git -v
```

---

## 🚀 Setup

```bash
# 1. Clone the repository
git clone https://github.com/<YOUR_USERNAME>/AccuKnox-user-management-tests.git
cd AccuKnox-user-management-tests

# 2. Install npm dependencies
npm install

# 3. Install Playwright browsers (Chromium only is sufficient)
npx playwright install chromium
```

---

## ▶️ Running the Tests

```bash
# Run all 8 test cases (headless by default)
npm test

# Run with a visible browser window
npm run test:headed

# Open the interactive Playwright UI (great for debugging)
npm run test:ui

# Run a single test by name
npx playwright test -g "TC02"

# Open the last HTML report
npm run test:report
```

> **Note:** Tests run sequentially (`workers: 1`) because TC02 must complete before the later tests can search/edit/delete the created user. The shared demo site also returns 503 errors under parallel load.

---

## 📦 Playwright Version

```bash
npx playwright --version
# @playwright/test 1.44.x
```

This project requires `@playwright/test ^1.60.0`.

---

## ⚙️ Configuration Highlights (`playwright.config.ts`)

| Setting | Value | Reason |
|---|---|---|
| `workers` | `1` | Sequential execution — tests depend on each other |
| `retries` | `1` on CI | Demo site can be flaky |
| `timeout` | `60 s` | Allows for slow demo-site responses |
| `screenshot` | `only-on-failure` | Evidence on failure |
| `video` | `retain-on-failure` | Full replay on failure |
| `trace` | `retain-on-failure` | Playwright Trace Viewer support |

---

## 🐛 Known Issues / Bugs Observed

| # | Issue | Severity | Notes |
|---|---|---|---|
| 1 | Demo site resets periodically | Info | All data is wiped on reset; re-run the suite |
| 2 | Autocomplete delay | Low | Employee Name autocomplete can take 3–5 s under load; handled with `waitFor` |
| 3 | 503 errors under parallel load | Medium | Root cause: demo server rate-limits; mitigated by `workers: 1` |
| 4 | Username uniqueness on shared site | Low | Test data uses `Date.now()` suffix to avoid conflicts |

---

## 📄 Test Case Document

See **`UserManagement_TestCases.xlsx`** in the root of this repo for the full manual test case document with columns:
- Test Scenario
- Pre-conditions
- Test Steps
- Test Data
- Expected Result
- Actual Result
- Status

---

## 👤 Author

Submitted for: **AccuKnox QA Trainee Practical Assessment**