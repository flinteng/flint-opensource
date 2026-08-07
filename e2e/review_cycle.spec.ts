import { generateToken } from '@backend/common/generateToken';
import { Browser, BrowserContext, Page, expect, test } from '@playwright/test';
import { Feature } from '@shared/features';
import {
  IOrganization,
  IUser,
  OrganizationToken,
  UserRole,
  UserToken,
} from '@shared/types';
import randomstring from 'randomstring';

test.describe('Review cycles', () => {
  test('Create a review cycle and submit manager and self review', async ({
    browser,
  }) => {
    const { harrietPage, aliceUser, alicePage, bobUser } = await setup(browser);

    // Create a team with Alice managing bob.
    const teamCreateResponse = await harrietPage
      .context()
      .request.post(`/api/teams`, {
        data: {
          name: null,
          hrbpToken: null,
          managerToken: aliceUser.token,
          memberTokens: [bobUser.token],
        },
      });
    expect(teamCreateResponse.ok()).toBeTruthy();

    // Navigate to new cycles page
    await harrietPage.getByRole('link', { name: 'Admin' }).click();
    await harrietPage
      .locator('a')
      .filter({ hasText: /^Cycles$/ })
      .click();
    await harrietPage.getByRole('button', { name: 'Add cycle' }).click();

    // Create a new cycle with default values
    const cycleName = `Test Cycle - ${new Date().getTime()}`;
    const nameInput = harrietPage.locator('input[type="text"]');
    await nameInput.fill(cycleName);

    // Add Alice and their team to the review cycle.
    await harrietPage.getByRole('button', { name: 'Save' }).click();
    await expect(
      harrietPage.getByRole('heading', { exact: true, name: cycleName }),
    ).toBeVisible();
    await harrietPage.locator('p').filter({ hasText: 'Actions' }).click();
    await harrietPage.getByText('Add participants').click();
    await harrietPage
      .getByLabel('Add participants')
      .getByLabel('Search', { exact: true })
      .fill('Alice');
    await harrietPage.getByText('Alice').click();
    await harrietPage.getByRole('button', { name: 'Add' }).click();

    await expect(
      harrietPage.getByRole('cell', { name: 'Alice' }),
    ).toBeVisible();
    await expect(harrietPage.getByRole('cell', { name: 'Bob' })).toBeVisible();

    // Start cycle components
    await harrietPage.locator('p').filter({ hasText: 'Actions' }).click();
    await harrietPage.getByText('Start cycle').click();
    await harrietPage.getByRole('button', { name: 'Continue' }).click();

    await harrietPage.locator('p').filter({ hasText: 'Actions' }).click();
    await harrietPage.getByRole('menuitem', { name: 'Peer review' }).click();
    await harrietPage.getByText('Start peer review cycle').click();
    await harrietPage.getByRole('button', { name: 'Continue' }).click();

    await harrietPage.locator('p').filter({ hasText: 'Actions' }).click();
    await harrietPage.getByText('Send self review requests').click();
    await harrietPage.getByRole('button', { name: 'Continue' }).click();

    await harrietPage.locator('p').filter({ hasText: 'Actions' }).click();
    await harrietPage.getByText('Send manager review requests').click();
    await harrietPage.getByRole('button', { name: 'Continue' }).click();

    // Fill in manager review as Alice
    await alicePage.goto(`/requests`);
    await alicePage.getByRole('link', { name: 'Bob' }).click();

    // Make sure manager review page is fully loaded.
    await expect(
      alicePage.getByRole('heading', { name: 'Manager Review' }),
    ).toBeVisible();
    expect(alicePage.getByRole('button', { name: 'Submit' })).toBeVisible();

    const managerReviewInputs = await alicePage.getByRole('textbox').all();
    expect(managerReviewInputs).toHaveLength(3);

    // Fill in 3 text fields.
    for (let i = 0; i < managerReviewInputs.length; i++) {
      await managerReviewInputs[i].fill(`Hello world - ${i}`);
    }
    await alicePage.getByRole('button', { name: 'Submit' }).click();

    // Fill in self review as Alice
    await alicePage.goto(`/requests`);
    await await alicePage.getByRole('link', { name: 'Alice' }).click();

    // Expect self review page is fully loaded.
    await expect(
      alicePage.getByRole('heading', { name: 'Self Review' }),
    ).toBeVisible();
    expect(alicePage.getByRole('button', { name: 'Submit' })).toBeVisible();
    const selfReviewInputs = await alicePage.getByRole('textbox').all();
    expect(selfReviewInputs).toHaveLength(3);

    // Fill in 3 text fields.
    for (let i = 0; i < selfReviewInputs.length; i++) {
      await selfReviewInputs[i].fill(`Hello world - ${i}`);
    }
    await alicePage.getByRole('button', { name: 'Submit' }).click();
    // Confirm both of Alice's requests are complete.
    await alicePage.goto('/requests');
    await alicePage.reload();

    // Ensure 1 row is visible to make sure the request list has loaded.
    await expect(
      alicePage.locator('span', { hasText: 'Review Complete' }).first(),
    ).toBeVisible();

    await expect(
      alicePage.locator('span', { hasText: 'Review Complete' }),
    ).toHaveCount(2);
  });
});

interface Testers {
  superPage: Page;
  harrietUser: IUser;
  harrietPage: Page;
  aliceUser: IUser;
  alicePage: Page;
  bobUser: IUser;
  bobPage: Page;
}
const setup = async (browser: Browser): Promise<Testers> => {
  const superContext = await browser.newContext();
  const superPage = await superContext.newPage();

  const harrietContext = await browser.newContext();
  const harrietPage = await harrietContext.newPage();

  const aliceContext = await browser.newContext();
  const alicePage = await aliceContext.newPage();

  const bobContext = await browser.newContext();
  const bobPage = await bobContext.newPage();

  // Log in as SUPER.
  await loginAsSuper(superPage);

  const orgResponse = await superContext.request.post(`/api/organizations`, {
    data: {
      name: `TEST: Create a review cycle - ${new Date().getTime()}`,
      activationDate: new Date(),
    },
  });
  const org: IOrganization = await orgResponse.json();

  // Update feature flags.
  await superContext.request.patch(
    `/api/internal/organization/${org.token}/features`,
    {
      data: {
        overrides: [{ feature: Feature.REVIEW_CYCLES, booleanValue: true }],
      },
    },
  );

  const harrietUser: IUser = await createUser(superContext, {
    organizationToken: org.token,
    name: 'Harriet HrAdmin',
    email: `harriet+${randomstring.generate(12)}@example.com`,
    password: 'example',
    role: UserRole.HR_ADMIN,
  });

  const aliceUser: IUser = await createUser(superContext, {
    organizationToken: org.token,
    name: 'Alice',
    email: `alice+${randomstring.generate(12)}@example.com`,
    password: 'example',
    role: UserRole.ENROLLED,
  });

  const bobUser: IUser = await createUser(superContext, {
    organizationToken: org.token,
    name: 'Bob',
    email: `bob+${randomstring.generate(12)}@example.com`,
    password: 'example',
    role: UserRole.ENROLLED,
  });

  // Impersonate Harriet
  await loginAsSuper(harrietPage);
  await impersonate(harrietPage, harrietUser.token);

  // Impersonate Alice
  await loginAsSuper(alicePage);
  await impersonate(alicePage, aliceUser.token);

  // Impersonate Bob
  await loginAsSuper(bobPage);
  await impersonate(bobPage, bobUser.token);

  return {
    superPage,
    harrietUser,
    harrietPage,
    aliceUser,
    alicePage,
    bobUser,
    bobPage,
  };
};

const createUser = async (
  context: BrowserContext,
  attributes: Partial<IUser>,
): Promise<IUser> => {
  const response = await context.request.post(`/api/users`, {
    data: attributes,
  });
  return await response.json();
};

const loginAsSuper = async (page: Page): Promise<void> => {
  await page.goto('/auth/admin/login');

  const emailInput = page.getByPlaceholder('Email address');
  const passwordInput = page.getByPlaceholder('Password');
  const continueButton = await page.getByRole('button', {
    name: 'Continue',
  });
  await expect(emailInput).toBeInViewport();
  await expect(passwordInput).toBeInViewport();
  await expect(continueButton).toBeDisabled();
  await emailInput.fill('super@flint.cc');
  await passwordInput.fill('duper');
  await continueButton.click();
  await page.waitForURL('/user/settings');
  const signOutButton = await page.getByRole('button', {
    name: 'Sign out',
  });
  await expect(signOutButton).toBeInViewport();
};

const impersonate = async (page: Page, userToken: UserToken): Promise<void> => {
  const response = await page
    .context()
    .request.put(`/api/auth/impersonate/${userToken}`);
  expect(response.ok()).toBeTruthy();

  await page.goto(`/`);
  await expect(page.getByRole('link', { name: 'Help Center' })).toBeVisible();
};
