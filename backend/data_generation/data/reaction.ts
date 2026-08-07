import { TestUser } from './user';

export interface TestReactable {
  reactions: () => Promise<TestReaction[]>;
  addReaction: (user: TestUser, emote: string) => Promise<void>;
}

export interface TestReaction {
  readonly id: number;
  readonly emoji: string;
  readonly user: TestUser;
}

export class RealTestReaction {
  constructor(
    readonly id: number,
    readonly emoji: string,
    readonly user: TestUser,
  ) {}
}
