const { expect } = require('@playwright/test');

async function finishSentForApprovalDialog(page) {
  const dialog = page.getByRole('dialog', { name: /Sent for approval/i });
  await expect(dialog).toBeVisible();
  const requestId = (await dialog.innerText()).match(/[A-Z]{3,5}-\d{4}-\d+/)?.[0];
  await dialog.getByRole('button', { name: 'Done' }).click();
  return requestId;
}

async function confirmDecision(page) {
  const confirmButton = page.getByRole('button', { name: 'Confirm' });
  if (await confirmButton.count()) await confirmButton.click();
}

async function rejectRequest(page) {
  const remarks = page.getByRole('textbox', { name: /Remarks.*reject/i });
  await expect(remarks).toHaveValue('Rejected by automated test');
  await page.getByRole('button', { name: /^Reject$/i }).click();
  const confirmation = page.getByRole('dialog', { name: 'Reject this request?' });
  await expect(confirmation).toBeVisible();
  await confirmation.getByRole('button', { name: 'Confirm' }).click();
  await expect(page.getByText(/rejected\./i).last()).toBeVisible({ timeout: 15_000 });
}

async function waitForApprovalQueue(page) {
  await expect(
    page.getByRole('row').filter({ hasText: /SCR-\d{4}-\d+/ }).first()
  ).toBeVisible({ timeout: 15_000 });
}

async function waitForApprovalRequest(page, requestId) {
  for (let pageIndex = 0; pageIndex < 20; pageIndex += 1) {
    const requestRow = page.getByRole('row').filter({ hasText: requestId }).first();
    if (await requestRow.count() && await requestRow.isVisible()) return;

    const next = page.getByRole('button', { name: 'Next page' });
    if (!(await next.count()) || await next.isDisabled()) break;
    await next.click();
    await page.waitForTimeout(300);
  }

  await expect(page.getByRole('row').filter({ hasText: requestId }).first())
    .toBeVisible({ timeout: 15_000 });
}

async function waitForRequestToLeaveQueue(page, requestId) {
  const requestRow = page.getByRole('row', { name: new RegExp(requestId) });
  for (let attempt = 0; attempt < 10; attempt += 1) {
    if (await requestRow.count() === 0) return;
    await page.waitForTimeout(2_000);
    await page.reload();
    await waitForApprovalQueue(page);
  }
  await expect(requestRow).toHaveCount(0, { timeout: 15_000 });
}

module.exports = {
  finishSentForApprovalDialog,
  confirmDecision,
  rejectRequest,
  waitForApprovalQueue,
  waitForApprovalRequest,
  waitForRequestToLeaveQueue,
};
