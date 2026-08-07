import { Reaction } from '@backend/reactions/reaction.entity';
import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReactionMigrationEmoji1686854547130 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const repository = queryRunner.manager.getRepository(Reaction);
    const reactions = await repository.find();
    for (const reaction of reactions) {
      reaction.emoji = parseNativeEmoji(reaction.emoji);
    }
    repository.save(reactions);
  }

  // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
  public async down(queryRunner: QueryRunner): Promise<void> {}
}

const shortCodeToUnifiedMap = {
  ':heart:': '2764-fe0f',
  ':thumbs_up:': '1f44d',
  ':raised_hands:': '1f64c',
  ':100:': '1f4af',
  ':rocket:': '1f680',
  ':confetti_ball:': '1f38a',
};

// https://github.com/ealush/emoji-picker-react/blob/master/src/dataUtils/parseNativeEmoji.ts
function parseNativeEmoji(emoji: string): string {
  if (emoji.startsWith(':')) {
  } else if (emoji.charCodeAt(0) < 255) {
    const unified = shortCodeToUnifiedMap[emoji] ?? emoji;
    return unified
      .split('-')
      .map((hex) => String.fromCodePoint(parseInt(hex, 16)))
      .join('');
  } else {
    return emoji;
  }
}
