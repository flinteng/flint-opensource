import { MigrationInterface, QueryRunner } from 'typeorm';

export class OneOnOneNullablePrivateNotes1714061761455
  implements MigrationInterface
{
  name = 'OneOnOneNullablePrivateNotes1714061761455';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ALTER COLUMN "ownerPrivateNote" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ALTER COLUMN "counterpartPrivateNote" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ALTER COLUMN "counterpartPrivateNote" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ALTER COLUMN "ownerPrivateNote" SET NOT NULL`,
    );
  }
}
