const { test, expect } = require('./fixtures/auth.fixture');
const {
  runId,
  npsbRequestIds,
  npsbUpdateRequestIds,
  uniqueNpsbBankCode,
  uniqueNpsbBankName,
} = require('./data/test-data');
const {
  npsbBankWalletPath,
  openCreateNpsbParticipant,
  submitAndCheckRequiredNpsbFields,
  fillVisibleNpsbForm,
  submitUniqueNpsbParticipant,
  editNpsbBankName,
  deactivateNpsbParticipant,
  npsbRows,
} = require('./helpers/npsb-bank-wallet-setup.helper');
const { confirmDecision, rejectRequest, waitForApprovalRequest } = require('./helpers/approval.helper');
const { visitAllPages } = require('./helpers/pagination.helper');

test.describe.configure({ mode: 'serial' });

test.describe('NPSB Bank & Wallet Setup workflow', () => {
  test('maker sees the NPSB Bank & Wallet Setup page controls', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(npsbBankWalletPath);

    await expect(page.getByRole('heading', { name: 'NPSB Bank & Wallet Setup' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create New' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Participants' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'My Requests' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Filters$/i })).toBeVisible();
    await expect(page.getByRole('searchbox', { name: 'Search Bank Code or Name' })).toBeVisible();
  });

  test('maker sees duplicate bank code validation', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(npsbBankWalletPath);
    const existingCode = await page.locator('tbody tr:visible').first().locator('td').nth(0).innerText();

    await openCreateNpsbParticipant(page);
    await fillVisibleNpsbForm(page, existingCode, `PW Duplicate NPSB ${runId}`);
    await page.getByRole('button', { name: 'Submit for Approval' }).click();

    await expect(page.getByText(/already exists|duplicate/i).first()).toBeVisible();
    await page.getByRole('dialog', { name: /Create NPSB Bank \/ Wallet/i }).getByRole('button', { name: 'Cancel' }).click();
  });

  test('maker can paginate NPSB participants', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(npsbBankWalletPath);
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

  test('maker creates three participants, checker approves two and rejects one', async ({ page, auth }) => {
    await auth.loginAs('maker');

    for (let i = 1; i <= 3; i += 1) {
      await openCreateNpsbParticipant(page);
      if (i === 1) await submitAndCheckRequiredNpsbFields(page);
      await fillVisibleNpsbForm(page, uniqueNpsbBankCode(i), uniqueNpsbBankName(i));
      npsbRequestIds.push(
        await submitUniqueNpsbParticipant(page, uniqueNpsbBankCode(i), uniqueNpsbBankName(i)),
      );
    }

    await page.getByRole('tab', { name: 'My Requests' }).click();
    const requestPattern = new RegExp(npsbRequestIds.filter(Boolean).join('|'));
    const matchedRequestIds = new Set();
    await visitAllPages(page, async (currentPage) => {
      const rowTexts = await npsbRows(currentPage, requestPattern).allTextContents();
      for (const requestId of npsbRequestIds) {
        if (requestId && rowTexts.some((rowText) => rowText.includes(requestId))) matchedRequestIds.add(requestId);
      }
    });
    expect(matchedRequestIds.size).toBe(npsbRequestIds.length);

    await auth.loginAs('checker');
    await page.goto('/approvals/approval-queues/system-configuration-approval');
    const queueRows = npsbRows(page, requestPattern);
    await expect(queueRows).toHaveCount(npsbRequestIds.length);
    await page.screenshot({ path: 'test-results/npsb-checker-pending-approval.png', fullPage: true });

    for (let i = 0; i < npsbRequestIds.length; i += 1) {
      await waitForApprovalRequest(page, npsbRequestIds[i]);
      await page.getByRole('row', { name: new RegExp(npsbRequestIds[i]) }).click();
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
      await historySearch.fill(npsbRequestIds[i]);
      await expect(page.getByRole('row', { name: new RegExp(npsbRequestIds[i]) })).toContainText(/Approved/i);
    }
    await historySearch.fill(npsbRequestIds[2]);
    await expect(page.getByRole('row', { name: new RegExp(npsbRequestIds[2]) })).toContainText(/Rejected/i);
    await page.screenshot({ path: 'test-results/npsb-checker-approval-history.png', fullPage: true });
  });

  test('maker verifies participant decisions and filters participant data', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(npsbBankWalletPath);

    await page.getByRole('tab', { name: 'My Requests' }).click();
    const requestPattern = new RegExp(npsbRequestIds.filter(Boolean).join('|'));
    const requests = npsbRows(page, requestPattern);
    await expect(requests).toHaveCount(npsbRequestIds.length);
    await expect(requests.filter({ hasText: /approved/i })).toHaveCount(2);
    await expect(requests.filter({ hasText: /rejected/i })).toHaveCount(1);

    await page.getByRole('tab', { name: 'Participants' }).click();
    const search = page.getByRole('searchbox', { name: 'Search Bank Code or Name' });
    await search.fill(runId);
    const participants = npsbRows(page, new RegExp(runId));
    await expect(participants).toHaveCount(2);
    for (const row of await participants.all()) {
      await expect(row).toContainText(/NPSB/i);
      await expect(row).toContainText(/Bank/i);
      await expect(row).toContainText(/Active/i);
    }

    await search.fill('');
    await page.getByRole('button', { name: /^Filters/ }).click();
    await page.getByRole('combobox', { name: 'Bank Network' }).selectOption({ label: 'NPSB' });
    await page.getByRole('combobox', { name: 'Institute Type' }).selectOption({ label: 'Bank' });
    await page.getByRole('combobox', { name: 'Status' }).selectOption({ label: 'Active' });
    await page.getByRole('button', { name: /^Apply$/i }).click();

    const filteredParticipants = npsbRows(page, new RegExp(runId));
    await expect(filteredParticipants).toHaveCount(2);
    for (const row of await filteredParticipants.all()) {
      await expect(row).toContainText(/NPSB/i);
      await expect(row).toContainText(/Bank/i);
      await expect(row).toContainText(/Active/i);
    }
    await page.screenshot({ path: 'test-results/npsb-filtered-results.png', fullPage: true });
  });

  test('maker edits one approved participant and deactivates another', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(npsbBankWalletPath);
    await page.getByRole('tab', { name: 'Participants' }).click();
    const search = page.getByRole('searchbox', { name: 'Search Bank Code or Name' });
    await search.fill(runId);

    const firstParticipant = page.getByRole('row', { name: new RegExp(uniqueNpsbBankCode(1)) });
    await expect(firstParticipant).toBeVisible();
    await firstParticipant.click();
    await page.getByRole('button', { name: /^Edit$/i }).click();
    npsbUpdateRequestIds.push(await editNpsbBankName(page, 'Edited'));

    await page.getByRole('tab', { name: 'Participants' }).click();
    await search.fill(runId);
    const secondParticipant = page.getByRole('row', { name: new RegExp(uniqueNpsbBankCode(2)) });
    await expect(secondParticipant).toBeVisible();
    await secondParticipant.click();
    npsbUpdateRequestIds.push(await deactivateNpsbParticipant(page, `PW NPSB deactivation ${runId}`));

    await page.getByRole('tab', { name: 'My Requests' }).click();
    const updatePattern = new RegExp(npsbUpdateRequestIds.filter(Boolean).join('|'));
    const matchedUpdateIds = new Set();
    await visitAllPages(page, async (currentPage) => {
      const rowTexts = await npsbRows(currentPage, updatePattern).allTextContents();
      for (const requestId of npsbUpdateRequestIds) {
        if (requestId && rowTexts.some((rowText) => rowText.includes(requestId))) matchedUpdateIds.add(requestId);
      }
    });
    expect(matchedUpdateIds.size).toBe(npsbUpdateRequestIds.length);
  });

  test('checker approves participant updates and maker captures both tabs', async ({ page, auth }) => {
    await auth.loginAs('checker');
    await page.goto('/approvals/approval-queues/system-configuration-approval');
    const updatePattern = new RegExp(npsbUpdateRequestIds.filter(Boolean).join('|'));
    const updates = npsbRows(page, updatePattern);
    await expect(updates).toHaveCount(npsbUpdateRequestIds.length);

    for (let i = 0; i < npsbUpdateRequestIds.length; i += 1) {
      await updates.nth(0).click();
      await page.getByRole('button', { name: /approve/i }).click();
      await confirmDecision(page);
      await page.goto('/approvals/approval-queues/system-configuration-approval');
    }

    await page.getByRole('tab', { name: /Approval History/i }).click();
    const historySearch = page.getByRole('searchbox', { name: /Search by Request ID/i }).last();
    for (const requestId of npsbUpdateRequestIds) {
      await historySearch.fill(requestId);
      await expect(page.getByRole('row', { name: new RegExp(requestId) })).toContainText(/Approved/i);
    }

    await auth.loginAs('maker');
    await page.goto(npsbBankWalletPath);
    await page.screenshot({ path: 'test-results/npsb-participants-tab.png', fullPage: true });
    await page.getByRole('tab', { name: 'My Requests' }).click();
    await page.screenshot({ path: 'test-results/npsb-my-requests-tab.png', fullPage: true });

    await page.getByRole('tab', { name: 'Participants' }).click();
    await page.getByRole('searchbox', { name: 'Search Bank Code or Name' }).fill(runId);
    await expect(page.getByRole('row', { name: new RegExp(uniqueNpsbBankName(1)) })).toContainText(/Edited/i);
    await expect(page.getByRole('row', { name: new RegExp(uniqueNpsbBankCode(2)) })).toContainText(/Inactive/i);
  });
});
