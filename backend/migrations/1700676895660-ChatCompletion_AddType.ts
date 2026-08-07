import { MigrationInterface, QueryRunner } from 'typeorm';

export class ChatCompletionAddType1700676895660 implements MigrationInterface {
  name = 'ChatCompletionAddType1700676895660';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "chat_completion" ADD "type" character varying NOT NULL DEFAULT 'SLACK_MESSAGE_SUGGESTED_ENTRY'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "chat_completion" DROP COLUMN "type"`);
  }
}
