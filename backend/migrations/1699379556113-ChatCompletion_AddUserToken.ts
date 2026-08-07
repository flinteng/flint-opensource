import { MigrationInterface, QueryRunner } from 'typeorm';

export class ChatCompletionAddUserToken1699379556113
  implements MigrationInterface
{
  name = 'ChatCompletionAddUserToken1699379556113';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "chat_completion" ADD "userToken" character varying NOT NULL DEFAULT 'u_legacy'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "chat_completion" DROP COLUMN "userToken"`,
    );
  }
}
