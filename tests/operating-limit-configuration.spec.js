const { test, expect } = require('./fixtures/auth.fixture');
const {
  runId,
  operatingLimitRequestIds,
  operatingLimitUpdateRequestIds,
  uniqueOperatingLimitRemark,
} = require('./data/test-data');
const {
  operatingLimitConfigurationPath,
  openCreateOperatingLimit,
  submitAndCheckRequiredOperatingLimitFields,
  operatingLimitServiceChoices,
  fillVisibleOperatingLimitForm,
  submitUniqueOperatingLimit,
  editOperatingLimit,
  deactivateOperatingLimit,
  operatingLimitRows,
} = require('./helpers/operating-limit-configuration.helper');
const { confirmDecision, rejectRequest, waitForApprovalRequest } = require('./helpers/approval.helper');
const { visitAllPages } = require('./helpers/pagination.helper');

const operatingLimitServices = [];

test.describe.configure({ mode: 'serial' });

test.describe('Operating Limit Configuration workflow', () => {
  test('maker creates three operating limits, checker approves two and rejects one', async ({ page, auth }) => {
    await auth.loginAs('maker');

    for (let i = 0; i < 3; i += 1) {
      let requestId = null;
      for (const service of operatingLimitServiceChoices) {
        if (operatingLimitServices.includes(service)) continue;
        await openCreateOperatingLimit(page);
        await submitAndCheckRequiredOperatingLimitFields(page);
        await fillVisibleOperatingLimitForm(page, i, uniqueOperatingLimitRemark(i), service);
        requestId = await submitUniqueOperatingLimit(page, i, uniqueOperatingLimitRemark(i));
        if (requestId) {
          operatingLimitServices.push(service);
          break;
        }
        const createDialog = page.getByRole('dialog', { name: /Create Operating Limit/i });
        if (await createDialog.count()) {
          await createDialog.getByRole('button', { name: 'Close' }).click({ force: true }).catch(() => {});
        }
      }
      expect(requestId).toBeTruthy();
      operatingLimitRequestIds.push(requestId);
    }

    await page.getByRole('tab', { name: 'My Requests' }).click();
    const requestPattern = new RegExp(operatingLimitRequestIds.filter(Boolean).join('|'));
    const matchedRequestIds = new Set();
    await visitAllPages(page, async (currentPage) => {
      const rowTexts = await operatingLimitRows(currentPage, requestPattern).allTextContents();
      for (const requestId of operatingLimitRequestIds) {
        if (requestId && rowTexts.some((rowText) => rowText.includes(requestId))) matchedRequestIds.add(requestId);
      }
    });
    expect(matchedRequestIds.size).toBe(operatingLimitRequestIds.length);

    await auth.loginAs('checker');
    await page.goto('/approvals/approval-queues/system-configuration-approval');
    for (let i = 0; i < operatingLimitRequestIds.length; i += 1) {
      await waitForApprovalRequest(page, operatingLimitRequestIds[i]);
      await page.getByRole('row', { name: new RegExp(operatingLimitRequestIds[i]) }).click();
      if (i === 2) {
        await page.getByRole('textbox', { name: /Remarks.*reject/i }).fill('Rejected by automated test');
        await rejectRequest(page);
      } else {
        const approveButton = page.getByRole('button', { name: /approve/i }).last();
        await expect(approveButton).toBeVisible({ timeout: 15_000 });
        await approveButton.click();
        await confirmDecision(page);
      }
      await page.goto('/approvals/approval-queues/system-configuration-approval');
    }

    await page.getByRole('tab', { name: /Approval History/i }).click();
    const historySearch = page.getByRole('searchbox', { name: /Search by Request ID/i }).last();
    for (let i = 0; i < 2; i += 1) {
      await historySearch.fill(operatingLimitRequestIds[i]);
      await expect(page.getByRole('row', { name: new RegExp(operatingLimitRequestIds[i]) })).toContainText(/Approved/i);
    }
    await historySearch.fill(operatingLimitRequestIds[2]);
    await expect(page.getByRole('row', { name: new RegExp(operatingLimitRequestIds[2]) })).toContainText(/Rejected/i);
  });

  test('maker verifies operating-limit decisions and searches operating-limit data', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(operatingLimitConfigurationPath);
    await page.getByRole('tab', { name: 'My Requests' }).click();
    const requestPattern = new RegExp(operatingLimitRequestIds.filter(Boolean).join('|'));
    const requests = operatingLimitRows(page, requestPattern);
    await expect(requests).toHaveCount(operatingLimitRequestIds.length);
    await expect(requests.filter({ hasText: /approved/i })).toHaveCount(2);
    await expect(requests.filter({ hasText: /rejected/i })).toHaveCount(1);

    await page.getByRole('tab', { name: 'Operating Limits' }).click();
    const search = page.getByRole('searchbox', { name: /Search by Limit ID, Service or User ID/i });
    await search.fill('OPL-');
    await expect(page.locator('tbody tr:visible').first()).toBeVisible();
    await search.fill('');

    await page.getByRole('button', { name: /^Filters(?: \d+)?$/i }).click();
    const filtersDialog = page.getByRole('dialog', { name: 'Filters' });
    await expect(filtersDialog).toBeVisible();
    const resetButton = filtersDialog.getByRole('button', { name: /^Reset$/i });
    if (await resetButton.count()) await resetButton.click();
    const cancelButton = filtersDialog.getByRole('button', { name: /^Cancel$/i });
    if (await cancelButton.count()) await cancelButton.click();
  });

  test('maker edits one approved operating limit and deactivates another', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(operatingLimitConfigurationPath);
    const search = page.getByRole('searchbox', { name: /Search by Limit ID, Service or User ID/i });
    await search.fill(operatingLimitServices[0]);
    const firstLimit = page.getByRole('row', { name: new RegExp(operatingLimitServices[0]) });
    await expect(firstLimit).toBeVisible();
    await firstLimit.click();
    await page.getByRole('button', { name: /^Edit$/i }).click();
    operatingLimitUpdateRequestIds.push(await editOperatingLimit(page, `PW edited ${runId}`));

    await page.goto(operatingLimitConfigurationPath);
    await search.fill(operatingLimitServices[1]);
    const secondLimit = page.getByRole('row', { name: new RegExp(operatingLimitServices[1]) });
    await expect(secondLimit).toBeVisible();
    await secondLimit.click();
    operatingLimitUpdateRequestIds.push(await deactivateOperatingLimit(page, `PW deactivation ${runId}`));

    await page.getByRole('tab', { name: 'My Requests' }).click();
    const updatePattern = new RegExp(operatingLimitUpdateRequestIds.filter(Boolean).join('|'));
    await expect(operatingLimitRows(page, updatePattern)).toHaveCount(operatingLimitUpdateRequestIds.length);
  });

  test('checker approves operating-limit updates and maker captures both tabs', async ({ page, auth }) => {
    await auth.loginAs('checker');
    await page.goto('/approvals/approval-queues/system-configuration-approval');
    const updatePattern = new RegExp(operatingLimitUpdateRequestIds.filter(Boolean).join('|'));
    const updates = operatingLimitRows(page, updatePattern);
    await expect(updates).toHaveCount(operatingLimitUpdateRequestIds.length);
    for (const requestId of operatingLimitUpdateRequestIds) {
      await page.getByRole('row', { name: new RegExp(requestId) }).click();
      await page.getByRole('button', { name: /approve/i }).click();
      await confirmDecision(page);
      await page.goto('/approvals/approval-queues/system-configuration-approval');
    }

    await page.getByRole('tab', { name: /Approval History/i }).click();
    const historySearch = page.getByRole('searchbox', { name: /Search by Request ID/i }).last();
    for (const requestId of operatingLimitUpdateRequestIds) {
      await historySearch.fill(requestId);
      await expect(page.getByRole('row', { name: new RegExp(requestId) })).toContainText(/Approved/i);
    }

    await auth.loginAs('maker');
    await page.goto(operatingLimitConfigurationPath);
    await page.screenshot({ path: 'test-results/operating-limit-tab.png', fullPage: true });
    await page.getByRole('tab', { name: 'My Requests' }).click();
    await page.screenshot({ path: 'test-results/operating-limit-my-requests-tab.png', fullPage: true });
  });

  test('maker sees the Operating Limit Configuration page controls', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(operatingLimitConfigurationPath);
    await expect(page.getByRole('heading', { name: 'Operating Limit Configuration' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create New' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Operating Limits' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'My Requests' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Filters$/i })).toBeVisible();
    await expect(page.getByRole('searchbox', { name: /Search by Limit ID, Service or User ID/i })).toBeVisible();
  });

  test('maker sees duplicate operating-limit validation', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(operatingLimitConfigurationPath);
    await openCreateOperatingLimit(page);
    await fillVisibleOperatingLimitForm(page, 0, `PW duplicate operating limit ${runId}`, operatingLimitServices[0]);
    await page.getByRole('button', { name: 'Submit for Approval' }).click();
    await expect(page.getByText(/already exists|duplicate|pending request|overlaps another/i).first()).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
  });

  test('maker can paginate operating limits', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(operatingLimitConfigurationPath);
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
