import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReflectionAddSharedDate1698692433293
  implements MigrationInterface
{
  name = 'ReflectionAddSharedDate1698692433293';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" ADD "sharedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reflection" DROP COLUMN "sharedDate"`,
    );
  }
}
