const { expect } = require('@playwright/test');
const { configurationPages } = require('../data/configuration-pages');
const { finishSentForApprovalDialog } = require('./approval.helper');
const { openCreatePage, submitAndCheckRequired, configurationRows } = require('./configuration-workflow.helper');

const operatingLimitConfigurationPath = configurationPages.operatingLimit.path;
async function openCreateOperatingLimit(page) {
  await openCreatePage(page, configurationPages.operatingLimit);
}

async function operatingLimitServiceChoices(page) {
  const dialog = page.getByRole('dialog', { name: /Create Operating Limit/i });
  const options = await dialog.getByRole('combobox').nth(0).locator('option').allTextContents();
  return options
    .map((option) => option.trim())
    .filter((option) => option && !/^select a service$/i.test(option))
    .sort((a, b) => Number(b.startsWith('PW Service Configuration')) - Number(a.startsWith('PW Service Configuration')));
}

async function closeCreateOperatingLimit(page) {
  const dialog = page.getByRole('dialog', { name: /Create Operating Limit/i });
  if (await dialog.count()) await dialog.getByRole('button', { name: 'Close' }).click({ force: true }).catch(() => {});
  const discardDialog = page.getByRole('dialog', { name: /Discard your changes/i });
  if (await discardDialog.count()) {
    await discardDialog.getByRole('button', { name: /Discard|Yes|Confirm/i }).click().catch(() => {});
  }
}

async function openOperatingLimitByService(page, service) {
  for (let refresh = 0; refresh < 5; refresh += 1) {
    for (let pageIndex = 0; pageIndex < 30; pageIndex += 1) {
      const row = page.getByRole('row').filter({ hasText: service }).first();
      if (await row.count() && await row.isVisible()) {
        await row.click();
        return;
      }
      const next = page.getByRole('button', { name: 'Next page' });
      if (!(await next.count()) || await next.isDisabled()) break;
      await next.click();
      await page.waitForTimeout(300);
    }
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1_000);
  }
  throw new Error(`Operating limit row not found for service: ${service}`);
}

async function submitAndCheckRequiredOperatingLimitFields(page) {
  await submitAndCheckRequired(page, /required|must be selected|please select/i);
}

async function clickFirstEnabledButton(locator, preferredIndex = 0) {
  const enabledButtons = [];
  for (let index = 0; index < await locator.count(); index += 1) {
    const button = locator.nth(index);
    if (await button.isEnabled()) {
      enabledButtons.push(button);
    }
  }
  if (!enabledButtons.length) throw new Error('No approved operating-limit channel or segment is available');
  await enabledButtons[preferredIndex % enabledButtons.length].click();
}

async function fillVisibleOperatingLimitForm(page, index, remark, serviceOverride) {
  const dialog = page.getByRole('dialog', { name: /Create Operating Limit|Edit Operating Limit/i });
  await dialog.getByRole('radio', { name: 'Global Limit', exact: true }).click();
  const service = serviceOverride;
  await dialog.getByRole('combobox').nth(0).selectOption({ label: service });
  const channelButtons = dialog.getByRole('button').filter({ hasText: /Retail IB|NBFI|Bank Asia Zen App|CNB|Corporate Mobile App/ });
  const segmentButtons = dialog.getByRole('button').filter({ hasText: /Agent Banking|Conventional Banking|Offshore Banking|Islamic Banking/ });
  await clickFirstEnabledButton(channelButtons, index + 1);
  await clickFirstEnabledButton(segmentButtons, index + 1);
  await dialog.getByRole('combobox').nth(1).selectOption({ label: index % 2 ? 'Monthly' : 'Daily' });
  await dialog.getByRole('textbox', { name: /Number of Transactions/i }).fill(String(index + 1));
  await dialog.getByRole('textbox', { name: /Minimum Amount/i }).fill('100');
  await dialog.getByRole('textbox', { name: /Maximum Amount/i }).fill(String(1000 + index));
  await dialog.getByRole('textbox', { name: /Total Limit/i }).fill(String(2000 + index));
  await dialog.getByRole('radio', { name: 'Active', exact: true }).click();
  await dialog.getByRole('textbox', { name: /Remarks/i }).fill(remark);
}

async function submitUniqueOperatingLimit(page, index, remark) {
  const dialog = page.getByRole('dialog', { name: /Create Operating Limit/i });
  await dialog.getByRole('button', { name: 'Submit for Approval' }).click();
  const sentDialog = page.getByRole('dialog', { name: /Sent for approval/i });
  try {
    await expect(sentDialog).toBeVisible({ timeout: 1_500 });
  } catch (error) {
    return null;
  }
  return finishSentForApprovalDialog(page);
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
  operatingLimitServiceChoices,
  closeCreateOperatingLimit,
  openOperatingLimitByService,
  fillVisibleOperatingLimitForm,
  submitUniqueOperatingLimit,
  editOperatingLimit,
  deactivateOperatingLimit,
  operatingLimitRows,
};
