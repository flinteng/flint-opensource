import { MigrationInterface, QueryRunner } from 'typeorm';

export class ActionItemAddCompletedByToken1715621805119
  implements MigrationInterface
{
  name = 'ActionItemAddCompletedByToken1715621805119';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "action_item" ADD "completedByToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "action_item" ADD CONSTRAINT "FK_2af2dca26d965f5cf30852a6a0e" FOREIGN KEY ("completedByToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "action_item" DROP CONSTRAINT "FK_2af2dca26d965f5cf30852a6a0e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "action_item" DROP COLUMN "completedByToken"`,
    );
  }
}
