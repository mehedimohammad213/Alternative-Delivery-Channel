const runId = `${Date.now()}${Math.floor(Math.random() * 1000)}`;

const createdRequestIds = [];
const updateRequestIds = [];
const eventRequestIds = [];
const eventUpdateRequestIds = [];
const serviceRequestTypeIds = [];
const serviceRequestUpdateIds = [];
const npsbRequestIds = [];
const npsbUpdateRequestIds = [];
const operatingLimitRequestIds = [];
const operatingLimitUpdateRequestIds = [];
const serviceLocationRequestIds = [];
const serviceLocationUpdateRequestIds = [];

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

function uniqueNpsbBankCode(index) {
  return String((Number(runId.slice(-3)) + index) % 1000).padStart(3, '0');
}

function uniqueNpsbBankName(index) {
  return `PW NPSB Participant ${runId} ${index}`;
}

function uniqueOperatingLimitRemark(index) {
  return `PW Operating Limit ${runId} ${index}`;
}

function uniqueServiceLocationName(index) {
  return `PW Service Location ${runId} ${index}`;
}

function uniqueServiceLocationContact(index) {
  return `017${String(Number(runId.slice(-8)) + index).slice(-8).padStart(8, '0')}`;
}

module.exports = {
  runId,
  createdRequestIds,
  updateRequestIds,
  eventRequestIds,
  eventUpdateRequestIds,
  serviceRequestTypeIds,
  serviceRequestUpdateIds,
  npsbRequestIds,
  npsbUpdateRequestIds,
  operatingLimitRequestIds,
  operatingLimitUpdateRequestIds,
  serviceLocationRequestIds,
  serviceLocationUpdateRequestIds,
  uniqueServiceName,
  uniqueServiceCode,
  uniqueEventName,
  uniqueRequestTypeCode,
  uniqueRequestTypeName,
  uniqueNpsbBankCode,
  uniqueNpsbBankName,
  uniqueOperatingLimitRemark,
  uniqueServiceLocationName,
  uniqueServiceLocationContact,
};
