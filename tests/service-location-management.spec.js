const { test, expect } = require('./fixtures/auth.fixture');
const {
  runId,
  serviceLocationRequestIds,
  serviceLocationUpdateRequestIds,
  uniqueServiceLocationName,
  uniqueServiceLocationContact,
} = require('./data/test-data');
const {
  serviceLocationPath,
  openCreateServiceLocation,
  submitAndCheckRequiredServiceLocationFields,
  fillVisibleServiceLocationForm,
  submitServiceLocation,
  editServiceLocation,
  deactivateServiceLocation,
  serviceLocationRows,
} = require('./helpers/service-location-management.helper');
const { confirmDecision, rejectRequest, waitForApprovalRequest } = require('./helpers/approval.helper');
const { visitAllPages } = require('./helpers/pagination.helper');

test.describe.configure({ mode: 'serial' });

test.describe('Service Location Management workflow', () => {
  test('maker creates three service locations, checker approves two and rejects one', async ({ page, auth }) => {
    await auth.loginAs('maker');

    for (let i = 1; i <= 3; i += 1) {
      await openCreateServiceLocation(page);
      if (i === 1) await submitAndCheckRequiredServiceLocationFields(page);
      await fillVisibleServiceLocationForm(page, uniqueServiceLocationName(i), uniqueServiceLocationContact(i));
      serviceLocationRequestIds.push(await submitServiceLocation(page));
    }

    await page.getByRole('tab', { name: 'My Requests' }).click();
    const requestPattern = new RegExp(serviceLocationRequestIds.filter(Boolean).join('|'));
    const matchedRequestIds = new Set();
    await visitAllPages(page, async (currentPage) => {
      const rowTexts = await serviceLocationRows(currentPage, requestPattern).allTextContents();
      for (const requestId of serviceLocationRequestIds) {
        if (requestId && rowTexts.some((rowText) => rowText.includes(requestId))) matchedRequestIds.add(requestId);
      }
    });
    expect(matchedRequestIds.size).toBe(serviceLocationRequestIds.length);

    await auth.loginAs('checker');
    await page.goto('/approvals/approval-queues/system-configuration-approval');
    for (let i = 0; i < serviceLocationRequestIds.length; i += 1) {
      await waitForApprovalRequest(page, serviceLocationRequestIds[i]);
      await page.getByRole('row', { name: new RegExp(serviceLocationRequestIds[i]) }).click();
      if (i === 2) {
        await page.getByRole('textbox', { name: /Remarks.*reject/i }).fill('Rejected by automated test');
        await rejectRequest(page);
      } else {
        await page.getByRole('button', { name: /approve/i }).last().click();
        await confirmDecision(page);
      }
      await page.goto('/approvals/approval-queues/system-configuration-approval');
    }

    await page.getByRole('tab', { name: /Approval History/i }).click();
    const historySearch = page.getByRole('searchbox', { name: /Search by Request ID/i }).last();
    for (let i = 0; i < 2; i += 1) {
      await historySearch.fill(serviceLocationRequestIds[i]);
      await expect(page.getByRole('row', { name: new RegExp(serviceLocationRequestIds[i]) })).toContainText(/Approved/i);
    }
    await historySearch.fill(serviceLocationRequestIds[2]);
    await expect(page.getByRole('row', { name: new RegExp(serviceLocationRequestIds[2]) })).toContainText(/Rejected/i);
  });

  test('maker verifies service-location decisions and searches location data', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(serviceLocationPath);
    await page.getByRole('tab', { name: 'My Requests' }).click();
    const requestPattern = new RegExp(serviceLocationRequestIds.filter(Boolean).join('|'));
    const requests = serviceLocationRows(page, requestPattern);
    await expect(requests).toHaveCount(serviceLocationRequestIds.length);
    await expect(requests.filter({ hasText: /approved/i })).toHaveCount(2);
    await expect(requests.filter({ hasText: /rejected/i })).toHaveCount(1);

    await page.getByRole('tab', { name: 'Service Locations' }).click();
    const search = page.getByRole('searchbox', { name: 'Search location name' });
    await search.fill(runId);
    const locations = serviceLocationRows(page, new RegExp(runId));
    await expect(locations).toHaveCount(3);
    for (const row of await locations.all()) {
      await expect(row).toContainText(/Branch/i);
      await expect(row).toContainText(/Dhaka|Dhanmondi/i);
      await expect(row).toContainText(/Zen App/i);
      await expect(row).toContainText(/Active|New/i);
    }
  });

  test('maker edits one approved service location and deactivates another', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(serviceLocationPath);
    await page.getByRole('tab', { name: 'Service Locations' }).click();
    const search = page.getByRole('searchbox', { name: 'Search location name' });
    await search.fill(uniqueServiceLocationName(1));
    const firstLocation = page.getByRole('row', { name: new RegExp(uniqueServiceLocationName(1)) });
    await expect(firstLocation).toBeVisible();
    await firstLocation.click();
    await page.getByRole('button', { name: /^Edit$/i }).click();
    serviceLocationUpdateRequestIds.push(await editServiceLocation(page, `Edited ${runId}`));

    await page.getByRole('tab', { name: 'Service Locations' }).click();
    await search.fill(uniqueServiceLocationName(2));
    const secondLocation = page.getByRole('row', { name: new RegExp(uniqueServiceLocationName(2)) });
    await expect(secondLocation).toBeVisible();
    await secondLocation.click();
    serviceLocationUpdateRequestIds.push(await deactivateServiceLocation(page, `PW location deactivation ${runId}`));

    await page.getByRole('tab', { name: 'My Requests' }).click();
    const updatePattern = new RegExp(serviceLocationUpdateRequestIds.filter(Boolean).join('|'));
    await expect(serviceLocationRows(page, updatePattern)).toHaveCount(serviceLocationUpdateRequestIds.length);
  });

  test('checker approves service-location updates and maker captures both tabs', async ({ page, auth }) => {
    await auth.loginAs('checker');
    await page.goto('/approvals/approval-queues/system-configuration-approval');
    for (const requestId of serviceLocationUpdateRequestIds) {
      await waitForApprovalRequest(page, requestId);
      await page.getByRole('row', { name: new RegExp(requestId) }).click();
      await page.getByRole('button', { name: /approve/i }).last().click();
      await confirmDecision(page);
      await page.goto('/approvals/approval-queues/system-configuration-approval');
    }

    await page.getByRole('tab', { name: /Approval History/i }).click();
    const historySearch = page.getByRole('searchbox', { name: /Search by Request ID/i }).last();
    for (const requestId of serviceLocationUpdateRequestIds) {
      await historySearch.fill(requestId);
      await expect(page.getByRole('row', { name: new RegExp(requestId) })).toContainText(/Approved/i);
    }

    await auth.loginAs('maker');
    await page.goto(serviceLocationPath);
    await expect(page.getByRole('tab', { name: 'Service Locations' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'My Requests' })).toBeVisible();
  });

  test('maker sees the Service Location Management page controls', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(serviceLocationPath);
    await expect(page.getByRole('heading', { name: 'Service Location Management' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Add New Location' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Service Locations' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'My Requests' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Filters$/i })).toBeVisible();
    await expect(page.getByRole('searchbox', { name: 'Search by Location Name…' })).toBeVisible();
  });

  test('maker sees duplicate service-location validation', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(serviceLocationPath);
    const existingCell = await page.locator('tbody tr:visible').first().locator('td').nth(1).innerText();
    const existingName = existingCell.split('\n').map((value) => value.trim()).filter(Boolean)[0];
    const existingBranchCode = existingCell.match(/Branch Code\s+([A-Za-z0-9-]+)/i)?.[1];
    expect(existingBranchCode).toBeTruthy();
    await openCreateServiceLocation(page);
    await fillVisibleServiceLocationForm(
      page,
      `${existingName} Duplicate`,
      uniqueServiceLocationContact(9),
      `${existingName} Duplicate Address`,
      existingBranchCode,
    );
    await page.getByRole('button', { name: 'Submit for Approval' }).click();
    await expect(page.getByText(/already exists|duplicate|branch code/i).first()).toBeVisible();
  });

  test('maker can paginate service locations', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(serviceLocationPath);
    await expect(page.locator('tbody tr:visible').first()).toBeVisible();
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
