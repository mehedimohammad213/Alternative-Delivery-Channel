const configurationPages = {
  service: {
    path: '/approvals/configuration/service-configuration',
    nameField: 'Service Name*',
    searchLabel: 'Search code or name',
  },
  event: {
    path: '/approvals/configuration/event-master',
    nameField: 'Event Name*',
    searchLabel: 'Search Event ID or Name',
  },
  serviceRequest: {
    path: '/approvals/configuration/service-request-configuration',
    searchLabel: 'Search Code or Name',
  },
  npsbBankWallet: {
    path: '/approvals/configuration/npsb-bank-wallet-setup',
    searchLabel: 'Search Bank or Wallet',
  },
  serviceLocation: {
    path: '/approvals/configuration/service-location-management',
    searchLabel: 'Search location name',
  },
  operatingLimit: {
    path: '/approvals/configuration/operating-limit-configuration',
    searchLabel: 'Search Code or Name',
  },
};

module.exports = { configurationPages };
