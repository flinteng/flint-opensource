import { MigrationInterface, QueryRunner } from 'typeorm';

export class ChatCompletionAddError1705429471145 implements MigrationInterface {
  name = 'ChatCompletionAddError1705429471145';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "chat_completion" ADD "error" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "chat_completion" DROP COLUMN "error"`,
    );
  }
}
