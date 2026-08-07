import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserRemoveSentTaskAssignedDate1696715549967
  implements MigrationInterface
{
  name = 'UserRemoveSentTaskAssignedDate1696715549967';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "sentTaskAssignedDate"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "sentTaskAssignedDate" TIMESTAMP`,
    );
  }
}
