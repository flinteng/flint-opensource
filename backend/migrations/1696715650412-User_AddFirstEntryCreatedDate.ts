import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserAddFirstEntryCreatedDate1696715650412
  implements MigrationInterface
{
  name = 'UserAddFirstEntryCreatedDate1696715650412';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "firstEntryCreatedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "firstEntryCreatedDate"`,
    );
  }
}
