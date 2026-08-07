import { expect, test } from '@playwright/test';

test('Login page displays at root path', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/Flint/);
  await expect(
    page.getByRole('button', { name: 'Sign in with Google' }),
  ).toBeInViewport();
  await expect(
    page.getByRole('button', { name: 'Sign in with Microsoft' }),
  ).toBeInViewport();
  await expect(
    page.getByText('Sign in with your email address'),
  ).toBeInViewport();
  await expect(page.getByPlaceholder('Email address')).toBeInViewport();
  await expect(page.getByText('Continue')).toBeDisabled();
});

test('Unauthorized path redirects to /auth/login', async ({ page }) => {
  await page.goto('/feedback');
  await page.waitForURL('/auth/login');
  await expect(
    page.getByText('Sign in with your email address'),
  ).toBeInViewport();
});

test('Admin login page displays at /auth/admin/login', async ({ page }) => {
  await page.goto('/auth/admin/login');

  const emailInput = page.getByPlaceholder('Email address');
  const passwordInput = page.getByPlaceholder('Password');
  const continueButton = await page.getByRole('button', { name: 'Continue' });
  await expect(emailInput).toBeInViewport();
  await expect(passwordInput).toBeInViewport();
  await expect(continueButton).toBeDisabled();
  await emailInput.fill('super@flint.cc');
  await passwordInput.fill('duper');
  await continueButton.click();
  await page.waitForURL('/user/settings');
  const signOutButton = await page.getByRole('button', { name: 'Sign out' });
  await expect(signOutButton).toBeInViewport();
});
