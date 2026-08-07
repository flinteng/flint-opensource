import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionAddStartDateAddEndDate1698334219443
  implements MigrationInterface
{
  name = 'ReflectionAddStartDateAddEndDate1698334219443';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD "startDate" TIMESTAMP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD "endDate" TIMESTAMP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "reflection" DROP COLUMN "endDate"`);
    await queryRunner.query(`ALTER TABLE "reflection" DROP COLUMN "startDate"`);
  }
}
