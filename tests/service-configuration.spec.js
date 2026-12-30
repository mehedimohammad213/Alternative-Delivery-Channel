const { test, expect } = require('./fixtures/auth.fixture');
const {
  runId,
  createdRequestIds,
  updateRequestIds,
  uniqueServiceName,
} = require('./data/test-data');
const {
  openCreateServiceConfiguration,
  submitAndCheckRequiredFields,
  fillVisibleForm,
  submitUniqueService,
  requestRows,
  serviceConfigurationPath,
} = require('./helpers/service-configuration.helper');
const {
  confirmDecision,
  rejectRequest,
  finishSentForApprovalDialog,
  waitForApprovalRequest,
} = require('./helpers/approval.helper');
const { visitAllPages } = require('./helpers/pagination.helper');

test.describe.configure({ mode: 'serial' });

test.describe('service configuration workflow', () => {
  test('maker creates three requests, checker approves two and rejects one', async ({ page, auth }) => {
    await auth.loginAs('maker');

    for (let i = 1; i <= 3; i += 1) {
      await openCreateServiceConfiguration(page);
      await submitAndCheckRequiredFields(page);
      await fillVisibleForm(page, uniqueServiceName(i), i);
      createdRequestIds.push(await submitUniqueService(page, uniqueServiceName(i), i));
    }

    await page.getByRole('tab', { name: 'My Requests' }).click();
    const matchedRequestIds = new Set();
    const myRequestPattern = new RegExp(runId);
    await visitAllPages(page, async (currentPage) => {
      const rowTexts = await requestRows(currentPage, myRequestPattern).allTextContents();
      for (const requestId of createdRequestIds) {
        if (rowTexts.some((rowText) => rowText.includes(requestId))) matchedRequestIds.add(requestId);
      }
    });
    expect(matchedRequestIds.size).toBe(createdRequestIds.length);

    await auth.loginAs('checker');
    await page.goto('/approvals/approval-queues/system-configuration-approval');
    const requestPattern = new RegExp(createdRequestIds.filter(Boolean).join('|'));
    const rows = requestRows(page, requestPattern);
    await expect(rows).toHaveCount(createdRequestIds.length);

    for (let i = 0; i < createdRequestIds.length; i += 1) {
      await waitForApprovalRequest(page, createdRequestIds[i]);
      await page.getByRole('row', { name: new RegExp(createdRequestIds[i]) }).click();
      if (i === 2) {
        const remarks = page.getByRole('textbox', { name: /Remarks.*reject/i });
        await expect(remarks).toBeVisible();
        await remarks.fill('Rejected by automated test');
        await rejectRequest(page);
      } else {
        await page.getByRole('button', { name: /^Approve$/i }).click();
        await confirmDecision(page);
      }
      await page.goto('/approvals/approval-queues/system-configuration-approval');
    }

    await page.getByRole('tab', { name: /Approval History/i }).click();
    const historySearch = page.getByRole('searchbox', { name: /Search by Request ID/i }).last();
    for (let i = 0; i < 2; i += 1) {
      await historySearch.fill(createdRequestIds[i]);
      await expect(page.getByRole('row', { name: new RegExp(createdRequestIds[i]) })).toContainText(/Approved/i);
    }
    await historySearch.fill(createdRequestIds[2]);
    await expect(page.getByRole('row', { name: new RegExp(createdRequestIds[2]) })).toContainText(/Rejected/i);
  });

  test('maker views decisions, edits one approved request, and deactivates another', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(serviceConfigurationPath);
    await page.getByRole('tab', { name: 'My Requests' }).click();

    const requestPattern = new RegExp(createdRequestIds.filter(Boolean).join('|'));
    const rows = requestRows(page, requestPattern);
    await expect(rows).toHaveCount(createdRequestIds.length);
    await expect(rows.filter({ hasText: /approved/i })).toHaveCount(2);
    await expect(rows.filter({ hasText: /rejected/i })).toHaveCount(1);

    await page.getByRole('tab', { name: 'Services' }).click();
    const serviceSearch = page.getByRole('searchbox', { name: 'Search code or name' });
    await serviceSearch.fill(runId);

    const filteredServices = requestRows(page, new RegExp(runId));
    await expect(filteredServices).toHaveCount(2);
    await expect(filteredServices.first()).toContainText(runId);
    for (const row of await filteredServices.all()) {
      await expect(row).toContainText(/Agent Banking/i);
      await expect(row).toContainText(/Zen App/i);
    }

    await serviceSearch.fill(`PW Service Configuration ${runId} 1`);
    const searchedService = requestRows(page, new RegExp(`PW Service Configuration ${runId} 1`));
    await expect(searchedService).toHaveCount(1);
    await expect(searchedService.first()).toContainText(/PW Service Configuration/i);

    await serviceSearch.fill('');
    await page.getByRole('button', { name: /^Filters(?: \d+)?$/i }).click();
    await page.getByRole('combobox', { name: 'Banking Channel' }).selectOption({ label: 'Bank Asia Zen App' });
    await page.getByRole('combobox', { name: 'Banking Segment' }).selectOption({ label: 'Agent Banking' });
    await page.getByRole('combobox', { name: 'Cut-off Applicable' }).selectOption({ label: 'No' });
    await page.getByRole('button', { name: /^Apply$/i }).click();

    const filteredByConfiguration = requestRows(page, new RegExp(runId));
    await expect(filteredByConfiguration).toHaveCount(2);
    for (let i = 0; i < 2; i += 1) {
      await expect(filteredByConfiguration.nth(i)).toContainText(/Zen App/i);
      await expect(filteredByConfiguration.nth(i)).toContainText(/Agent Banking/i);
      await expect(filteredByConfiguration.nth(i)).toContainText(/No/i);
    }
    await page.screenshot({ path: 'test-results/service-filtered-results.png', fullPage: true });

    await page.getByRole('button', { name: /^Filters(?: \d+)?$/i }).click();
    await page.getByRole('combobox', { name: 'Global Status' }).selectOption({ label: 'Active' });
    await page.getByRole('button', { name: /^Apply$/i }).click();
    const activeServices = requestRows(page, new RegExp(runId));
    await expect(activeServices).not.toHaveCount(0);
    for (const row of await activeServices.all()) {
      await expect(row).toContainText(/Active/i);
    }

    await page.getByRole('button', { name: /^Filters(?: \d+)?$/i }).click();
    await page.getByRole('button', { name: /^Reset$/i }).click();
    const filtersDialog = page.getByRole('dialog', { name: 'Filters' });
    if (await filtersDialog.isVisible().catch(() => false)) {
      await page.getByRole('button', { name: /^Cancel$/i }).click();
    }

    const services = requestRows(page, new RegExp(runId));
    await expect(services).toHaveCount(2);
    await services.nth(0).click();
    await page.getByRole('button', { name: /^Edit$/i }).click();

    const editedServiceName = page.getByRole('textbox', { name: 'Service Name*' });
    await editedServiceName.fill(`${await editedServiceName.inputValue()} Edited`);
    await page.getByRole('textbox', { name: 'Remarks for Checker (optional)' }).fill(`PW Edited ${runId}`);
    await page.getByRole('button', { name: /Submit for Approval|Save/i }).click();
    updateRequestIds.push(await finishSentForApprovalDialog(page));

    await page.getByRole('tab', { name: 'Services' }).click();
    const refreshedServices = requestRows(page, new RegExp(runId));
    await refreshedServices.nth(1).click();
    await page.getByRole('button', { name: /^Deactivate$/i }).click();
    await page.getByRole('button', { name: /Submit|Confirm|Yes/i }).click();
    updateRequestIds.push(await finishSentForApprovalDialog(page));

    await page.getByRole('tab', { name: 'My Requests' }).click();
    const updateRequestPattern = new RegExp(updateRequestIds.filter(Boolean).join('|'));
    const matchedUpdateRequestIds = new Set();
    await visitAllPages(page, async (currentPage) => {
      const rowTexts = await requestRows(currentPage, updateRequestPattern).allTextContents();
      for (const requestId of updateRequestIds) {
        if (requestId && rowTexts.some((rowText) => rowText.includes(requestId))) {
          matchedUpdateRequestIds.add(requestId);
        }
      }
    });
    expect(matchedUpdateRequestIds.size).toBe(updateRequestIds.length);
  });

  test('checker approves both update requests and maker captures both service tabs', async ({ page, auth }) => {
    await auth.loginAs('checker');
    await page.goto('/approvals/approval-queues/system-configuration-approval');
    const updatePattern = new RegExp(updateRequestIds.filter(Boolean).join('|'));
    const updates = requestRows(page, updatePattern);
    await expect(updates).toHaveCount(updateRequestIds.length);
    await page.screenshot({ path: 'test-results/checker-pending-approval.png', fullPage: true });

    for (let i = 0; i < updateRequestIds.length; i += 1) {
      await updates.nth(0).click();
      await page.getByRole('button', { name: /approve/i }).click();
      await confirmDecision(page);
      await page.goto('/approvals/approval-queues/system-configuration-approval');
    }

    await page.getByRole('tab', { name: /Approval History/i }).click();
    const historySearch = page.getByRole('searchbox', { name: /Search by Request ID/i }).last();
    for (const requestId of updateRequestIds) {
      await historySearch.fill(requestId);
      await expect(page.getByRole('row', { name: new RegExp(requestId) })).toContainText(/Approved/i);
    }
    await page.screenshot({ path: 'test-results/checker-approval-history.png', fullPage: true });

    await auth.loginAs('maker');
    await page.goto(serviceConfigurationPath);
    await page.screenshot({ path: 'test-results/service-configuration-tab.png', fullPage: true });
    await page.getByRole('tab', { name: 'My Requests' }).click();
    await page.screenshot({ path: 'test-results/my-response-tab.png', fullPage: true });
  });

  test('maker sees the Service Configuration page controls', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(serviceConfigurationPath);

    await expect(page.getByRole('heading', { name: /Service Configuration/i })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create New' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Services' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'My Requests' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Filters/ })).toBeVisible();
    await expect(page.getByRole('searchbox', { name: 'Search code or name' })).toBeVisible();
  });

  test('maker sees duplicate service code validation', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(serviceConfigurationPath);
    await page.getByRole('tab', { name: 'Services' }).click();
    const existingServiceCell = await page.locator('tbody tr:visible').first().locator('td').nth(0).innerText();
    const existingCode = existingServiceCell.match(/PW-[^\s]+/)?.[0];
    expect(existingCode).toBeTruthy();

    await openCreateServiceConfiguration(page);
    await page.getByRole('textbox', { name: 'Service Code*' }).fill(existingCode);
    await page.getByRole('textbox', { name: 'Service Name*' }).fill(`PW Duplicate Service ${runId}`);
    await page.getByRole('button', { name: 'Agent Banking' }).click();
    await page.getByRole('button', { name: 'Bank Asia Zen App' }).click();
    await page.getByRole('button', { name: 'Submit for Approval' }).click();

    await expect(page.getByText(/already exists|duplicate/i).first()).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
  });

  test('maker can paginate services', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(serviceConfigurationPath);
    let pageCount = 0;
    let rowCount = 0;
    await visitAllPages(page, async (currentPage) => {
      pageCount += 1;
      rowCount += await currentPage.locator('tbody tr:visible').count();
    });
    expect(pageCount).toBeGreaterThan(0);
    expect(rowCount).toBeGreaterThan(0);
  });

  test('maker verifies service decisions and filters service data independently', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(serviceConfigurationPath);
    await page.getByRole('tab', { name: 'My Requests' }).click();

    const requestPattern = new RegExp(createdRequestIds.filter(Boolean).join('|'));
    const requests = requestRows(page, requestPattern);
    await expect(requests).toHaveCount(createdRequestIds.length);
    await expect(requests.filter({ hasText: /approved/i })).toHaveCount(2);
    await expect(requests.filter({ hasText: /rejected/i })).toHaveCount(1);

    await page.getByRole('tab', { name: 'Services' }).click();
    const search = page.getByRole('searchbox', { name: 'Search code or name' });
    await search.fill(runId);
    const services = requestRows(page, new RegExp(runId));
    await expect(services).toHaveCount(2);
    for (const row of await services.all()) {
      await expect(row).toContainText(/Agent Banking/i);
      await expect(row).toContainText(/Zen App/i);
    }

    await page.getByRole('button', { name: /^Filters(?: \d+)?$/i }).click();
    await page.getByRole('combobox', { name: 'Banking Channel' }).selectOption({ label: 'Bank Asia Zen App' });
    await page.getByRole('combobox', { name: 'Banking Segment' }).selectOption({ label: 'Agent Banking' });
    await page.getByRole('combobox', { name: 'Cut-off Applicable' }).selectOption({ label: 'No' });
    await page.getByRole('button', { name: /^Apply$/i }).click();
    const filteredServices = requestRows(page, new RegExp(runId));
    await expect(filteredServices).toHaveCount(2);
    for (const row of await filteredServices.all()) {
      await expect(row).toContainText(/Zen App/i);
      await expect(row).toContainText(/Agent Banking/i);
      await expect(row).toContainText(/No/i);
    }
  });
});
