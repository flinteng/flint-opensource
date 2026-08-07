import { TestReactable } from '@backend/data_generation/data/reaction';
import { TestUser } from '@backend/data_generation/data/user';

export const addReactions = async (
  reactable: TestReactable,
  users: TestUser[],
  emoji: string,
) => {
  for (const user of users) {
    await reactable.addReaction(user, emoji);
  }
};
