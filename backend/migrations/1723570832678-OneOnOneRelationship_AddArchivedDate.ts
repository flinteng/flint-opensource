import { MigrationInterface, QueryRunner } from 'typeorm';

export class OneOnOneRelationshipAddArchivedDate1723570832678
  implements MigrationInterface
{
  name = 'OneOnOneRelationshipAddArchivedDate1723570832678';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one_relationship" ADD "archivedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one_relationship" DROP COLUMN "archivedDate"`,
    );
  }
}
