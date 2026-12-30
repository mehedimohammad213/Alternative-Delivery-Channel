const { expect } = require('@playwright/test');
const { finishSentForApprovalDialog } = require('./approval.helper');

async function openCreatePage(page, config) {
  await page.goto(config.path);
  await page.getByRole('button', { name: 'Create New' }).click();
}

async function submitAndCheckRequired(page, messagePattern) {
  await page.getByRole('button', { name: 'Submit for Approval' }).click();
  await expect(page.getByText(messagePattern).first()).toBeVisible();
}

async function submitForApproval(page) {
  await page.getByRole('button', { name: 'Submit for Approval' }).click();
  return finishSentForApprovalDialog(page);
}

async function editTextField(page, config, suffix, dialogPattern) {
  const editDialog = page.getByRole('dialog').filter({ hasText: dialogPattern });
  await expect(editDialog).toBeVisible();
  const field = editDialog.getByRole('textbox', { name: config.nameField });
  await field.fill(`${await field.inputValue()} ${suffix}`);
  await editDialog.getByRole('button', { name: /Submit for Approval|Save/i }).click();
  return finishSentForApprovalDialog(page);
}

async function deactivate(page) {
  await page.getByRole('button', { name: /^Deactivate$/i }).click();
  await page.getByRole('button', { name: /Submit|Confirm|Yes/i }).click();
  return finishSentForApprovalDialog(page);
}

function configurationRows(page, pattern) {
  return page.locator('tr:visible, [role="row"]:visible').filter({ hasText: pattern });
}

module.exports = {
  openCreatePage,
  submitAndCheckRequired,
  submitForApproval,
  editTextField,
  deactivate,
  configurationRows,
};
