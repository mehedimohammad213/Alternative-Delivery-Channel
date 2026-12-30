const { configurationPages } = require('../data/configuration-pages');
const {
  openCreatePage,
  submitAndCheckRequired,
  configurationRows,
} = require('./configuration-workflow.helper');
const { finishSentForApprovalDialog } = require('./approval.helper');

const npsbBankWalletPath = configurationPages.npsbBankWallet.path;

async function openCreateNpsbParticipant(page) {
  await openCreatePage(page, configurationPages.npsbBankWallet);
}

async function submitAndCheckRequiredNpsbFields(page) {
  await submitAndCheckRequired(page, /required|must be selected|please select/i);
}

async function fillVisibleNpsbForm(page, bankCode, bankName) {
  await page.getByRole('textbox', { name: 'Bank Code*' }).fill(bankCode);
  await page.getByRole('textbox', { name: 'Bank Name*' }).fill(bankName);
  await page.getByRole('combobox', { name: 'Institute Type*' }).selectOption({ label: 'Bank' });
  await page.getByRole('combobox', { name: 'Bank Network*' }).selectOption({ label: 'NPSB' });
  await page.getByRole('radio', { name: 'Active', exact: true }).click();
}

async function submitUniqueNpsbParticipant(page, bankCode, bankName) {
  const codeInput = page.getByRole('textbox', { name: 'Bank Code*' });

  for (let attempt = 0; attempt < 3; attempt += 1) {
    await page.getByRole('button', { name: 'Submit for Approval' }).click();

    const duplicateMessage = page.getByText(/already exists|duplicate/i).first();
    if (await duplicateMessage.isVisible().catch(() => false)) {
      const nextCode = String((Number(bankCode) + attempt + 1) % 1000).padStart(3, '0');
      await codeInput.fill(nextCode);
      continue;
    }

    return finishSentForApprovalDialog(page);
  }

  throw new Error(`Could not create a unique NPSB participant named ${bankName} after 3 attempts`);
}

async function editNpsbBankName(page, suffix) {
  const editDialog = page.getByRole('dialog').filter({ hasText: /Edit NPSB Bank|Edit Bank|Edit Participant/i });
  const nameInput = editDialog.getByRole('textbox', { name: 'Bank Name*' });
  await nameInput.fill(`${await nameInput.inputValue()} ${suffix}`);
  await editDialog.getByRole('button', { name: /Submit for Approval|Save/i }).click();
  return finishSentForApprovalDialog(page);
}

async function deactivateNpsbParticipant(page, remarks = 'PW automated NPSB deactivation request') {
  await page.getByRole('button', { name: /^Deactivate$/i }).click();
  const dialog = page.getByRole('dialog');
  const remarksField = dialog.getByRole('textbox', { name: /Remarks\*/i });
  if (await remarksField.count()) await remarksField.fill(remarks);
  await dialog.getByRole('button', { name: /Submit for Approval|Confirm|Yes/i }).click();
  return finishSentForApprovalDialog(page);
}

function npsbRows(page, pattern) {
  return configurationRows(page, pattern);
}

module.exports = {
  npsbBankWalletPath,
  openCreateNpsbParticipant,
  submitAndCheckRequiredNpsbFields,
  fillVisibleNpsbForm,
  submitUniqueNpsbParticipant,
  editNpsbBankName,
  deactivateNpsbParticipant,
  npsbRows,
};
