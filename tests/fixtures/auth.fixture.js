const { test: base, expect } = require('@playwright/test');

function requiredEnv(name) {
  if (!process.env[name]) {
    throw new Error(`Missing ${name}. Add it to .env before running the tests.`);
  }
  return process.env[name];
}

const users = {
  maker: {
    username: () => requiredEnv('MAKER_USERNAME'),
    password: () => requiredEnv('MAKER_PASSWORD'),
  },
  checker: {
    username: () => requiredEnv('CHECKER_USERNAME'),
    password: () => requiredEnv('CHECKER_PASSWORD'),
  },
};

const test = base.extend({
  auth: async ({ page }, use) => {
    const auth = {
      loginAs: async (role) => {
        const user = users[role];
        if (!user) throw new Error(`Unsupported role: ${role}`);

        const profile = page.getByRole('button', { name: /Mehedi .* Admin/i });
        if (await profile.count()) {
          await profile.click();
          await page.getByRole('menuitem', { name: 'Sign out' }).click();
          await expect(page).toHaveURL(/\/login/i);
        }

        let signedIn = false;
        for (let attempt = 0; attempt < 3 && !signedIn; attempt += 1) {
          await page.goto('/login');
          const userId = page.getByRole('textbox', { name: 'User ID' });
          const password = page.getByRole('textbox', { name: 'Password' });
          const signIn = page.getByRole('button', { name: 'Sign In' });
          await userId.fill(user.username());
          await password.fill(user.password());
          await password.press('Tab');
          await expect(signIn).toBeEnabled({ timeout: 5_000 });
          await signIn.click();
          try {
            await expect(page).not.toHaveURL(/\/login/i, { timeout: 5_000 });
            signedIn = true;
          } catch (error) {
            if (attempt === 2) throw error;
          }
        }

        await page.getByRole('button', { name: /Mehedi .* Admin/i }).click();
        await page.getByRole('menuitemradio', { name: new RegExp(`^${role}$`, 'i') }).click();
      },
    };

    await use(auth);
  },
});

module.exports = { test, expect };
