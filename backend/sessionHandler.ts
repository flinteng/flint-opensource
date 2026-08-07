import connectPgSimple from 'connect-pg-simple';
import session, { CookieOptions } from 'express-session';

import { config } from './config';

const COOKIE_MAX_AGE = 1000 * 60 * 60 * 24 * 365; // 1 year
const cookieOptions: CookieOptions = {
  path: '/',
  httpOnly: true,
  maxAge: COOKIE_MAX_AGE,
};
if (!['development', 'testing'].includes(process.env.NODE_ENV)) {
  cookieOptions.sameSite = 'lax';
  cookieOptions.secure = true;
}

export const sessionHandler = session({
  store: new (connectPgSimple(session))({
    createTableIfMissing: true,
    conString: config.postgresConnectionString,
  }),
  secret: process.env.SESSION_SECRET_KEY,
  resave: false,
  saveUninitialized: false,
  cookie: cookieOptions,
  proxy: true,
});

// this method is a bit of a hack to get around the fact that
// express-session middleware does not expose the session
// on web socket upgrades, and thus cannot be used for authorization
export const getSession = (req: any): Promise<any> => {
  return new Promise((resolve) => {
    sessionHandler(req, {} as any, () => {
      resolve(req.session);
    });
  });
};
