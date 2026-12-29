const runId = `${Date.now()}${Math.floor(Math.random() * 1000)}`;

const createdRequestIds = [];
const updateRequestIds = [];

function uniqueServiceName(index) {
  return `PW Service Configuration ${runId} ${index}`;
}

function uniqueServiceCode(index) {
  return `PW-${runId.slice(-8)}-${index}-${Math.floor(Math.random() * 100000)}`;
}

module.exports = {
  runId,
  createdRequestIds,
  updateRequestIds,
  uniqueServiceName,
  uniqueServiceCode,
};
