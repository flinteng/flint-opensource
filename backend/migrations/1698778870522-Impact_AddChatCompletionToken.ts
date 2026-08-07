import { MigrationInterface, QueryRunner } from 'typeorm';

export class ImpactAddChatCompletionToken1698778870522
  implements MigrationInterface
{
  name = 'ImpactAddChatCompletionToken1698778870522';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact" ADD "chatCompletionToken" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact" DROP COLUMN "chatCompletionToken"`,
    );
  }
}
