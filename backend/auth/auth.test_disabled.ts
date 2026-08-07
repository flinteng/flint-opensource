import {
  fetchSession,
  loginSuper,
  logout,
  wipeSessions,
} from '@backend/test/auth';
import { testAgent } from '@backend/test/common';
import { DEFAULT_SUPER_USER } from '@backend/users/users.service';
import { omit } from 'lodash';

describe('/api/auth', () => {
  afterEach(async () => {
    await wipeSessions();
  });

  test('Unauthenticated session requests succeed but no user is present', async () => {
    const agent = testAgent();
    const { user } = await fetchSession(agent);
    expect(user).toBeUndefined();
  });

  test('Login and fetch session', async () => {
    const agent = await loginSuper();
    const { user } = await fetchSession(agent);
    expect(user).toEqual(
      expect.objectContaining(omit(DEFAULT_SUPER_USER, 'password')),
    );
    expect(user.password).toBeUndefined();
  });

  test('Logout and fetch session', async () => {
    const agent = await loginSuper();
    await logout(agent);
    const { user } = await fetchSession(agent);
    expect(user).toBeUndefined();
  });
});
