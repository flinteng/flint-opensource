import randomstring from 'randomstring';

export type SlackViewToken = `sv_${string}`;
export const generateSlackViewToken = (): SlackViewToken =>
  `sv_${randomstring.generate(16)}`;
