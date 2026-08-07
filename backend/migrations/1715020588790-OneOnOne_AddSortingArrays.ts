import { MigrationInterface, QueryRunner } from 'typeorm';

export class OneOnOneAddSortingArrays1715020588790
  implements MigrationInterface
{
  name = 'OneOnOneAddSortingArrays1715020588790';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD "sortedAgenda" character varying array`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ADD "sortedActionItems" character varying array`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP COLUMN "sortedActionItems"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" DROP COLUMN "sortedAgenda"`,
    );
  }
}
