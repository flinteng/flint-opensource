import { MigrationInterface, QueryRunner } from 'typeorm';

export class ChatCompletionAddSourcec1698878644063
  implements MigrationInterface
{
  name = 'ChatCompletionAddSourcec1698878644063';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "chat_completion" ADD "source" jsonb`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "chat_completion" DROP COLUMN "source"`,
    );
  }
}
