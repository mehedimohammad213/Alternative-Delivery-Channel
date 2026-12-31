const { expect } = require('@playwright/test');
const { configurationPages } = require('../data/configuration-pages');
const { finishSentForApprovalDialog } = require('./approval.helper');
const { configurationRows } = require('./configuration-workflow.helper');

const serviceLocationPath = configurationPages.serviceLocation.path;

async function openCreateServiceLocation(page) {
  await page.goto(serviceLocationPath);
  await page.getByRole('button', { name: 'Add New Location' }).click();
}

async function submitAndCheckRequiredServiceLocationFields(page) {
  await page.getByRole('button', { name: 'Submit for Approval' }).click();
  await expect(page.getByText(/required|must be selected|please select/i).first()).toBeVisible();
}

async function fillVisibleServiceLocationForm(page, name, contact, address = `${name} Address`, branchCodeOverride) {
  const dialog = page.getByRole('dialog').filter({ hasText: /Create Service Location|Edit Service Location/i });
  await dialog.getByRole('combobox', { name: 'Location Type*' }).selectOption({ label: 'Branch' });
  await dialog.getByRole('textbox', { name: 'Location Name*' }).fill(name);
  await dialog.getByRole('textbox', { name: 'Contact Number*' }).fill(contact);
  const branchCode = dialog.getByRole('textbox', { name: 'Branch Code*' });
  if (await branchCode.count()) {
    await branchCode.fill(branchCodeOverride || String(Number(contact.slice(-3)) % 1000).padStart(3, '0'));
  }
  await dialog.getByRole('textbox', { name: 'Address*' }).fill(address);
  await dialog.getByRole('combobox', { name: 'District / City*' }).selectOption({ label: 'Dhaka' });
  const area = dialog.getByRole('combobox', { name: 'Area / Thana*' });
  await expect(area.locator('option', { hasText: 'Dhanmondi' })).toHaveCount(1, { timeout: 5_000 });
  await area.selectOption({ label: 'Dhanmondi' });
  await dialog.getByRole('textbox', { name: 'Postal Code' }).fill('1205');
  await dialog.getByRole('checkbox', { name: 'Bank Asia Zen App', exact: true }).check();
}

async function submitServiceLocation(page) {
  await page.getByRole('button', { name: 'Submit for Approval' }).click();
  return finishSentForApprovalDialog(page);
}

async function editServiceLocation(page, suffix) {
  const dialog = page.getByRole('dialog').filter({ hasText: /Edit Service Location/i });
  await expect(dialog).toBeVisible({ timeout: 15_000 });
  const nameField = dialog.getByRole('textbox', { name: 'Location Name*' });
  await nameField.fill(`${await nameField.inputValue()} ${suffix}`);
  await dialog.getByRole('button', { name: /Submit for Approval|Save/i }).click();
  return finishSentForApprovalDialog(page);
}

async function deactivateServiceLocation(page, remarks) {
  await page.getByRole('button', { name: /^Deactivate$/i }).click();
  const dialog = page.getByRole('dialog');
  const remarksField = dialog.getByRole('textbox', { name: /Remarks/i });
  if (await remarksField.count()) await remarksField.fill(remarks);
  await dialog.getByRole('button', { name: /Submit for Approval|Confirm|Yes/i }).click();
  return finishSentForApprovalDialog(page);
}

function serviceLocationRows(page, pattern) {
  return configurationRows(page, pattern);
}

module.exports = {
  serviceLocationPath,
  openCreateServiceLocation,
  submitAndCheckRequiredServiceLocationFields,
  fillVisibleServiceLocationForm,
  submitServiceLocation,
  editServiceLocation,
  deactivateServiceLocation,
  serviceLocationRows,
};
