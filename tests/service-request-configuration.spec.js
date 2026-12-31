const { test, expect } = require('./fixtures/auth.fixture');
const {
  runId,
  serviceRequestTypeIds,
  serviceRequestUpdateIds,
  uniqueRequestTypeCode,
  uniqueRequestTypeName,
} = require('./data/test-data');
const {
  openCreateServiceRequest,
  submitAndCheckRequiredServiceRequestFields,
  fillVisibleServiceRequestForm,
  submitUniqueServiceRequest,
  editServiceRequestName,
  deactivateServiceRequest,
  serviceRequestRows,
  serviceRequestConfigurationPath,
} = require('./helpers/service-request-configuration.helper');
const {
  confirmDecision,
  rejectRequest,
  waitForApprovalRequest,
} = require('./helpers/approval.helper');
const { visitAllPages } = require('./helpers/pagination.helper');

test.describe.configure({ mode: 'serial' });

test.describe('Service Request Configuration workflow', () => {

  test('maker creates three request types, checker approves two and rejects one', async ({ page, auth }) => {
    await auth.loginAs('maker');

    for (let i = 1; i <= 3; i += 1) {
      await openCreateServiceRequest(page);
      if (i === 1) await submitAndCheckRequiredServiceRequestFields(page);
      await fillVisibleServiceRequestForm(page, uniqueRequestTypeCode(i), uniqueRequestTypeName(i));
      serviceRequestTypeIds.push(
        await submitUniqueServiceRequest(page, uniqueRequestTypeCode(i), uniqueRequestTypeName(i)),
      );
    }

    await page.getByRole('tab', { name: 'My Requests' }).click();
    const requestPattern = new RegExp(serviceRequestTypeIds.filter(Boolean).join('|'));
    const matchedRequestIds = new Set();
    await visitAllPages(page, async (currentPage) => {
      const rowTexts = await serviceRequestRows(currentPage, requestPattern).allTextContents();
      for (const requestId of serviceRequestTypeIds) {
        if (requestId && rowTexts.some((rowText) => rowText.includes(requestId))) matchedRequestIds.add(requestId);
      }
    });
    expect(matchedRequestIds.size).toBe(serviceRequestTypeIds.length);

    await auth.loginAs('checker');
    await page.goto('/approvals/approval-queues/system-configuration-approval');
    const queueRows = serviceRequestRows(page, requestPattern);
    await expect(queueRows).toHaveCount(serviceRequestTypeIds.length);
    await page.screenshot({ path: 'test-results/service-request-checker-pending-approval.png', fullPage: true });

    for (let i = 0; i < serviceRequestTypeIds.length; i += 1) {
      await waitForApprovalRequest(page, serviceRequestTypeIds[i]);
      await page.getByRole('row', { name: new RegExp(serviceRequestTypeIds[i]) }).click();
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
      await historySearch.fill(serviceRequestTypeIds[i]);
      await expect(page.getByRole('row', { name: new RegExp(serviceRequestTypeIds[i]) })).toContainText(/Approved/i);
    }
    await historySearch.fill(serviceRequestTypeIds[2]);
    await expect(page.getByRole('row', { name: new RegExp(serviceRequestTypeIds[2]) })).toContainText(/Rejected/i);
    await page.screenshot({ path: 'test-results/service-request-checker-approval-history.png', fullPage: true });
  });

  test('maker verifies request type decisions and filters request type data', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(serviceRequestConfigurationPath);

    await page.getByRole('tab', { name: 'My Requests' }).click();
    const requestPattern = new RegExp(serviceRequestTypeIds.filter(Boolean).join('|'));
    const requests = serviceRequestRows(page, requestPattern);
    await expect(requests).toHaveCount(serviceRequestTypeIds.length);
    await expect(requests.filter({ hasText: /approved/i })).toHaveCount(2);
    await expect(requests.filter({ hasText: /rejected/i })).toHaveCount(1);

    await page.getByRole('tab', { name: 'Request Types' }).click();
    const search = page.getByRole('searchbox', { name: 'Search Code or Name' });
    await search.fill(runId);
    const searchedRequestTypes = serviceRequestRows(page, new RegExp(runId));
    await expect(searchedRequestTypes).toHaveCount(2);
    for (const row of await searchedRequestTypes.all()) {
      await expect(row).toContainText(/Zen App/i);
      await expect(row).toContainText(/Agent Banking/i);
      await expect(row).toContainText(/No/i);
      await expect(row).toContainText(/Active/i);
    }

    await search.fill('');
    await page.getByRole('button', { name: /^Filters/ }).click();
    await page.getByRole('combobox', { name: 'Banking Channel' }).selectOption({ label: 'Bank Asia Zen App' });
    await page.getByRole('combobox', { name: 'Banking Segment' }).selectOption({ label: 'Agent Banking' });
    await page.getByRole('combobox', { name: 'Charge Applicable' }).selectOption({ label: 'No' });
    await page.getByRole('button', { name: /^Apply$/i }).click();

    const filteredRequestTypes = serviceRequestRows(page, new RegExp(runId));
    await expect(filteredRequestTypes).toHaveCount(2);
    for (const row of await filteredRequestTypes.all()) {
      await expect(row).toContainText(/Zen App/i);
      await expect(row).toContainText(/Agent Banking/i);
      await expect(row).toContainText(/No/i);
    }
    await page.screenshot({ path: 'test-results/service-request-filtered-results.png', fullPage: true });

    await page.getByRole('button', { name: /^Filters/ }).click();
    const filtersDialog = page.getByRole('dialog', { name: 'Filters' });
    await filtersDialog.getByRole('button', { name: 'Reset' }).click();
    await expect(filtersDialog.getByRole('combobox', { name: 'Banking Channel' })).toHaveValue('');
    await expect(filtersDialog.getByRole('combobox', { name: 'Banking Segment' })).toHaveValue('');
    await expect(filtersDialog.getByRole('combobox', { name: 'Charge Applicable' })).toHaveValue('');
    await filtersDialog.getByRole('button', { name: 'Cancel' }).click();
  });

  test('maker edits one approved request type and deactivates another', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(serviceRequestConfigurationPath);
    await page.getByRole('tab', { name: 'Request Types' }).click();
    const search = page.getByRole('searchbox', { name: 'Search Code or Name' });
    await search.fill(runId);

    const firstRequestType = page.getByRole('row', { name: new RegExp(uniqueRequestTypeCode(1)) });
    await expect(firstRequestType).toBeVisible();
    await firstRequestType.click();
    await page.getByRole('button', { name: /^Edit$/i }).click();
    serviceRequestUpdateIds.push(await editServiceRequestName(page, 'Edited'));

    await page.getByRole('tab', { name: 'Request Types' }).click();
    await search.fill(runId);
    const secondRequestType = page.getByRole('row', { name: new RegExp(uniqueRequestTypeCode(2)) });
    await expect(secondRequestType).toBeVisible();
    await secondRequestType.click();
    serviceRequestUpdateIds.push(await deactivateServiceRequest(page, `PW automated deactivation ${runId}`));

    await page.getByRole('tab', { name: 'My Requests' }).click();
    const updatePattern = new RegExp(serviceRequestUpdateIds.filter(Boolean).join('|'));
    const matchedUpdateIds = new Set();
    await visitAllPages(page, async (currentPage) => {
      const rowTexts = await serviceRequestRows(currentPage, updatePattern).allTextContents();
      for (const requestId of serviceRequestUpdateIds) {
        if (requestId && rowTexts.some((rowText) => rowText.includes(requestId))) matchedUpdateIds.add(requestId);
      }
    });
    expect(matchedUpdateIds.size).toBe(serviceRequestUpdateIds.length);
  });

  test('checker approves request type updates and maker captures both tabs', async ({ page, auth }) => {
    await auth.loginAs('checker');
    await page.goto('/approvals/approval-queues/system-configuration-approval');
    const updatePattern = new RegExp(serviceRequestUpdateIds.filter(Boolean).join('|'));
    const updates = serviceRequestRows(page, updatePattern);
    await expect(updates).toHaveCount(serviceRequestUpdateIds.length);

    for (let i = 0; i < serviceRequestUpdateIds.length; i += 1) {
      await updates.nth(0).click();
      await page.getByRole('button', { name: /approve/i }).click();
      await confirmDecision(page);
      await page.goto('/approvals/approval-queues/system-configuration-approval');
    }

    await page.getByRole('tab', { name: /Approval History/i }).click();
    const historySearch = page.getByRole('searchbox', { name: /Search by Request ID/i }).last();
    for (const requestId of serviceRequestUpdateIds) {
      await historySearch.fill(requestId);
      await expect(page.getByRole('row', { name: new RegExp(requestId) })).toContainText(/Approved/i);
    }

    await auth.loginAs('maker');
    await page.goto(serviceRequestConfigurationPath);
    await page.screenshot({ path: 'test-results/service-request-types-tab.png', fullPage: true });
    await expect(page.getByRole('tab', { name: 'Request Types' })).toBeVisible();
    await page.getByRole('tab', { name: 'My Requests' }).click();
    await page.screenshot({ path: 'test-results/service-request-my-requests-tab.png', fullPage: true });
    await expect(page.getByRole('tab', { name: 'My Requests' })).toBeVisible();

    await page.getByRole('tab', { name: 'Request Types' }).click();
    await page.getByRole('searchbox', { name: 'Search Code or Name' }).fill(runId);
    await expect(page.getByRole('row', { name: new RegExp(uniqueRequestTypeName(1)) })).toContainText(/Edited/i);
    await expect(page.getByRole('row', { name: new RegExp(uniqueRequestTypeCode(2)) })).toContainText(/Inactive/i);
  });

  test('maker sees the Service Request Configuration page controls', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(serviceRequestConfigurationPath);
    await expect(page.getByRole('heading', { name: 'Service Request Configuration' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create New' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Request Types' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'My Requests' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Filters$/i })).toBeVisible();
    await expect(page.getByRole('searchbox', { name: 'Search Code or Name' })).toBeVisible();
  });

  test('maker sees duplicate request type code validation', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await openCreateServiceRequest(page);
    await fillVisibleServiceRequestForm(page, 'SR-CHQBK', uniqueRequestTypeName(99));
    await page.getByRole('button', { name: 'Submit for Approval' }).click();
    await expect(page.getByText(/already exists|duplicate/i).first()).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
  });

  test('maker can paginate request types', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(serviceRequestConfigurationPath);
    let pageCount = 0;
    let rowCount = 0;
    await visitAllPages(page, async (currentPage) => {
      pageCount += 1;
      rowCount += await currentPage.locator('tbody tr:visible').count();
    });
    expect(pageCount).toBeGreaterThan(0);
    expect(rowCount).toBeGreaterThan(0);
  });
});
