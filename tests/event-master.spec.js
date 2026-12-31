const { test, expect } = require('./fixtures/auth.fixture');
const {
  runId,
  eventRequestIds,
  eventUpdateRequestIds,
  uniqueEventName,
} = require('./data/test-data');
const {
  openCreateEvent,
  submitAndCheckRequiredEventFields,
  fillVisibleEventForm,
  submitUniqueEvent,
  editEventName,
  deactivateEvent,
  eventRows,
  eventConfigurationPath,
} = require('./helpers/event-configuration.helper');
const {
  confirmDecision,
  rejectRequest,
  waitForApprovalRequest,
} = require('./helpers/approval.helper');
const { visitAllPages } = require('./helpers/pagination.helper');

test.describe.configure({ mode: 'serial' });

test.describe('Event Master workflow', () => {
  test('maker creates three events, checker approves two and rejects one', async ({ page, auth }) => {
    await auth.loginAs('maker');

    for (let i = 1; i <= 3; i += 1) {
      await openCreateEvent(page);
      await submitAndCheckRequiredEventFields(page);
      await fillVisibleEventForm(page, uniqueEventName(i));
      eventRequestIds.push(await submitUniqueEvent(page, uniqueEventName(i)));
    }

    await page.getByRole('tab', { name: 'My Requests' }).click();
    const requestPattern = new RegExp(eventRequestIds.filter(Boolean).join('|'));
    const matchedRequestIds = new Set();
    await visitAllPages(page, async (currentPage) => {
      const rowTexts = await eventRows(currentPage, requestPattern).allTextContents();
      for (const requestId of eventRequestIds) {
        if (rowTexts.some((rowText) => rowText.includes(requestId))) matchedRequestIds.add(requestId);
      }
    });
    expect(matchedRequestIds.size).toBe(eventRequestIds.length);

    await auth.loginAs('checker');
    await page.goto('/approvals/approval-queues/system-configuration-approval');
    const queueRows = eventRows(page, requestPattern);
    await expect(queueRows).toHaveCount(eventRequestIds.length);

    for (let i = 0; i < eventRequestIds.length; i += 1) {
      await waitForApprovalRequest(page, eventRequestIds[i]);
      await page.getByRole('row', { name: new RegExp(eventRequestIds[i]) }).click();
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
      await historySearch.fill(eventRequestIds[i]);
      await expect(page.getByRole('row', { name: new RegExp(eventRequestIds[i]) })).toContainText(/Approved/i);
    }
    await historySearch.fill(eventRequestIds[2]);
    await expect(page.getByRole('row', { name: new RegExp(eventRequestIds[2]) })).toContainText(/Rejected/i);
  });

  test('maker verifies event decisions and filters event data', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(eventConfigurationPath);

    await page.getByRole('tab', { name: 'My Requests' }).click();
    const requestPattern = new RegExp(eventRequestIds.filter(Boolean).join('|'));
    const requests = eventRows(page, requestPattern);
    await expect(requests).toHaveCount(eventRequestIds.length);
    await expect(requests.filter({ hasText: /approved/i })).toHaveCount(2);
    await expect(requests.filter({ hasText: /rejected/i })).toHaveCount(1);

    await page.getByRole('tab', { name: 'Events' }).click();
    const search = page.getByRole('searchbox', { name: 'Search Event ID or Name' });
    await search.fill(runId);
    const searchedEvents = eventRows(page, new RegExp(runId));
    await expect(searchedEvents).toHaveCount(2);
    await expect(searchedEvents.first()).toContainText(runId);

    await search.fill('');
    await page.getByRole('button', { name: /^Filters/ }).click();
    await page.getByRole('combobox', { name: 'Banking Channel' }).selectOption({ label: 'CNB' });
    await page.getByRole('combobox', { name: 'Banking Segment' }).selectOption({ label: 'Agent Banking' });
    await page.getByRole('combobox', { name: 'Status' }).selectOption({ label: 'Active' });
    await page.getByRole('button', { name: 'Apply' }).click();

    const filteredEvents = eventRows(page, new RegExp(runId));
    await expect(filteredEvents).toHaveCount(eventRequestIds.length - 1);
    for (let i = 0; i < eventRequestIds.length - 1; i += 1) {
      await expect(filteredEvents.nth(i)).toContainText(/CNB/i);
      await expect(filteredEvents.nth(i)).toContainText(/Agent Banking/i);
    }
    await expect(page.getByRole('button', { name: /Filters 3/i })).toBeVisible();
    await page.screenshot({ path: 'test-results/event-filtered-results.png', fullPage: true });
  });

  test('maker edits one approved event and deactivates another', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(eventConfigurationPath);
    await page.getByRole('tab', { name: 'Events' }).click();
    const eventSearch = page.getByRole('searchbox', { name: 'Search Event ID or Name' });
    await eventSearch.fill(runId);

    const firstEvent = page.getByRole('row', { name: new RegExp(uniqueEventName(1)) });
    await expect(firstEvent).toBeVisible();
    await firstEvent.click();
    await page.getByRole('button', { name: /^Edit$/i }).click();
    eventUpdateRequestIds.push(await editEventName(page, 'Edited'));

    await page.getByRole('tab', { name: 'Events' }).click();
    await eventSearch.fill(runId);
    const secondEvent = page.getByRole('row', { name: new RegExp(uniqueEventName(2)) });
    await expect(secondEvent).toBeVisible();
    await secondEvent.click();
    eventUpdateRequestIds.push(await deactivateEvent(page));

    await page.getByRole('tab', { name: 'My Requests' }).click();
    const updateRequestPattern = new RegExp(eventUpdateRequestIds.filter(Boolean).join('|'));
    const matchedUpdateRequestIds = new Set();
    await visitAllPages(page, async (currentPage) => {
      const rowTexts = await eventRows(currentPage, updateRequestPattern).allTextContents();
      for (const requestId of eventUpdateRequestIds) {
        if (requestId && rowTexts.some((rowText) => rowText.includes(requestId))) {
          matchedUpdateRequestIds.add(requestId);
        }
      }
    });
    expect(matchedUpdateRequestIds.size).toBe(eventUpdateRequestIds.length);
  });

  test('checker approves event updates and maker captures event tabs', async ({ page, auth }) => {
    await auth.loginAs('checker');
    await page.goto('/approvals/approval-queues/system-configuration-approval');
    const updatePattern = new RegExp(eventUpdateRequestIds.filter(Boolean).join('|'));
    const updates = eventRows(page, updatePattern);
    await expect(updates).toHaveCount(eventUpdateRequestIds.length);
    await page.screenshot({ path: 'test-results/event-checker-pending-approval.png', fullPage: true });

    for (let i = 0; i < eventUpdateRequestIds.length; i += 1) {
      await updates.nth(0).click();
      await page.getByRole('button', { name: /approve/i }).click();
      await confirmDecision(page);
      await page.goto('/approvals/approval-queues/system-configuration-approval');
    }

    await page.getByRole('tab', { name: /Approval History/i }).click();
    const historySearch = page.getByRole('searchbox', { name: /Search by Request ID/i }).last();
    for (const requestId of eventUpdateRequestIds) {
      await historySearch.fill(requestId);
      await expect(page.getByRole('row', { name: new RegExp(requestId) })).toContainText(/Approved/i);
    }
    await page.screenshot({ path: 'test-results/event-checker-approval-history.png', fullPage: true });

    await auth.loginAs('maker');
    await page.goto(eventConfigurationPath);
    await page.screenshot({ path: 'test-results/event-tab.png', fullPage: true });
    await page.getByRole('tab', { name: 'My Requests' }).click();
    await page.screenshot({ path: 'test-results/event-my-requests-tab.png', fullPage: true });
  });

  test('maker sees the Event Master page controls', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(eventConfigurationPath);

    await expect(page.getByRole('heading', { name: 'Event' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create New' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Events' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'My Requests' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Filters$/i })).toBeVisible();
    await expect(page.getByRole('searchbox', { name: 'Search Event ID or Name' })).toBeVisible();
  });

  test('maker sees duplicate event name validation', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(eventConfigurationPath);
    const existingName = await page.locator('tbody tr:visible').first().locator('td').nth(1).innerText();

    await openCreateEvent(page);
    await page.getByRole('textbox', { name: 'Event Name*' }).fill(existingName);
    await page.getByRole('group', { name: 'Banking Channels' }).getByRole('button', { name: 'CNB' }).click();
    await page.getByRole('group', { name: 'Banking Segments' }).getByRole('button', { name: 'Agent Banking' }).click();
    await page.getByRole('radio', { name: 'Active', exact: true }).click();
    await page.getByRole('button', { name: 'Submit for Approval' }).click();

    await expect(page.getByText(/already exists|duplicate/i).first()).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
  });

  test('maker can paginate events', async ({ page, auth }) => {
    await auth.loginAs('maker');
    await page.goto(eventConfigurationPath);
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
