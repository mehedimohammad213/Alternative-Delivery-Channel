const { configurationPages } = require('../data/configuration-pages');
const { finishSentForApprovalDialog } = require('./approval.helper');
const { openCreatePage, submitAndCheckRequired, configurationRows } = require('./configuration-workflow.helper');

const operatingLimitConfigurationPath = configurationPages.operatingLimit.path;
const serviceChoices = [
  'Playwright Service 49926838',
  'Playwright Service 50201307',
  'Playwright Service 51563746',
  'Playwright Service 53093581',
  'Playwright Service 53711990',
];

async function openCreateOperatingLimit(page) {
  await openCreatePage(page, configurationPages.operatingLimit);
}

async function submitAndCheckRequiredOperatingLimitFields(page) {
  await submitAndCheckRequired(page, /required|must be selected|please select/i);
}

async function clickFirstEnabledButton(locator) {
  for (let index = 0; index < await locator.count(); index += 1) {
    const button = locator.nth(index);
    if (await button.isEnabled()) {
      await button.click();
      return;
    }
  }
  throw new Error('No approved operating-limit channel or segment is available');
}

async function fillVisibleOperatingLimitForm(page, index, remark, serviceOverride) {
  const dialog = page.getByRole('dialog', { name: /Create Operating Limit|Edit Operating Limit/i });
  await dialog.getByRole('radio', { name: 'Global Limit', exact: true }).click();
  const service = serviceOverride || serviceChoices[index % serviceChoices.length];
  await dialog.getByRole('combobox').nth(0).selectOption({ label: service });

  const channelButtons = dialog.getByRole('button').filter({ hasText: /Retail IB|NBFI|Bank Asia Zen App|CNB|Corporate Mobile App/ });
  const segmentButtons = dialog.getByRole('button').filter({ hasText: /Agent Banking|Conventional Banking|Offshore Banking|Islamic Banking/ });
  await clickFirstEnabledButton(channelButtons);
  await clickFirstEnabledButton(segmentButtons);

  await dialog.getByRole('combobox').nth(1).selectOption({ label: index % 2 ? 'Monthly' : 'Daily' });
  await dialog.getByRole('textbox', { name: /Number of Transactions/i }).fill(String(index + 1));
  await dialog.getByRole('textbox', { name: /Minimum Amount/i }).fill('100');
  await dialog.getByRole('textbox', { name: /Maximum Amount/i }).fill(String(1000 + index));
  await dialog.getByRole('textbox', { name: /Total Limit/i }).fill(String(2000 + index));
  await dialog.getByRole('radio', { name: 'Active', exact: true }).click();
  await dialog.getByRole('textbox', { name: /Remarks/i }).fill(remark);
}

async function submitUniqueOperatingLimit(page, index, remark) {
  for (let attempt = 0; attempt < serviceChoices.length; attempt += 1) {
    const dialog = page.getByRole('dialog', { name: /Create Operating Limit/i });
    await dialog.getByRole('button', { name: 'Submit for Approval' }).click();
    const duplicateMessage = page.getByText(/already exists|duplicate|pending request/i).first();
    if (await duplicateMessage.isVisible().catch(() => false)) {
      await fillVisibleOperatingLimitForm(page, index + attempt + 1, `${remark} retry ${attempt + 1}`);
      continue;
    }
    return finishSentForApprovalDialog(page);
  }
  throw new Error('Could not create a unique operating limit with the available service choices');
}

async function editOperatingLimit(page, suffix) {
  const dialog = page.getByRole('dialog', { name: /Edit Operating Limit/i });
  await dialog.getByRole('textbox', { name: /Maximum Amount/i }).fill('9999');
  await dialog.getByRole('textbox', { name: /Remarks/i }).fill(suffix);
  await dialog.getByRole('button', { name: /Submit for Approval|Save/i }).click();
  return finishSentForApprovalDialog(page);
}

async function deactivateOperatingLimit(page, remarks) {
  await page.getByRole('button', { name: /^Deactivate$/i }).click();
  const dialog = page.getByRole('dialog');
  const remarksField = dialog.getByRole('textbox', { name: /Remarks/i });
  if (await remarksField.count()) await remarksField.fill(remarks);
  await dialog.getByRole('button', { name: /Submit for Approval|Confirm|Yes/i }).click();
  return finishSentForApprovalDialog(page);
}

function operatingLimitRows(page, pattern) {
  return configurationRows(page, pattern);
}

module.exports = {
  operatingLimitConfigurationPath,
  openCreateOperatingLimit,
  submitAndCheckRequiredOperatingLimitFields,
  fillVisibleOperatingLimitForm,
  submitUniqueOperatingLimit,
  editOperatingLimit,
  deactivateOperatingLimit,
  operatingLimitRows,
};
