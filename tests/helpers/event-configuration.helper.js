const { configurationPages } = require('../data/configuration-pages');
const {
  openCreatePage,
  submitAndCheckRequired,
  submitForApproval,
  editTextField,
  deactivate,
  configurationRows,
} = require('./configuration-workflow.helper');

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

async function submitUniqueEvent(page) {
  return submitForApproval(page);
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
