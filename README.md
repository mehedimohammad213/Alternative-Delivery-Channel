# ADC Mehedi Playwright project

Playwright end-to-end automation for the ADC Admin Panel Maker/Checker service-location-management,
service-configuration, service-request-configuration, operating-limit-configuration, NPSB
bank/wallet setup, and event-master workflows.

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
├── helpers/service-request-configuration.helper.js
├── helpers/service-location-management.helper.js
├── helpers/npsb-bank-wallet-setup.helper.js
├── service-configuration.spec.js
├── service-request-configuration.spec.js
├── service-location-management.spec.js
├── npsb-bank-wallet-setup.spec.js
└── event-master.spec.js
```

The current workflow also includes `event-master.spec.js`, `event-configuration.helper.js`,
`configuration-workflow.helper.js`, and `configuration-pages.js` for the Event Master and
shared configuration flows.

- `auth.fixture.js` provides reusable Maker and Checker authentication.
- `service-configuration.helper.js` handles creation and duplicate-code retries.
- `service-request-configuration.helper.js` handles request type creation, duplicate-code retries,
  editing, and deactivation remarks.
- `npsb-bank-wallet-setup.helper.js` handles participant creation, duplicate-code retries,
  editing, and deactivation.
- `service-location-management.helper.js` handles location creation, required-field validation,
  duplicate branch-code validation, editing, and deactivation.
- `operating-limit-configuration.helper.js` handles operating-limit creation, duplicate handling,
  editing, and deactivation.
- `operating-limit-configuration.spec.js` follows the Event Master seven-test structure: creation
  approvals/rejection, decision verification/search, edit/deactivation, update approval, page
  controls, duplicate validation, and pagination.
- `event-configuration.helper.js` handles event creation, editing, and deactivation.
- `configuration-workflow.helper.js` provides shared form and request workflows.
- `event-master.spec.js` contains the complete Event Master workflow.
- `approval.helper.js` handles approval, rejection, confirmation, and queue waits.
- `pagination.helper.js` supports dedicated tests across all configuration pages.
- `test-data.js` generates unique run data and stores request IDs.

The tests run serially because later workflows use requests created by earlier workflows.

All six configuration specs use the same seven-test order:

1. Maker creates three records; Checker approves two and rejects one.
2. Maker verifies decisions and applies search/filter checks.
3. Maker edits one approved record and deactivates another.
4. Checker approves both update requests and Maker captures both tabs.
5. Maker verifies page controls.
6. Maker verifies duplicate-value validation.
7. Maker verifies pagination.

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
cd "C:\Users\MDMehediHasan\Documents\Alternative Delivery channel"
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
8. Open My Requests and verify the two new requests.

The Services tab also verifies search by service name and filters for Banking Channel,
Banking Segment, Cut-off Applicable, and Global Status.

### Checker approves update requests

1. Log in as Checker.
2. Open System & Configuration Approval.
3. Approve both update requests.
4. Verify Approval History.

### Service Request Configuration: Maker creates three request types

1. Log in as Maker and select the Maker role.
2. Open Service Request Configuration.
3. Verify the page controls and pagination.
4. Submit an empty form and verify required-field validation.
5. Verify duplicate request type code validation.
6. Fill the request type code, request type name, CASA Account-specific applicability,
   Branch Operations department, Bank Asia Zen App channel, Agent Banking segment,
   Active routing status, and No charge applicable.
7. Submit the request type for approval.
8. Repeat the creation flow three times.
9. Open My Requests and verify the three new requests.

### Service Request Configuration: Checker approves and rejects creation requests

1. Log in as Checker and select the Checker role.
2. Open System & Configuration Approval.
3. Open the three saved service request request IDs.
4. Approve the first two requests.
5. Reject the third request with remarks.
6. Verify the decisions in Approval History.

### Service Request Configuration: Maker verifies and filters request types

1. Log in as Maker.
2. Open My Requests and verify two approved and one rejected request.
3. Open the Request Types tab.
4. Search using the current test run ID and verify two approved request types.
5. Verify the request type values for Zen App, Agent Banking, No charge, and Active status.
6. Filter by Bank Asia Zen App, Agent Banking, and No charge applicable.
7. Verify both filtered request types match the selected filters.
8. Reset the filters and verify the default filter values are restored.

### Service Request Configuration: Maker edits and deactivates request types

1. Edit the first approved request type and change its request type name.
2. Submit the edit request.
3. Deactivate the second approved request type.
4. Enter mandatory deactivation remarks and submit the request.
5. Leave the rejected request unchanged.
6. Open My Requests and verify both update requests.

### Service Request Configuration: Checker approves update requests

1. Log in as Checker.
2. Open System & Configuration Approval.
3. Approve both service request update requests.
4. Verify both update requests in Approval History.
5. Log in as Maker and verify the edited request name and inactive status.

### NPSB Bank & Wallet Setup: Maker creates three participants

1. Log in as Maker and select the Maker role.
2. Open NPSB Bank & Wallet Setup.
3. Verify the page controls and pagination.
4. Submit an empty form and verify required-field validation.
5. Verify duplicate bank code validation.
6. Fill the bank code, bank name, Bank institute type, NPSB bank network, and Active status.
7. Submit the participant for approval.
8. Repeat the creation flow three times.
9. Open My Requests and verify the three new participant requests.

### NPSB Bank & Wallet Setup: Checker approves and rejects creation requests

1. Log in as Checker and select the Checker role.
2. Open System & Configuration Approval.
3. Open the three saved participant request IDs.
4. Approve the first two requests.
5. Reject the third request with remarks.
6. Verify the decisions in Approval History.

### NPSB Bank & Wallet Setup: Maker verifies and filters participants

1. Log in as Maker.
2. Open My Requests and verify two approved and one rejected participant request.
3. Open the Participants tab.
4. Search using the current test run ID and verify two approved participants.
5. Filter by NPSB, Bank, and Active status.
6. Verify both filtered participants match the selected filters.

### NPSB Bank & Wallet Setup: Maker edits and deactivates participants

1. Edit the first approved participant and change its bank name.
2. Submit the edit request.
3. Deactivate the second approved participant.
4. Submit the deactivation request.
5. Leave the rejected participant unchanged.
6. Open My Requests and verify both update requests.

### NPSB Bank & Wallet Setup: Checker approves update requests

1. Log in as Checker.
2. Open System & Configuration Approval.
3. Approve both participant update requests.
4. Verify both update requests in Approval History.
5. Log in as Maker and verify the edited name and inactive status.

### Event Master: Maker creates three events

1. Log in as Maker and select the Maker role.
2. Open Event Master/Event Configuration.
3. Submit an empty form and verify required-field validation.
4. Fill the event name, CNB banking channel, Agent Banking segment, and Active status.
5. Submit the event for approval.
6. Repeat the creation flow three times.
7. Open My Requests and verify the three new event requests.

### Event Master: Checker approves and rejects creation requests

1. Log in as Checker and select the Checker role.
2. Open System & Configuration Approval.
3. Open the three saved event request IDs.
4. Approve the first two event requests.
5. Reject the third event request with remarks.
6. Verify the approved event requests in Approval History.

### Event Master: Maker verifies and filters events

1. Log in as Maker.
2. Open My Requests and verify two approved and one rejected event request.
3. Open the Events tab.
4. Search using the current test run ID and verify two approved events.
5. Filter by CNB, Agent Banking, and Active.
6. Verify both filtered events match all selected filters.

### Event Master: Maker edits and deactivates events

1. Edit the first approved event and change its event name.
2. Submit the edit request.
3. Deactivate the second approved event.
4. Submit the deactivation request.
5. Leave the rejected event unchanged.
6. Open My Requests and verify the two new event update requests.

### Event Master: Checker approves update requests

1. Log in as Checker.
2. Open System & Configuration Approval.
3. Approve both event update requests.
4. Verify Approval History.

### Screenshots

The final test captures:

```text
test-results/checker-pending-approval.png
test-results/checker-approval-history.png
test-results/service-configuration-tab.png
test-results/my-response-tab.png
test-results/service-filtered-results.png
test-results/service-request-checker-pending-approval.png
test-results/service-request-checker-approval-history.png
test-results/service-request-types-tab.png
test-results/service-request-my-requests-tab.png
test-results/service-request-filtered-results.png
test-results/npsb-checker-pending-approval.png
test-results/npsb-checker-approval-history.png
test-results/npsb-participants-tab.png
test-results/npsb-my-requests-tab.png
test-results/npsb-filtered-results.png
test-results/event-checker-pending-approval.png
test-results/event-checker-approval-history.png
test-results/event-tab.png
test-results/event-my-requests-tab.png
test-results/event-filtered-results.png
```

## 6. Pagination plan

Normal workflow tests use saved request IDs and do not scan all 14 pages. Use `visitAllPages` from `tests/helpers/pagination.helper.js` only for a dedicated pagination test.

## 7. Troubleshooting

- If credentials change, update `.env` only.
- If the staging URL changes, update `BASE_URL` in `.env`.
- If Chromium is missing, run `npx playwright install chromium`.
- If a selector changes, update the relevant helper under `tests/helpers/`.
