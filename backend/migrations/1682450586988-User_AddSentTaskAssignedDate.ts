import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserAddSentTaskAssignedDate1682450586988
  implements MigrationInterface
{
  name = 'UserAddSentTaskAssignedDate1682450586988';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "sentTaskAssignedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "sentTaskAssignedDate"`,
    );
  }
}
