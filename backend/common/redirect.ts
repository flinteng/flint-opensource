import { Response } from 'express';

export function redirect(res: Response, path: string) {
  res.redirect(`${process.env.FLINT_WEB_URL}${path}`);
}
