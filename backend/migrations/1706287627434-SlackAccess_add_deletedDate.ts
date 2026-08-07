import { MigrationInterface, QueryRunner } from 'typeorm';

export class SlackAccessAddDeletedDate1706287627434
  implements MigrationInterface
{
  name = 'SlackAccessAddDeletedDate1706287627434';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "slack_access" ADD "deletedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "slack_access" DROP COLUMN "deletedDate"`,
    );
  }
}
