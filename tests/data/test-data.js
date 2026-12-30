const runId = `${Date.now()}${Math.floor(Math.random() * 1000)}`;

const createdRequestIds = [];
const updateRequestIds = [];
const eventRequestIds = [];
const eventUpdateRequestIds = [];

function uniqueServiceName(index) {
  return `PW Service Configuration ${runId} ${index}`;
}

function uniqueServiceCode(index) {
  return `PW-${runId.slice(-8)}-${index}-${Math.floor(Math.random() * 100000)}`;
}

function uniqueEventName(index) {
  return `PW Event Configuration ${runId} ${index}`;
}

module.exports = {
  runId,
  createdRequestIds,
  updateRequestIds,
  eventRequestIds,
  eventUpdateRequestIds,
  uniqueServiceName,
  uniqueServiceCode,
  uniqueEventName,
};
