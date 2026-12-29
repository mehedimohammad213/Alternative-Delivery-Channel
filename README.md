# ADC Mehedi Playwright project

Playwright end-to-end automation for the ADC Admin Panel maker/checker service-configuration workflow.

## 1. Project setup

The project uses:

- `@playwright/test` for browser automation
- `dotenv` for loading credentials from `.env`
- Chromium for test execution
- HTML, trace, video, and screenshot reporting

## 2. Project structure

```text
tests/
├── data/test-data.js
├── fixtures/auth.fixture.js
├── helpers/approval.helper.js
├── helpers/pagination.helper.js
├── helpers/service-configuration.helper.js
└── service-configuration.spec.js
```

- `auth.fixture.js` provides reusable Maker and Checker authentication.
- `service-configuration.helper.js` handles creation and duplicate-code retries.
- `approval.helper.js` handles approval, rejection, confirmation, and queue waits.
- `pagination.helper.js` supports dedicated tests across all 14 pages.
- `test-data.js` generates unique run data and stores request IDs.

The tests run serially because later workflows use requests created by earlier workflows.

## 3. Environment configuration

Maintain real credentials only in the local `.env` file:

```env
BASE_URL=http://your-staging-host:3030
MAKER_USERNAME=your_maker_username
MAKER_PASSWORD=your_maker_password
CHECKER_USERNAME=your_checker_username
CHECKER_PASSWORD=your_checker_password
```

The `.env` file is private and excluded from Git. Never commit or share it. Use `.env.example` only as a variable-name template.

## 4. Install and run

```powershell
cd "C:\Users\MDMehediHasan\Documents\New folder"
npm install
npx playwright install chromium
npm test
```

Run with the browser visible:

```powershell
npm run test:headed
```

Open the HTML report:

```powershell
npm run report
```

## 5. Complete test journey

### Maker creates three service configurations

1. Log in as Maker and select the Maker role.
2. Open Service Configuration.
3. Submit an empty form and verify required-field validation.
4. Fill the service code, service name, Agent Banking segment, and Bank Asia Zen App channel.
5. Submit the service for approval.
6. Repeat the creation flow three times.
7. Open My Requests and verify the three new requests.

### Duplicate service-code handling

If a service code already exists, the test generates a new unique code and retries up to three times. The normal result is three services; the maximum possible submission attempts are:

```text
3 services x 3 attempts = 9 attempts
```

Existing configurations are not deleted or overwritten.

### Checker approves and rejects creation requests

1. Log in as Checker and select the Checker role.
2. Open System & Configuration Approval.
3. Open the three saved request IDs.
4. Approve the first two requests.
5. Reject the third request with remarks.
6. Verify the approved requests in Approval History.

### Maker edits and deactivates services

1. Log in as Maker.
2. Verify the approved and rejected records in My Requests.
3. Open the Services tab.
4. Edit one approved service and change an actual configuration field.
5. Submit the edit request.
6. Deactivate another approved service and submit the request.
7. Leave the rejected service unchanged.

### Checker approves update requests

1. Log in as Checker.
2. Open System & Configuration Approval.
3. Approve both update requests.
4. Verify Approval History.

### Screenshots

The final test captures:

```text
test-results/checker-pending-approval.png
test-results/checker-approval-history.png
test-results/service-configuration-tab.png
test-results/my-response-tab.png
```

## 6. Pagination plan

Normal workflow tests use saved request IDs and do not scan all 14 pages. Use `visitAllPages` from `tests/helpers/pagination.helper.js` only for a dedicated pagination test.

## 7. Troubleshooting

- If credentials change, update `.env` only.
- If the staging URL changes, update `BASE_URL` in `.env`.
- If Chromium is missing, run `npx playwright install chromium`.
- If a selector changes, update the relevant helper under `tests/helpers/`.
