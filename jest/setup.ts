import { Response } from 'supertest';

expect.extend({
  toBeOk(response: Response) {
    if (response.badRequest) {
      return {
        message: () => `Bad request ${response.statusCode}: ${response.body}`,
        pass: false,
      };
    } else {
      return {
        message: () => `Expected bad request`,
        pass: true,
      };
    }
  },
});
