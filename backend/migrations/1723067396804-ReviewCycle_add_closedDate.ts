import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleAddClosedDate1723067396804
  implements MigrationInterface
{
  name = 'ReviewCycleAddClosedDate1723067396804';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "closedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "closedDate"`,
    );
  }
}
