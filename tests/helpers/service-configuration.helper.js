const { uniqueServiceCode } = require('../data/test-data');
const { configurationPages } = require('../data/configuration-pages');
const { finishSentForApprovalDialog } = require('./approval.helper');
const {
  openCreatePage,
  submitAndCheckRequired,
  submitForApproval,
  configurationRows,
} = require('./configuration-workflow.helper');

const serviceConfigurationPath = configurationPages.service.path;

async function openCreateServiceConfiguration(page) {
  await openCreatePage(page, configurationPages.service);
}

async function submitAndCheckRequiredFields(page) {
  await submitAndCheckRequired(page, /required|must be selected|please fill/i);
}

async function fillVisibleForm(page, name, index) {
  await page.getByRole('textbox', { name: 'Service Code*' }).fill(uniqueServiceCode(index));
  await page.getByRole('textbox', { name: 'Service Name*' }).fill(name);
  await page.getByRole('button', { name: 'Agent Banking' }).click();
  await page.getByRole('button', { name: 'Bank Asia Zen App' }).click();
}

async function submitUniqueService(page, name, index) {
  const codeInput = page.getByRole('textbox', { name: 'Service Code*' });

  for (let attempt = 0; attempt < 3; attempt += 1) {
    await page.getByRole('button', { name: 'Submit for Approval' }).click();

    const duplicateMessage = page.getByText(/already exists|duplicate/i).first();
    if (await duplicateMessage.isVisible().catch(() => false)) {
      await codeInput.fill(`${uniqueServiceCode(index)}-${attempt + 1}`);
      continue;
    }

    return finishSentForApprovalDialog(page);
  }

  throw new Error(`Could not create a unique service code for ${name} after 3 attempts`);
}

function requestRows(page, requestPattern) {
  return configurationRows(page, requestPattern);
}

module.exports = {
  serviceConfigurationPath,
  openCreateServiceConfiguration,
  submitAndCheckRequiredFields,
  fillVisibleForm,
  submitUniqueService,
  requestRows,
};
