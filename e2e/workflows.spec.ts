import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

async function demo(page: Page) {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Explore demo workspace' }).click();
  await expect(page.getByRole('heading', { name: 'Your reliability overview' })).toBeVisible();
}
test('dashboard, filters, pagination, and screenshots', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await demo(page);
  await expect(page.getByText('Total incidents', { exact: true })).toBeVisible();
  await page.screenshot({ path: 'doc/screenshots/dashboard.png', fullPage: true });
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Incidents', exact: true })
    .click();
  await expect(page.getByText('12 incidents', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
  await page.getByLabel('Filter by severity').selectOption('SEV1');
  await expect(page.getByText('3 incidents', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await page.getByLabel('Search incidents', { exact: true }).fill('connection pool');
  await page.getByRole('button', { name: 'Apply search' }).click();
  await expect(
    page.getByText('Database connection pool exhaustion', { exact: true }),
  ).toBeVisible();
  await page.getByText('Database connection pool exhaustion', { exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Database connection pool exhaustion' }),
  ).toBeVisible();
  await page.screenshot({ path: 'doc/screenshots/incident-detail.png', fullPage: true });
  await page.getByRole('link', { name: 'Postmortem', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Incident postmortem', exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: 'doc/screenshots/postmortem.png', fullPage: true });
  expect(errors).toEqual([]);
});

test('register, create, investigate, edit, timeline, analysis, action, resolve, export, delete, login', async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const email = 'browser-' + Date.now() + '@example.com';
  await page.goto('/register');
  await page.getByLabel('Full name').fill('Browser Engineer');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('Browser verification 123!');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your reliability overview' })).toBeVisible();
  await page.getByRole('link', { name: 'New incident', exact: true }).click();
  await page.getByLabel('Incident title').fill('Browser verification incident');
  await page
    .getByLabel('Description', { exact: true })
    .fill('Checkout requests returned errors after deployment.');
  await page.getByLabel('Affected service').fill('Checkout API');
  await page.getByLabel('Severity', { exact: true }).selectOption('SEV1');
  await page.getByRole('button', { name: 'Create incident', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Browser verification incident', exact: true }),
  ).toBeVisible();
  const detailUrl = page.url();
  await page.getByRole('button', { name: 'Start investigating', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Changes saved');
  await page.getByRole('link', { name: 'Edit', exact: true }).click();
  await page.getByLabel('Incident title').fill('Checkout failure after deployment');
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Checkout failure after deployment' }),
  ).toBeVisible();
  await page.getByLabel('Add a timeline entry').fill('Rolled back the deployment.');
  await page.getByRole('button', { name: 'Add entry', exact: true }).click();
  await expect(page.getByText('Rolled back the deployment.', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Root cause analysis', exact: true }).click();
  await page
    .getByLabel('Root cause', { exact: true })
    .fill('Configuration reduced connection capacity.');
  await page.getByLabel('Customer & service impact').fill('Checkout requests failed.');
  await page.getByLabel('Resolution details').fill('Rolled back the capacity configuration.');
  await page.getByRole('button', { name: 'Save analysis' }).click();
  await expect(page.getByRole('status')).toContainText('Changes saved');
  await page.getByRole('tab', { name: 'Action items' }).click();
  await page.getByLabel('Action item', { exact: true }).fill('Add capacity alert');
  await page.getByLabel('Owner', { exact: true }).fill('Platform');
  await page.getByRole('button', { name: 'Add action', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Add capacity alert Platform' }).check();
  await expect(page.getByText('1 of 1 actions completed')).toBeVisible();
  await page.getByRole('button', { name: 'Resolve incident', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Reopen incident', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Reopen incident', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Postmortem', exact: true }).click();
  await expect(
    page.getByText('Configuration reduced connection capacity.', { exact: true }),
  ).toBeVisible();
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Copy as Markdown' }).click();
  await expect(page.getByRole('button', { name: 'Copied!' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    '- [x] Add capacity alert',
  );
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download .md' }).click();
  const download = await downloadPromise;
  expect(await readFile((await download.path())!, 'utf8')).toContain(
    'Rolled back the capacity configuration.',
  );
  await page.goto(detailUrl);
  await page.getByRole('button', { name: 'Delete incident', exact: true }).click();
  await page.getByRole('button', { name: 'Delete permanently' }).click();
  await expect(page.getByRole('heading', { name: 'No incidents found' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('Browser verification 123!');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  // Sign-in restores the protected route from which the user signed out.
  await expect(page).toHaveURL(/\/incidents$/);
  await expect(page.getByRole('heading', { name: 'Incidents', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('mobile navigation, layout, and screenshot', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await demo(page);
  await page.screenshot({ path: 'doc/screenshots/mobile.png', fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Action items', exact: true })
    .click();
  await expect(page.getByRole('heading', { name: 'Action items', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test('sign-in errors and protected-route redirect', async ({ page }) => {
  await page.goto('/incidents');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('Email address').fill('missing@example.com');
  await page.getByLabel('Password', { exact: true }).fill('Wrong password 123!');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Invalid email or password');
  await page.screenshot({ path: 'doc/screenshots/sign-in.png', fullPage: true });
});

test('network errors are actionable and retry recovers the view', async ({ page }) => {
  await demo(page);
  await page.route('**/api/incidents?*', (route) => route.abort());
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Incidents', exact: true })
    .click();
  await expect(page.getByRole('alert')).toContainText('Unable to reach the server');
  await page.unroute('**/api/incidents?*');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('12 incidents', { exact: true })).toBeVisible();
});

test('expired sessions return to sign-in', async ({ page }) => {
  await demo(page);
  await page.route('**/api/incidents?*', (route) =>
    route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({ success: false, message: 'Token has expired' }),
    }),
  );
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Incidents', exact: true })
    .click();
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
});

test('failed action updates show an error and restore the previous checkbox state', async ({
  page,
}) => {
  await demo(page);
  await page.getByText('Elevated error rates on payment gateway', { exact: true }).click();
  await page.getByRole('tab', { name: 'Action items' }).click();
  const checkbox = page.getByRole('checkbox', {
    name: 'Add capacity saturation alerts Platform engineering',
  });
  await expect(checkbox).not.toBeChecked();
  await page.route('**/api/incidents/*/actions/*', (route) =>
    route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ success: false, message: 'Update could not be saved' }),
    }),
  );
  await checkbox.click();
  await expect(page.getByRole('alert')).toContainText('Update could not be saved');
  await expect(checkbox).not.toBeChecked();
});

test('built client assets and deep links are served without masking API 404s', async ({ request }) => {
  const response = await request.get('http://127.0.0.1:5300/incidents/example');
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toContain('IncidentIQ');
  const script = html.match(/src="([^"]+\.js)"/)?.[1];
  expect(script).toBeTruthy();
  expect((await request.get('http://127.0.0.1:5300' + script)).status()).toBe(200);
  const missing = await request.get('http://127.0.0.1:5300/api/missing');
  expect(missing.status()).toBe(404);
  expect(await missing.json()).toMatchObject({ success: false, message: 'Route not found' });
});
