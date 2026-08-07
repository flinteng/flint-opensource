import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleAddSharedByDate1709401556026
  implements MigrationInterface
{
  name = 'ReviewCycleAddSharedByDate1709401556026';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "sharedByDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "sharedByDate"`,
    );
  }
}
