import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionAddCompletedDate1717083766890
  implements MigrationInterface
{
  name = 'ReflectionAddCompletedDate1717083766890';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD "completedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" DROP COLUMN "completedDate"`,
    );
  }
}
