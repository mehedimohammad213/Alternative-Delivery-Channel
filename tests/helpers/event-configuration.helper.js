const { configurationPages } = require('../data/configuration-pages');
const {
  openCreatePage,
  submitAndCheckRequired,
  editTextField,
  deactivate,
  configurationRows,
} = require('./configuration-workflow.helper');
const { finishSentForApprovalDialog } = require('./approval.helper');

const eventConfigurationPath = configurationPages.event.path;

async function openCreateEvent(page) {
  await openCreatePage(page, configurationPages.event);
}

async function submitAndCheckRequiredEventFields(page) {
  await submitAndCheckRequired(page, /required|please select at least one/i);
}

async function fillVisibleEventForm(page, name) {
  await page.getByRole('textbox', { name: 'Event Name*' }).fill(name);
  await page.getByRole('group', { name: 'Banking Channels' }).getByRole('button', { name: 'CNB' }).click();
  await page.getByRole('group', { name: 'Banking Segments' }).getByRole('button', { name: 'Agent Banking' }).click();
  await page.getByRole('radio', { name: 'Active', exact: true }).click();
}

async function submitUniqueEvent(page, name) {
  const nameInput = page.getByRole('textbox', { name: 'Event Name*' });

  for (let attempt = 0; attempt < 3; attempt += 1) {
    await page.getByRole('button', { name: 'Submit for Approval' }).click();

    const duplicateMessage = page.getByText(/already exists|duplicate/i).first();
    if (await duplicateMessage.isVisible().catch(() => false)) {
      await nameInput.fill(`${name}-${attempt + 1}`);
      continue;
    }

    return finishSentForApprovalDialog(page);
  }

  throw new Error(`Could not create a unique event name for ${name} after 3 attempts`);
}

async function editEventName(page, suffix) {
  return editTextField(page, configurationPages.event, suffix, /Edit Event/i);
}

async function deactivateEvent(page) {
  return deactivate(page);
}

function eventRows(page, eventPattern) {
  return configurationRows(page, eventPattern);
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
