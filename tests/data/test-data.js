const runId = `${Date.now()}${Math.floor(Math.random() * 1000)}`;

const createdRequestIds = [];
const updateRequestIds = [];
const eventRequestIds = [];
const eventUpdateRequestIds = [];
const serviceRequestTypeIds = [];
const serviceRequestUpdateIds = [];

function uniqueServiceName(index) {
  return `PW Service Configuration ${runId} ${index}`;
}

function uniqueServiceCode(index) {
  return `PW-${runId.slice(-8)}-${index}-${Math.floor(Math.random() * 100000)}`;
}

function uniqueEventName(index) {
  return `PW Event Configuration ${runId} ${index}`;
}

function uniqueRequestTypeCode(index) {
  return `PW-SR-${runId.slice(-8)}-${index}`;
}

function uniqueRequestTypeName(index) {
  return `PW Service Request ${runId} ${index}`;
}

module.exports = {
  runId,
  createdRequestIds,
  updateRequestIds,
  eventRequestIds,
  eventUpdateRequestIds,
  serviceRequestTypeIds,
  serviceRequestUpdateIds,
  uniqueServiceName,
  uniqueServiceCode,
  uniqueEventName,
  uniqueRequestTypeCode,
  uniqueRequestTypeName,
};
