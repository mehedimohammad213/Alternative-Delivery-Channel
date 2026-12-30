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
  waitForApprovalQueue,
  waitForRequestToLeaveQueue,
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
    expect(matchedRequestIds.size).toBe(3);

    await auth.loginAs('checker');
    await page.goto('/approvals/approval-queues/system-configuration-approval');
    const requestPattern = new RegExp(createdRequestIds.filter(Boolean).join('|'));
    const rows = requestRows(page, requestPattern);
    await expect(rows).toHaveCount(3);

    for (let i = 0; i < createdRequestIds.length; i += 1) {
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
      await waitForApprovalQueue(page);
      await waitForRequestToLeaveQueue(page, createdRequestIds[i]);
    }

    await page.getByRole('tab', { name: /Approval History/i }).click();
    const historySearch = page.getByRole('searchbox', { name: /Search by Request ID/i }).last();
    for (let i = 0; i < 2; i += 1) {
      await historySearch.fill(createdRequestIds[i]);
      await expect(page.getByRole('row', { name: new RegExp(createdRequestIds[i]) })).toContainText(/Approved/i);
    }
  });

  test('maker views decisions, edits one approved request, and deactivates another', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(serviceConfigurationPath);
    await page.getByRole('tab', { name: 'My Requests' }).click();

    const requestPattern = new RegExp(createdRequestIds.filter(Boolean).join('|'));
    const rows = requestRows(page, requestPattern);
    await expect(rows).toHaveCount(3);
    await expect(rows.filter({ hasText: /approved/i })).toHaveCount(2);
    await expect(rows.filter({ hasText: /rejected/i })).toHaveCount(1);

    await page.getByRole('tab', { name: 'Services' }).click();
    const serviceSearch = page.getByRole('searchbox', { name: 'Search code or name' });
    await serviceSearch.fill(runId);

    const filteredServices = requestRows(page, new RegExp(runId));
    await expect(filteredServices).toHaveCount(2);
    await expect(filteredServices.first()).toContainText(runId);

    await serviceSearch.fill('');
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
  });

  test('checker approves both update requests and maker captures both service tabs', async ({ page, auth }) => {
    await auth.loginAs('checker');
    await page.goto('/approvals/approval-queues/system-configuration-approval');
    const updatePattern = new RegExp(updateRequestIds.filter(Boolean).join('|'));
    const updates = requestRows(page, updatePattern);
    await expect(updates).toHaveCount(2);
    await page.screenshot({ path: 'test-results/checker-pending-approval.png', fullPage: true });

    for (let i = 0; i < 2; i += 1) {
      await updates.nth(0).click();
      await page.getByRole('button', { name: /approve/i }).click();
      await confirmDecision(page);
      await page.goto('/approvals/approval-queues/system-configuration-approval');
      await waitForApprovalQueue(page);
    }

    await page.getByRole('tab', { name: /Approval History/i }).click();
    await expect(page.getByText(/approved/i).first()).toBeVisible();
    await page.screenshot({ path: 'test-results/checker-approval-history.png', fullPage: true });

    await auth.loginAs('maker');
    await page.goto(serviceConfigurationPath);
    await page.screenshot({ path: 'test-results/service-configuration-tab.png', fullPage: true });
    await page.getByRole('tab', { name: 'My Requests' }).click();
    await page.screenshot({ path: 'test-results/my-response-tab.png', fullPage: true });
  });
});
