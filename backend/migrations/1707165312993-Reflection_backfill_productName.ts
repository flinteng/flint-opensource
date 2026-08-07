import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionBackfillProductName1707165312993
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // At the time of writing all reflections in a cycle use the 'REVIEW' product name.
    await queryRunner.query(
      `update reflection set "productName" = 'REVIEW' where "reviewCycleToken" IS NOT NULL;`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // can not be safely reversed.
  }
}
