import { DEFAULT_SUPER_USER } from '@backend/users/users.service';
import { IUser } from '@shared/types';
import { SuperAgentTest } from 'supertest';

import { testAgent } from './common';

export const login = async (email: string, password: string) => {
  const agent = testAgent();
  await agent
    .post('/api/auth/login')
    .send({ email, password })
    .set('Accept', 'application/json')
    .expect(201);
  return agent;
};

export const logout = async (agent: SuperAgentTest) => {
  await agent.delete('/api/auth/session').expect(200);
  return agent;
};

export const fetchSession = async (
  agent: SuperAgentTest,
): Promise<{ user?: IUser }> => {
  const response = await agent.get('/api/auth/session').expect(200);
  return response.body;
};

export const loginSuper = () =>
  login(DEFAULT_SUPER_USER.email, DEFAULT_SUPER_USER.password);

export const wipeSessions = async () => {
  const agent = testAgent();
  await agent.post('/api/testing/wipeSessions');
};
