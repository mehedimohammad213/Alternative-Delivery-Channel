const { expect } = require('@playwright/test');
const { finishSentForApprovalDialog } = require('./approval.helper');

const eventConfigurationPath = '/approvals/configuration/event-master';

async function openCreateEvent(page) {
  await page.goto(eventConfigurationPath);
  await page.getByRole('button', { name: 'Create New' }).click();
}

async function submitAndCheckRequiredEventFields(page) {
  await page.getByRole('button', { name: 'Submit for Approval' }).click();
  await expect(page.getByText(/required|please select at least one/i).first()).toBeVisible();
}

async function fillVisibleEventForm(page, name) {
  await page.getByRole('textbox', { name: 'Event Name*' }).fill(name);
  await page.getByRole('group', { name: 'Banking Channels' }).getByRole('button', { name: 'CNB' }).click();
  await page.getByRole('group', { name: 'Banking Segments' }).getByRole('button', { name: 'Agent Banking' }).click();
  await page.getByRole('radio', { name: 'Active', exact: true }).click();
}

async function submitUniqueEvent(page) {
  await page.getByRole('button', { name: 'Submit for Approval' }).click();
  return finishSentForApprovalDialog(page);
}

async function editEventName(page, suffix) {
  const editDialog = page.getByRole('dialog').filter({ hasText: /Edit Event/i });
  await expect(editDialog).toBeVisible();
  const eventName = editDialog.getByRole('textbox', { name: 'Event Name*' });
  await eventName.fill(`${await eventName.inputValue()} ${suffix}`);
  await editDialog.getByRole('button', { name: /Submit for Approval|Save/i }).click();
  return finishSentForApprovalDialog(page);
}

async function deactivateEvent(page) {
  await page.getByRole('button', { name: /^Deactivate$/i }).click();
  await page.getByRole('button', { name: /Submit|Confirm|Yes/i }).click();
  return finishSentForApprovalDialog(page);
}

function eventRows(page, eventPattern) {
  return page.locator('tr:visible, [role="row"]:visible').filter({ hasText: eventPattern });
}

module.exports = {
  eventConfigurationPath,
  openCreateEvent,
  submitAndCheckRequiredEventFields,
  fillVisibleEventForm,
  submitUniqueEvent,
  editEventName,
  deactivateEvent,
  eventRows,
};
