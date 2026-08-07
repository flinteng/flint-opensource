import supertest from 'supertest';

export const testAgent = () => {
  return supertest.agent('http://localhost:8080');
};
