const { expect } = require('@playwright/test');

async function visitAllPages(page, visitPage) {
  while (true) {
    await visitPage(page);
    const next = page.getByRole('button', { name: 'Next page' });
    if (await next.isDisabled()) break;
    await next.click();
  }
}

async function expectPaginationSummary(page, expectedTotal) {
  await expect(page.getByText(new RegExp(`Showing \\d+ of ${expectedTotal}`))).toBeVisible();
}

module.exports = { visitAllPages, expectPaginationSummary };
