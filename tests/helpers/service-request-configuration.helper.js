const { configurationPages } = require('../data/configuration-pages');
const {
  openCreatePage,
  submitAndCheckRequired,
  configurationRows,
} = require('./configuration-workflow.helper');
const { finishSentForApprovalDialog } = require('./approval.helper');

const serviceRequestConfigurationPath = configurationPages.serviceRequest.path;

async function openCreateServiceRequest(page) {
  await openCreatePage(page, configurationPages.serviceRequest);
}

async function submitAndCheckRequiredServiceRequestFields(page) {
  await submitAndCheckRequired(page, /required|please select at least one/i);
}

async function fillVisibleServiceRequestForm(page, code, name) {
  await page.getByRole('textbox', { name: 'Request Type Code*' }).fill(code);
  await page.getByRole('textbox', { name: 'Request Type Name*' }).fill(name);
  await page.getByRole('combobox', { name: 'Request Applicability*' }).selectOption({ label: 'CASA Account-specific' });
  await page.getByRole('combobox', { name: 'Responsible Department*' }).selectOption({ label: 'Branch Operations' });
  await page.getByRole('radiogroup', { name: 'Routing Status' }).getByRole('radio', { name: 'Active', exact: true }).click();
  await page.getByRole('group', { name: 'Banking Channels' }).getByRole('button', { name: 'Bank Asia Zen App' }).click();
  await page.getByRole('group', { name: 'Banking Segments' }).getByRole('button', { name: 'Agent Banking' }).click();
  await page.getByRole('radiogroup', { name: 'Charge Applicable' }).getByRole('radio', { name: 'No', exact: true }).click();
}

async function submitUniqueServiceRequest(page, code, name) {
  const codeInput = page.getByRole('textbox', { name: 'Request Type Code*' });

  for (let attempt = 0; attempt < 3; attempt += 1) {
    await page.getByRole('button', { name: 'Submit for Approval' }).click();

    const duplicateMessage = page.getByText(/already exists|duplicate/i).first();
    if (await duplicateMessage.isVisible().catch(() => false)) {
      await codeInput.fill(`${code}-${attempt + 1}`);
      continue;
    }

    return finishSentForApprovalDialog(page);
  }

  throw new Error(`Could not create a unique service request type named ${name} after 3 attempts`);
}

async function editServiceRequestName(page, suffix) {
  const editDialog = page.getByRole('dialog').filter({ hasText: /Edit Request Type/i });
  const nameInput = editDialog.getByRole('textbox', { name: 'Request Type Name*' });
  await nameInput.fill(`${await nameInput.inputValue()} ${suffix}`);
  await editDialog.getByRole('button', { name: /Submit for Approval|Save/i }).click();
  return finishSentForApprovalDialog(page);
}

async function deactivateServiceRequest(page, remarks = 'PW automated deactivation request') {
  await page.getByRole('button', { name: /^Deactivate$/i }).click();
  const dialog = page.getByRole('dialog', { name: /Request deactivation/i });
  await dialog.getByRole('textbox', { name: 'Remarks*' }).fill(remarks);
  await dialog.getByRole('button', { name: 'Submit for Approval' }).click();
  return finishSentForApprovalDialog(page);
}

function serviceRequestRows(page, pattern) {
  return configurationRows(page, pattern);
}

module.exports = {
  serviceRequestConfigurationPath,
  openCreateServiceRequest,
  submitAndCheckRequiredServiceRequestFields,
  fillVisibleServiceRequestForm,
  submitUniqueServiceRequest,
  editServiceRequestName,
  deactivateServiceRequest,
  serviceRequestRows,
};
