const { expect } = require('@playwright/test');

async function visitAllPages(page, visitPage) {
  while (true) {
    await visitPage(page);
    const next = page.getByRole('button', { name: 'Next page' });
    if (await next.isDisabled()) break;

    const firstRow = page.locator('tbody tr:visible').first();
    const firstRowText = await firstRow.innerText().catch(() => null);
    await next.click();
    if (firstRowText) {
      await expect(firstRow).not.toHaveText(firstRowText);
    }
  }
}

async function expectPaginationSummary(page, expectedTotal) {
  await expect(page.getByText(new RegExp(`Showing \\d+ of ${expectedTotal}`))).toBeVisible();
}

module.exports = { visitAllPages, expectPaginationSummary };
