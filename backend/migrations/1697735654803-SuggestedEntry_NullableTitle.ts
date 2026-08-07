import { MigrationInterface, QueryRunner } from 'typeorm';

export class SuggestedEntryNullableTitle1697735654803
  implements MigrationInterface
{
  name = 'SuggestedEntryNullableTitle1697735654803';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" ALTER COLUMN "title" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" ALTER COLUMN "title" SET NOT NULL`,
    );
  }
}
